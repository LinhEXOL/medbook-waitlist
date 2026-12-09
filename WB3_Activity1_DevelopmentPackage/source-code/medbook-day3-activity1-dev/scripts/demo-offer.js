// Tạo một đề xuất "đang chờ" để chạy thử API-05 trên giao diện khi chưa có Offer Engine (T4).
// Chỉ dùng cho môi trường demo và kiểm thử thủ công; không chạy trong npm start hay npm test.
//
//   npm run demo:offer                 đề xuất cho bệnh nhân 1 (Nguyễn Minh An), hạn 15 phút
//   npm run demo:offer -- 2 1          đề xuất cho bệnh nhân 2, hạn 1 phút (thử hết hạn)
const { pool } = require("../src/db/pool");

const OFFER_MINUTES_DEFAULT = 15; // BR-11: X = 15 phút
const STAFF_USER_ID = 2; // Điều phối viên Mai (dữ liệu seed)
const DOCTOR_ID = 1; // BS. Phạm Mạnh Hùng, Tim mạch

async function createDemoOffer(patientId, minutes) {
  const client = await pool.connect();
  try {
    await client.query("begin");

    const patient = (
      await client.query(
        `select p.id, p.name, u.email from patients p join users u on u.patient_id = p.id where p.id = $1`,
        [patientId],
      )
    ).rows[0];
    if (!patient) throw new Error(`Không có bệnh nhân ${patientId} trong dữ liệu mẫu`);

    const pending = (
      await client.query("select id from slot_offers where patient_id = $1 and status = 'pending'", [patientId])
    ).rows[0];
    if (pending) throw new Error(`Bệnh nhân này đã có đề xuất #${pending.id} đang chờ (DC-2). Nhận hoặc chạy lại seed trước.`);

    // Khung giờ 30 phút, 3 ngày sau theo giờ Việt Nam, không giao với slot nào của bác sĩ và lịch nào của bệnh nhân.
    const slot = (
      await client.query(
        `with day as (select (now() at time zone 'Asia/Ho_Chi_Minh')::date + 3 as d),
         candidate as (
           select day.d as date, t::time as start_time, (t + interval '30 minutes')::time as end_time
           from day, generate_series(timestamp '2000-01-01 07:00', timestamp '2000-01-01 16:30', interval '30 minutes') as t
         )
         insert into slots (doctor_id, date, start_time, end_time, status)
         select $1, c.date, c.start_time, c.end_time, 'available'
         from candidate c
         where not exists (
           select 1 from slots s where s.doctor_id = $1 and s.date = c.date
             and s.start_time < c.end_time and c.start_time < s.end_time)
           and not exists (
           select 1 from appointments a join slots s on s.id = a.slot_id
           where a.patient_id = $2 and a.status in ('booked', 'confirmed') and s.date = c.date
             and s.start_time < c.end_time and c.start_time < s.end_time)
         order by c.start_time
         limit 1
         returning id, to_char(date, 'YYYY-MM-DD') as date, to_char(start_time, 'HH24:MI') as start`,
        [DOCTOR_ID, patientId],
      )
    ).rows[0];
    if (!slot) throw new Error("Không còn khung giờ trống để tạo đề xuất demo");

    const entry =
      (
        await client.query(
          `select w.id from waitlist_entries w join doctors d on d.specialization_id = w.specialization_id
           where w.patient_id = $1 and d.id = $2 and w.status = 'waiting'`,
          [patientId, DOCTOR_ID],
        )
      ).rows[0] ||
      (
        await client.query(
          `insert into waitlist_entries (patient_id, specialization_id, doctor_id, priority, created_by)
           select $1, specialization_id, id, 'high', $3 from doctors where id = $2
           returning id`,
          [patientId, DOCTOR_ID, STAFF_USER_ID],
        )
      ).rows[0];

    const vacancy = (
      await client.query("insert into slot_vacancies (slot_id, reason) values ($1, 'cancelled') returning id", [slot.id])
    ).rows[0];

    const offer = (
      await client.query(
        `insert into slot_offers (vacancy_id, slot_id, waitlist_entry_id, patient_id, slot_date, slot_start, slot_end, expires_at)
         select $1, s.id, $2, $3, s.date, s.start_time, s.end_time, now() + make_interval(mins => $4)
         from slots s where s.id = $5
         returning id`,
        [vacancy.id, entry.id, patientId, minutes, slot.id],
      )
    ).rows[0];

    await client.query("commit");
    console.log(`Đã tạo đề xuất #${offer.id} cho ${patient.name} (đăng nhập ${patient.email}, mật khẩu demo123)`);
    console.log(`Khung giờ ${slot.date} ${slot.start}, hạn trả lời ${minutes} phút.`);
  } catch (error) {
    await client.query("rollback");
    throw error;
  } finally {
    client.release();
  }
}

if (require.main === module) {
  const patientId = Number(process.argv[2] || 1);
  const minutes = Number(process.argv[3] || OFFER_MINUTES_DEFAULT);
  if (!Number.isInteger(patientId) || patientId <= 0 || !Number.isInteger(minutes) || minutes <= 0) {
    console.error("Cách dùng: npm run demo:offer -- [mã bệnh nhân] [số phút]");
    process.exit(1);
  }
  createDemoOffer(patientId, minutes)
    .then(() => pool.end())
    .catch((error) => {
      console.error(error.message);
      pool.end().finally(() => process.exit(1));
    });
}

module.exports = { createDemoOffer };
