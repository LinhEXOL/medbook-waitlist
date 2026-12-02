const { query } = require("../db/pool");

const TZ = "Asia/Ho_Chi_Minh"; // BR-32

function staffEntrySelect(where = "", params = []) {
  return {
    text: `
      select
        w.id,
        w.patient_id as "patientId",
        p.name as "patientName",
        p.phone as "patientPhone",
        w.specialization_id as "specializationId",
        sp.name as specialization,
        w.doctor_id as "doctorId",
        d.name as "doctorName",
        to_char(w.from_date, 'YYYY-MM-DD') as "fromDate",
        to_char(w.to_date, 'YYYY-MM-DD') as "toDate",
        w.preferred_type as "preferredType",
        w.priority,
        w.affected,
        w.note,
        case
          when w.status = 'waiting' and w.to_date < (now() at time zone '${TZ}')::date then 'expired'
          else w.status
        end as status,
        w.cancel_reason as "cancelReason",
        w.no_response_streak as "noResponseStreak",
        w.created_by as "createdBy",
        to_char(w.created_at at time zone '${TZ}', 'YYYY-MM-DD HH24:MI') as "createdAt",
        exists (
          select 1
          from appointments a
          join slots s on s.id = a.slot_id
          join doctors ad on ad.id = s.doctor_id
          where a.patient_id = w.patient_id
            and a.status in ('booked', 'confirmed')
            and ad.specialization_id = w.specialization_id
            and s.date between w.from_date and w.to_date
        ) as "appointmentWarning"
      from waitlist_entries w
      join patients p on p.id = w.patient_id
      join specializations sp on sp.id = w.specialization_id
      left join doctors d on d.id = w.doctor_id
      ${where}
      order by w.priority asc, w.affected desc, w.created_at asc, w.id asc
    `,
    params,
  };
}

async function findStaffView(id) {
  const q = staffEntrySelect("where w.id = $1", [id]);
  const rows = await query(q.text, q.params);
  return rows[0] || null;
}

/** N-02. `statuses` đã được kiểm ở service. BR-38: cột appointmentWarning. */
async function listForStaff({ statuses, specializationId }) {
  const params = [statuses];
  let where = "where w.status = any($1::text[])";
  if (specializationId) {
    params.push(specializationId);
    where += ` and w.specialization_id = $${params.length}`;
  }
  const q = staffEntrySelect(where, params);
  return query(q.text, q.params);
}

async function findSpecialization(id) {
  const rows = await query("select id from specializations where id = $1", [id]);
  return rows[0] || null;
}

async function findDoctor(id) {
  const rows = await query(
    `select id, specialization_id as "specializationId" from doctors where id = $1`,
    [id],
  );
  return rows[0] || null;
}

async function todayInVietnam() {
  const rows = await query(`select to_char((now() at time zone '${TZ}')::date, 'YYYY-MM-DD') as today`);
  return rows[0].today;
}

async function create(client, entry) {
  const result = await client.query(
    `insert into waitlist_entries
       (patient_id, specialization_id, doctor_id, from_date, to_date,
        preferred_type, priority, note, created_by)
     values ($1, $2, $3, $4, $5, $6, $7, $8, $9)
     returning id`,
    [
      entry.patientId,
      entry.specializationId,
      entry.doctorId,
      entry.fromDate,
      entry.toDate,
      entry.preferredType,
      entry.priority,
      entry.note,
      entry.createdBy,
    ],
  );
  return result.rows[0];
}

/** BR-36: lịch sử gán / sửa mức ưu tiên. */
async function insertPriorityHistory(client, { entryId, oldPriority, newPriority, reason, changedBy }) {
  await client.query(
    `insert into waitlist_priority_history
       (waitlist_entry_id, old_priority, new_priority, reason, changed_by)
     values ($1, $2, $3, $4, $5)`,
    [entryId, oldPriority, newPriority, reason, changedBy],
  );
}

