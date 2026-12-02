const { pool } = require("./pool");
const { migrate } = require("./migrate");
const { seed } = require("./seed");

// Dữ liệu mẫu cho buổi demo API (Postman). Xóa sạch dữ liệu, nạp lại seed gốc,
// rồi thêm sẵn một số mục chờ để danh sách chờ không trống khi bắt đầu demo.
// Cố ý KHÔNG thêm Phạm Thảo Nhi: collection Postman sẽ thêm Nhi ở bước đầu (US-01).
// Không tạo "lần trống" nên worker không tự gửi đề xuất cho tới khi demo tạo slot mới.

async function seedDemo() {
  await migrate();
  await seed({ reset: true });

  await pool.query(`
    with today as (
      select (now() at time zone 'Asia/Ho_Chi_Minh')::date as d
    ),
    entries as (
      insert into waitlist_entries
        (patient_id, specialization_id, doctor_id, from_date, to_date, preferred_type,
         priority, note, status, cancel_reason, created_by, created_at)
      select v.patient_id, v.specialization_id, v.doctor_id,
             today.d, today.d + v.days, v.preferred_type,
             v.priority, v.note, v.status, v.cancel_reason, 2,
             now() - (v.minutes_ago || ' minutes')::interval
      from today, (values
        (1, 1, null::int, 14, 'in_person', 3, 'Muốn khám sớm nếu có giờ trống', 'waiting', null, 120),
        (3, 2, 2, 10, 'in_person', 2, null, 'waiting', null, 90),
        (5, 3, null::int, 7, 'online', 3, 'Ưu tiên buổi chiều', 'waiting', null, 60),
        (2, 4, null::int, 14, 'in_person', 1, null, 'waiting', null, 30),
        (3, 5, null::int, 14, 'in_person', 3, null, 'cancelled', 'manual', 200)
      ) as v(patient_id, specialization_id, doctor_id, days, preferred_type,
             priority, note, status, cancel_reason, minutes_ago)
      returning id, priority, created_at
    )
    insert into waitlist_priority_history
      (waitlist_entry_id, old_priority, new_priority, reason, changed_by, changed_at)
    select id, null, priority, 'Mức ban đầu khi thêm vào danh sách chờ (dữ liệu demo)', 2, created_at
    from entries;
  `);
}

if (require.main === module) {
  seedDemo()
    .then(() => {
      console.log("Đã nạp dữ liệu demo: 4 mục đang chờ, 1 mục đã hủy.");
      return pool.end();
    })
    .catch((error) => {
      console.error(error);
      pool.end().finally(() => process.exit(1));
    });
}

module.exports = { seedDemo };
