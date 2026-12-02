const { query } = require("../db/pool");
const { httpError } = require("../errors");

// Bảng slot_vacancies: "lần trống", kiêm hàng đợi bền (outbox) cho Offer Engine (ADR-008).

/**
 * Ghi một lần trống mở cho slot, trong giao dịch của thao tác gốc (BR-17, BR-35 theo D-3).
 * Nếu slot đã có lần trống mở thì không ghi thêm (chỉ mục one_open_vacancy_per_slot).
 * Lỗi CSDL được đổi thành thông báo tiếng Việt chung để endpoint cũ không lộ tên bảng mới (D-7 b).
 */
async function openVacancy(client, slotId, cause) {
  try {
    await client.query(
      `insert into slot_vacancies (slot_id, cause)
       values ($1, $2)
       on conflict (slot_id) where status = 'open' do nothing`,
      [slotId, cause],
    );
  } catch (error) {
    console.error("[waitlist] Không ghi được lần trống", error.message);
    throw httpError(500, "Lỗi hệ thống, vui lòng thử lại");
  }
}

/** Lần trống "chưa được xét": đang mở và không có đề xuất chờ (BR-39, định nghĩa D-4). */
async function listUnconsidered(limit) {
  return query(
    `select
       v.id,
       v.slot_id as "slotId",
       to_char(s.date, 'YYYY-MM-DD') as date,
       to_char(s.start_time, 'HH24:MI') as "startTime"
     from slot_vacancies v
     join slots s on s.id = v.slot_id
     where v.status = 'open'
       and not exists (
         select 1 from slot_offers o where o.vacancy_id = v.id and o.status = 'pending'
       )
     order by v.created_at asc, v.id asc
     limit $1`,
    [limit],
  );
}

async function findSlotId(vacancyId) {
  const rows = await query("select slot_id from slot_vacancies where id = $1", [vacancyId]);
  return rows[0] ? rows[0].slot_id : null;
}

async function lockById(client, vacancyId) {
  const result = await client.query(
    "select id, slot_id, status, attempts from slot_vacancies where id = $1 for update",
    [vacancyId],
  );
  return result.rows[0] || null;
}

async function findOpenBySlotForUpdate(client, slotId) {
  const result = await client.query(
    "select id from slot_vacancies where slot_id = $1 and status = 'open' for update",
    [slotId],
  );
  return result.rows[0] || null;
}

/** Đóng lần trống kèm kết quả (BR-26, BR-44). Chỉ đóng khi còn mở. */
async function close(client, vacancyId, outcome) {
  const result = await client.query(
    `update slot_vacancies
     set status = 'closed', outcome = $2, closed_at = now()
     where id = $1 and status = 'open'
     returning id`,
    [vacancyId, outcome],
  );
  return result.rows[0] || null;
}

/** Ghi một lần xét lỗi (D-8). Trả về số lần thử sau khi tăng. */
async function recordFailure(vacancyId, message) {
  const rows = await query(
    `update slot_vacancies
     set attempts = attempts + 1, last_error = left($2, 500)
     where id = $1 and status = 'open'
     returning attempts`,
    [vacancyId, message],
  );
  return rows[0] ? rows[0].attempts : null;
}

module.exports = {
  openVacancy,
  listUnconsidered,
  findSlotId,
  lockById,
  findOpenBySlotForUpdate,
  close,
  recordFailure,
};
