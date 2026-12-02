const { query } = require("../db/pool");

/** Tạo đề xuất kèm ảnh chụp ngày / giờ slot (BR-34) và hạn phản hồi (BR-23). */
async function create(client, offer) {
  const result = await client.query(
    `insert into slot_offers
       (vacancy_id, slot_id, waitlist_entry_id, patient_id,
        slot_date, slot_start_time, slot_end_time, expires_at)
     select $1, s.id, $3, $4, s.date, s.start_time, s.end_time,
            now() + make_interval(mins => $5)
     from slots s where s.id = $2
     returning id`,
    [offer.vacancyId, offer.slotId, offer.waitlistEntryId, offer.patientId, offer.responseMinutes],
  );
  return result.rows[0];
}

async function countByVacancy(client, vacancyId) {
  const result = await client.query(
    "select count(*)::int as count from slot_offers where vacancy_id = $1",
    [vacancyId],
  );
  return result.rows[0].count;
}

async function countPendingByVacancy(client, vacancyId) {
  const result = await client.query(
    "select count(*)::int as count from slot_offers where vacancy_id = $1 and status = 'pending'",
    [vacancyId],
  );
  return result.rows[0].count;
}

/** Thông tin tối thiểu để kiểm 404 / 403 trước giao dịch (BR-31, BR-37). */
async function findBasic(id) {
  const rows = await query(
    `select o.id, o.patient_id, o.slot_id, o.vacancy_id, o.waitlist_entry_id, o.status,
            w.preferred_type
     from slot_offers o
     join waitlist_entries w on w.id = o.waitlist_entry_id
     where o.id = $1`,
    [id],
  );
  return rows[0] || null;
}

async function lockById(client, id) {
  const result = await client.query(
    `select
       id, patient_id, slot_id, vacancy_id, waitlist_entry_id, status,
       to_char(slot_date, 'YYYY-MM-DD') as slot_date,
       to_char(slot_start_time, 'HH24:MI:SS') as slot_start_time,
       to_char(slot_end_time, 'HH24:MI:SS') as slot_end_time,
       expires_at <= now() as is_expired
     from slot_offers where id = $1 for update`,
    [id],
  );
  return result.rows[0] || null;
}

async function findPendingBySlotForUpdate(client, slotId) {
  const result = await client.query(
    `select id, waitlist_entry_id, vacancy_id
     from slot_offers where slot_id = $1 and status = 'pending' for update`,
    [slotId],
  );
  return result.rows[0] || null;
}

async function markAccepted(client, id, appointmentId) {
  const result = await client.query(
    `update slot_offers
     set status = 'accepted', appointment_id = $2, responded_at = now(), resolved_at = now()
     where id = $1 and status = 'pending'
     returning id`,
    [id, appointmentId],
  );
  return result.rows[0] || null;
}

/** reason: 'patient' (bệnh nhân từ chối) hoặc 'conflict' (chấp nhận thất bại vì trùng giờ, BR-37). */
async function markDeclined(client, id, reason) {
  const result = await client.query(
    `update slot_offers
     set status = 'declined', reason = $2, responded_at = now(), resolved_at = now()
     where id = $1 and status = 'pending'
     returning id`,
    [id, reason],
  );
  return result.rows[0] || null;
}

async function markExpired(client, id) {
  const result = await client.query(
    `update slot_offers
     set status = 'expired', resolved_at = now()
     where id = $1 and status = 'pending' and expires_at <= now()
     returning id`,
    [id],
  );
  return result.rows[0] || null;
}

async function markRevoked(client, id, reason) {
  const result = await client.query(
    `update slot_offers
     set status = 'revoked', reason = $2, resolved_at = now()
     where id = $1 and status = 'pending'
     returning id`,
    [id, reason],
  );
  return result.rows[0] || null;
}

async function listDue(limit) {
  return query(
    `select id, slot_id from slot_offers
     where status = 'pending' and expires_at <= now()
     order by expires_at asc, id asc
     limit $1`,
    [limit],
  );
}

/** DTO cho bệnh nhân: không có mức ưu tiên, cờ, ghi chú, người tạo (BR-30). */
function patientSelect(where) {
  return `
    select
      o.id,
      o.status,
      case when o.reason = 'conflict' then o.reason else null end as reason,
      d.name as "doctorName",
      sp.name as specialization,
      d.room,
      to_char(o.slot_date, 'YYYY-MM-DD') as date,
      to_char(o.slot_start_time, 'HH24:MI') as "startTime",
      to_char(o.slot_end_time, 'HH24:MI') as "endTime",
      o.expires_at as "expiresAt",
      w.preferred_type as "defaultType",
      o.created_at as "createdAt",
      o.responded_at as "respondedAt"
    from slot_offers o
    join slots s on s.id = o.slot_id
    join doctors d on d.id = s.doctor_id
    join specializations sp on sp.id = d.specialization_id
    join waitlist_entries w on w.id = o.waitlist_entry_id
    ${where}
    order by o.created_at desc, o.id desc
  `;
}

async function findPatientView(id) {
  const rows = await query(patientSelect("where o.id = $1"), [id]);
  return rows[0] || null;
}

async function listForPatient(patientId, statuses) {
  const params = [patientId];
  let where = "where o.patient_id = $1";
  if (statuses) {
    params.push(statuses);
    where += ` and o.status = any($${params.length}::text[])`;
  }
  return query(patientSelect(where), params);
}

/** N-06: danh sách đề xuất cho staff (US-07, US-18). */
async function listForStaff({ statuses, date }) {
  const params = [];
  const filters = [];
  if (statuses) {
    params.push(statuses);
    filters.push(`o.status = any($${params.length}::text[])`);
  }
  if (date) {
    params.push(date);
    filters.push(`o.slot_date = $${params.length}`);
  }
  const where = filters.length ? `where ${filters.join(" and ")}` : "";
  return query(
    `select
       o.id,
       o.slot_id as "slotId",
       to_char(o.slot_date, 'YYYY-MM-DD') as date,
       to_char(o.slot_start_time, 'HH24:MI') as "startTime",
       to_char(o.slot_end_time, 'HH24:MI') as "endTime",
       d.name as "doctorName",
       d.room,
       p.name as "patientName",
       o.waitlist_entry_id as "waitlistEntryId",
       o.status,
       o.reason,
       o.expires_at as "expiresAt",
       o.created_at as "createdAt",
       o.responded_at as "respondedAt",
       o.resolved_at as "resolvedAt"
     from slot_offers o
     join slots s on s.id = o.slot_id
     join doctors d on d.id = s.doctor_id
     join patients p on p.id = o.patient_id
     ${where}
     order by o.created_at desc, o.id desc`,
    params,
  );
}

module.exports = {
  create,
  countByVacancy,
  countPendingByVacancy,
  findBasic,
  lockById,
  findPendingBySlotForUpdate,
  markAccepted,
  markDeclined,
  markExpired,
  markRevoked,
  listDue,
  findPatientView,
  listForPatient,
  listForStaff,
};