/**
 * Chọn ứng viên tốt nhất cho slot đã khóa (BR-18, BR-19, BR-32). SQL theo Blueprint mục 5.3.
 * Mục chờ được chọn bị khóa dòng; mục đang bị giao dịch khác khóa thì bỏ qua (skip locked).
 */
async function findBestCandidate(client, slotId) {
  const result = await client.query(
    `select w.id, w.patient_id, w.preferred_type
     from waitlist_entries w
     join slots s on s.id = $1
     join doctors d on d.id = s.doctor_id
     where w.status = 'waiting'
       and w.specialization_id = d.specialization_id
       and (w.doctor_id is null or w.doctor_id = s.doctor_id)
       and s.date between w.from_date and w.to_date
       and w.to_date >= (now() at time zone '${TZ}')::date
       and not exists (
         select 1
         from appointments a
         join slots s2 on s2.id = a.slot_id
         where a.patient_id = w.patient_id
           and a.status in ('booked', 'confirmed')
           and s2.date = s.date
           and s2.start_time < s.end_time
           and s2.end_time > s.start_time
       )
       and not exists (
         select 1 from slot_offers o where o.patient_id = w.patient_id and o.status = 'pending'
       )
       and not exists (
         select 1 from slot_offers o
         where o.patient_id = w.patient_id
           and o.slot_id = s.id
           and o.status in ('declined', 'expired')
       )
     order by
       w.priority asc,
       w.affected desc,
       (w.doctor_id is not null) desc,
       w.created_at asc,
       w.id asc
     limit 1
     for update of w skip locked`,
    [slotId],
  );
  return result.rows[0] || null;
}

async function lockById(client, id) {
  const result = await client.query(
    `select id, patient_id, preferred_type, status, no_response_streak
     from waitlist_entries where id = $1 for update`,
    [id],
  );
  return result.rows[0] || null;
}

async function markOffered(client, id) {
  const result = await client.query(
    `update waitlist_entries set status = 'offered', updated_at = now()
     where id = $1 and status = 'waiting' returning id`,
    [id],
  );
  return result.rows[0] || null;
}

/** Từ chối hoặc chấp nhận thất bại: về hàng chờ, giữ vị trí, ngắt chuỗi không phản hồi (BR-25, BR-37). */
async function backToWaitingResetStreak(client, id) {
  await client.query(
    `update waitlist_entries set status = 'waiting', no_response_streak = 0, updated_at = now()
     where id = $1 and status = 'offered'`,
    [id],
  );
}

/** Đề xuất bị thu hồi: về hàng chờ, không tính và không ngắt chuỗi (BR-25). */
async function backToWaitingKeepStreak(client, id) {
  await client.query(
    `update waitlist_entries set status = 'waiting', updated_at = now()
     where id = $1 and status = 'offered'`,
    [id],
  );
}

/**
 * Đề xuất hết hạn: tăng chuỗi không phản hồi; đạt ngưỡng thì hủy mục chờ lý do "no_response" (BR-25).
 */
async function recordNoResponse(client, id, limit) {
  const result = await client.query(
    `update waitlist_entries
     set
       no_response_streak = no_response_streak + 1,
       status = case when no_response_streak + 1 >= $2 then 'cancelled' else 'waiting' end,
       cancel_reason = case when no_response_streak + 1 >= $2 then 'no_response' else null end,
       updated_at = now()
     where id = $1 and status = 'offered'
     returning status, no_response_streak`,
    [id, limit],
  );
  return result.rows[0] || null;
}

async function markScheduled(client, id) {
  await client.query(
    `update waitlist_entries set status = 'scheduled', no_response_streak = 0, updated_at = now()
     where id = $1 and status = 'offered'`,
    [id],
  );
}

module.exports = {
  findStaffView,
  listForStaff,
  findSpecialization,
  findDoctor,
  todayInVietnam,
  create,
  insertPriorityHistory,
  findBestCandidate,
  lockById,
  markOffered,
  backToWaitingResetStreak,
  backToWaitingKeepStreak,
  recordNoResponse,
  markScheduled,
};
