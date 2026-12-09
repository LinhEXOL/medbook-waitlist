const { query } = require("../db/pool");

async function findById(id) {
  const rows = await query(
    `select id, vacancy_id as "vacancyId", patient_id as "patientId", status
     from slot_offers where id = $1`,
    [id],
  );
  return rows[0] || null;
}

// expired: tính trong DB để không lệch đồng hồ giữa app và PostgreSQL.
async function findForUpdate(client, id) {
  const result = await client.query(
    `select id, vacancy_id, slot_id, waitlist_entry_id, patient_id, status,
       to_char(slot_date, 'YYYY-MM-DD') as slot_date,
       to_char(slot_start, 'HH24:MI:SS') as slot_start,
       to_char(slot_end, 'HH24:MI:SS') as slot_end,
       expires_at <= now() as expired
     from slot_offers where id = $1 for update`,
    [id],
  );
  return result.rows[0] || null;
}

async function markAccepted(client, { id, appointmentId }) {
  const result = await client.query(
    `update slot_offers
     set status = 'accepted', responded_at = now(), appointment_id = $2
     where id = $1 and status = 'pending'
     returning id`,
    [id, appointmentId],
  );
  return result.rows[0] || null;
}

async function markExpired(client, id) {
  const result = await client.query(
    `update slot_offers
     set status = 'expired', responded_at = now()
     where id = $1 and status = 'pending'
     returning id`,
    [id],
  );
  return result.rows[0] || null;
}

// API-04: chỉ các cột bệnh nhân được thấy. Không có mức ưu tiên, thứ hạng, mã lượt chờ (BR-24).
// Đề xuất còn pending nhưng đã quá hạn hiển thị là expired, không ghi gì vào DB.
async function listForPatient(patientId) {
  return query(
    `select o.id,
       case when o.status = 'pending' and o.expires_at <= now() then 'expired' else o.status end as status,
       d.name as "doctorName",
       sp.name as specialization,
       d.room,
       to_char(o.slot_date, 'YYYY-MM-DD') as date,
       to_char(o.slot_start, 'HH24:MI') as "startTime",
       to_char(o.slot_end, 'HH24:MI') as "endTime",
       o.expires_at as "expiresAt",
       o.created_at as "createdAt",
       o.responded_at as "respondedAt",
       o.appointment_id as "appointmentId"
     from slot_offers o
     join slots s on s.id = o.slot_id
     join doctors d on d.id = s.doctor_id
     join specializations sp on sp.id = d.specialization_id
     where o.patient_id = $1
     order by (o.status = 'pending' and o.expires_at > now()) desc, o.created_at desc, o.id desc
     limit 20`,
    [patientId],
  );
}

module.exports = { findById, findForUpdate, markAccepted, markExpired, listForPatient };
