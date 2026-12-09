// Test cho T5: bệnh nhân chấp nhận đề xuất (API-05, US-05).
// Mỗi test trỏ về AC trong bai-nop/day2/activity1-requirement/AcceptanceCriteria.md (NT-VIII).
// Precondition (lượt chờ, vacancy, đề xuất) được tạo bằng SQL vì Offer Engine (T4) chưa có.
const test = require("node:test");
const assert = require("node:assert/strict");
const { app, migrateAndSeed, pool } = require("../server");

// Tài khoản seed: user 1 → bệnh nhân 1 (An), user 3 → bệnh nhân 2 (Linh), user 2 → staff.
const AN = { userId: 1, patientId: 1 };
const LINH = { userId: 3, patientId: 2 };
const STAFF = 2;
const DAY = "2099-05-10";

let server;
let baseUrl;

async function request(path, { userId, method = "GET", body } = {}) {
  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(userId ? { "X-Demo-User-Id": String(userId) } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { status: response.status, body: await response.json() };
}

const accept = (offerId, user, body = {}) =>
  request(`/api/offers/${offerId}/accept`, { userId: user.userId, method: "POST", body });

async function sql(text, params = []) {
  return (await pool.query(text, params)).rows;
}

async function createSlot({ doctorId = 1, date = DAY, start = "09:00", end = "09:30", status = "available" } = {}) {
  const [row] = await sql(
    `insert into slots (doctor_id, date, start_time, end_time, status) values ($1, $2, $3, $4, $5) returning id`,
    [doctorId, date, start, end, status],
  );
  return row.id;
}

async function createAppointment(patientId, slotId, status = "booked") {
  await sql("update slots set status = 'booked' where id = $1", [slotId]);
  const [row] = await sql(
    `insert into appointments (patient_id, slot_id, status, type) values ($1, $2, $3, 'in_person') returning id`,
    [patientId, slotId, status],
  );
  return row.id;
}

// Precondition chung: S trống, P có lượt chờ, vacancy open, đề xuất cho P với hạn tùy chỉnh.
async function createOffer({ patientId = AN.patientId, slot = {}, expiresIn = "15 minutes", status = "pending" } = {}) {
  const slotId = await createSlot(slot);
  const [entry] = await sql(
    `insert into waitlist_entries (patient_id, specialization_id, doctor_id, priority, created_by)
     select $1, d.specialization_id, d.id, 'urgent', 2 from slots s join doctors d on d.id = s.doctor_id where s.id = $2
     returning id`,
    [patientId, slotId],
  );
  const [vacancy] = await sql(
    `insert into slot_vacancies (slot_id, reason) values ($1, 'cancelled') returning id`,
    [slotId],
  );
  const [offer] = await sql(
    `insert into slot_offers (vacancy_id, slot_id, waitlist_entry_id, patient_id, status, slot_date, slot_start, slot_end, expires_at)
     select $1, s.id, $2, $3, $4, s.date, s.start_time, s.end_time, now() + $5::interval from slots s where s.id = $6
     returning id`,
    [vacancy.id, entry.id, patientId, status, expiresIn, slotId],
  );
  return { offerId: offer.id, slotId, entryId: entry.id, vacancyId: vacancy.id };
}

async function offerStatus(offerId) {
  return (await sql("select status from slot_offers where id = $1", [offerId]))[0].status;
}

async function slotStatus(slotId) {
  return (await sql("select status from slots where id = $1", [slotId]))[0].status;
}

async function activeAppointmentsOnSlot(slotId) {
  return sql(
    "select id, patient_id from appointments where slot_id = $1 and status in ('booked', 'confirmed')",
    [slotId],
  );
}

test.before(async () => {
  await migrateAndSeed({ reset: true });
  server = app.listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

test.beforeEach(async () => {
  await migrateAndSeed({ reset: true });
});

test.after(async () => {
  if (server) await new Promise((resolve, reject) => server.close((e) => (e ? reject(e) : resolve())));
  await pool.end();
});

// AC-05.1
test("AC-05.1 chấp nhận đề xuất hợp lệ tạo đúng một lịch booked và đóng đề xuất, lượt chờ, vacancy", async () => {
  const { offerId, slotId, entryId, vacancyId } = await createOffer();

  const res = await accept(offerId, AN, { type: "online" });

  assert.equal(res.status, 201);
  assert.equal(res.body.data.slotId, slotId);
  assert.equal(res.body.data.patientId, AN.patientId);
  assert.equal(res.body.data.status, "booked");
  assert.equal(res.body.data.type, "online");
  // BR-24 (CX-09): dữ liệu trả cho bệnh nhân không có mức ưu tiên, dù lượt chờ là urgent.
  assert.ok(!/priority|urgent|rank/i.test(JSON.stringify(res.body)));
  assert.equal(await slotStatus(slotId), "booked");
  assert.equal((await activeAppointmentsOnSlot(slotId)).length, 1);
  assert.equal(await offerStatus(offerId), "accepted");
  assert.equal((await sql("select status from waitlist_entries where id = $1", [entryId]))[0].status, "fulfilled");
  assert.equal((await sql("select status from slot_vacancies where id = $1", [vacancyId]))[0].status, "filled");

  const mine = await request("/api/my-appointments", { userId: AN.userId });
  assert.ok(mine.body.data.some((a) => a.id === res.body.data.id));

  // Đề xuất không dùng lại được.
  const again = await accept(offerId, AN);
  assert.equal(again.status, 409);
  assert.equal(again.body.error, "Đề xuất không còn hiệu lực");
});

// AC-05.1 (BR-27 mặc định)
test("AC-05.1 không chọn hình thức khám thì mặc định in_person", async () => {
  const { offerId } = await createOffer();
  const res = await accept(offerId, AN);
  assert.equal(res.status, 201);
  assert.equal(res.body.data.type, "in_person");
});

// AC-05.1 (BR-20, BR-24)
test("AC-05.1 chấp nhận ghi thông báo cho staff, không lộ mức ưu tiên", async () => {
  const { offerId } = await createOffer();
  await accept(offerId, AN);
  const rows = await sql(
    "select recipient_role, recipient_patient_id, kind, message from notifications where offer_id = $1",
    [offerId],
  );
  assert.equal(rows.length, 1);
  assert.equal(rows[0].recipient_role, "staff");
  assert.equal(rows[0].kind, "offer_accepted");
  assert.doesNotMatch(rows[0].message, /urgent|high|normal|ưu tiên/i);
});

// AC-05.2
test("AC-05.2 còn 1 giây tới hạn vẫn chấp nhận được", async () => {
  const { offerId } = await createOffer({ expiresIn: "1 second" });
  const res = await accept(offerId, AN);
  assert.equal(res.status, 201);
});

// AC-05.3
test("AC-05.3 có lịch khác không trùng giờ thì vẫn tạo lịch mới, lịch cũ giữ nguyên", async () => {
  const otherSlot = await createSlot({ doctorId: 2, start: "14:00", end: "14:30" });
  const oldAppointment = await createAppointment(AN.patientId, otherSlot);
  const { offerId } = await createOffer({ slot: { start: "09:00", end: "09:30" } });

  const res = await accept(offerId, AN);

  assert.equal(res.status, 201);
  const old = await sql("select status from appointments where id = $1", [oldAppointment]);
  assert.equal(old[0].status, "booked");
});

// AC-05.4
test("AC-05.4 bệnh nhân khác chấp nhận hộ bị 403, đề xuất giữ nguyên hiệu lực", async () => {
  const { offerId, slotId } = await createOffer({ patientId: AN.patientId });

  const res = await accept(offerId, LINH);

  assert.equal(res.status, 403);
  assert.equal(res.body.error, "Không đủ quyền");
  assert.equal(await offerStatus(offerId), "pending");
  assert.equal(await slotStatus(slotId), "available");
  assert.equal((await activeAppointmentsOnSlot(slotId)).length, 0);
});

// AC-05.4 (vai trò)
test("AC-05.4 staff không gọi được API chấp nhận của bệnh nhân", async () => {
  const { offerId } = await createOffer();
  const res = await request(`/api/offers/${offerId}/accept`, { userId: STAFF, method: "POST", body: {} });
  assert.equal(res.status, 403);
});

// AC-05.5
test("AC-05.5 đề xuất đã từ chối thì không chấp nhận được", async () => {
  const { offerId, slotId } = await createOffer({ status: "declined" });

  const res = await accept(offerId, AN);

  assert.equal(res.status, 409);
  assert.equal(res.body.error, "Đề xuất không còn hiệu lực");
  assert.equal((await activeAppointmentsOnSlot(slotId)).length, 0);
});

// AC-05.6
test("AC-05.6 đề xuất quá hạn bị từ chối dù slot còn trống, và được đánh dấu expired", async () => {
  const { offerId, slotId } = await createOffer({ expiresIn: "-1 minute" });

  const res = await accept(offerId, AN);

  assert.equal(res.status, 409);
  assert.equal(res.body.error, "Đề xuất đã hết hạn");
  assert.equal(await offerStatus(offerId), "expired");
  assert.equal(await slotStatus(slotId), "available");
  assert.equal((await activeAppointmentsOnSlot(slotId)).length, 0);

  // CX-01: bấm lại sau khi đã đánh dấu expired vẫn nhận đúng lý do "hết hạn".
  const again = await accept(offerId, AN);
  assert.equal(again.status, 409);
  assert.equal(again.body.error, "Đề xuất đã hết hạn");
  assert.equal((await activeAppointmentsOnSlot(slotId)).length, 0);
});

// AC-05.6 (CX-01): lượt quét đã đổi sang expired trước khi bệnh nhân bấm.
test("AC-05.6 đề xuất đã bị lượt quét đánh dấu expired thì báo đã hết hạn", async () => {
  const { offerId, slotId } = await createOffer({ status: "expired" });
  const res = await accept(offerId, AN);
  assert.equal(res.status, 409);
  assert.equal(res.body.error, "Đề xuất đã hết hạn");
  assert.equal((await activeAppointmentsOnSlot(slotId)).length, 0);
});

// AC-05.7
test("AC-05.7 slot đã có lịch của người khác thì từ chối, lịch người kia giữ nguyên", async () => {
  const { offerId, slotId } = await createOffer();
  const linhAppointment = await createAppointment(LINH.patientId, slotId);

  const res = await accept(offerId, AN);

  assert.equal(res.status, 409);
  assert.equal(res.body.error, "Khung giờ không còn trống");
  assert.equal(await slotStatus(slotId), "booked");
  assert.deepEqual(await activeAppointmentsOnSlot(slotId), [{ id: linhAppointment, patient_id: LINH.patientId }]);
  assert.equal(await offerStatus(offerId), "pending");
});

// AC-05.7 (chặn giờ)
test("AC-05.7 slot bị nhân viên chặn giờ thì từ chối", async () => {
  const { offerId, slotId } = await createOffer();
  const block = await request(`/api/slots/${slotId}`, { userId: STAFF, method: "PUT", body: { status: "booked" } });
  assert.equal(block.status, 200);

  const res = await accept(offerId, AN);

  assert.equal(res.status, 409);
  assert.equal(res.body.error, "Khung giờ không còn trống");
  assert.equal((await activeAppointmentsOnSlot(slotId)).length, 0);
});

// AC-05.8
test("AC-05.8 bệnh nhân đã có lịch trùng giờ thì từ chối, lịch vừa đặt giữ nguyên", async () => {
  const { offerId, slotId } = await createOffer({ slot: { doctorId: 1, start: "09:00", end: "09:30" } });
  // Sau khi nhận đề xuất, An tự đặt một slot bác sĩ khác giao giờ 09:15-09:45.
  const otherSlot = await createSlot({ doctorId: 2, start: "09:15", end: "09:45" });
  const booked = await request("/api/appointments", { userId: AN.userId, method: "POST", body: { slotId: otherSlot } });
  assert.equal(booked.status, 201);

  const res = await accept(offerId, AN);

  assert.equal(res.status, 409);
  assert.equal(res.body.error, "Bạn đã có lịch trùng giờ");
  assert.equal((await activeAppointmentsOnSlot(slotId)).length, 0);
  assert.equal((await activeAppointmentsOnSlot(otherSlot)).length, 1);
});

// AC-05.8 (biên): slot liền kề không tính là trùng.
test("AC-05.8 lịch kết thúc đúng lúc slot đề xuất bắt đầu không bị coi là trùng", async () => {
  const before = await createSlot({ doctorId: 2, start: "08:30", end: "09:00" });
  await createAppointment(AN.patientId, before);
  const { offerId } = await createOffer({ slot: { start: "09:00", end: "09:30" } });

  const res = await accept(offerId, AN);
  assert.equal(res.status, 201);
});

// AC-05.9 (P1 gửi hai lần)
test("AC-05.9 hai yêu cầu chấp nhận đồng thời chỉ một thành công, bên kia 409 rõ ràng", async () => {
  const { offerId, slotId } = await createOffer();

  const results = await Promise.all([accept(offerId, AN), accept(offerId, AN)]);

  assert.deepEqual(results.map((r) => r.status).sort(), [201, 409]);
  assert.equal(results.find((r) => r.status === 409).body.error, "Đề xuất không còn hiệu lực");
  assert.equal((await activeAppointmentsOnSlot(slotId)).length, 1);
});

// AC-05.9 (chấp nhận vs đặt trực tiếp)
test("AC-05.9 chấp nhận đồng thời với người khác đặt trực tiếp: đúng một lịch hoạt động, không lỗi 500", async () => {
  const { offerId, slotId } = await createOffer();

  const results = await Promise.all([
    accept(offerId, AN),
    request("/api/appointments", { userId: LINH.userId, method: "POST", body: { slotId } }),
  ]);

  assert.deepEqual(results.map((r) => r.status).sort(), [201, 409]);
  assert.ok(results.every((r) => r.status < 500));
  assert.equal((await activeAppointmentsOnSlot(slotId)).length, 1);
});

// AC-10.7 (CX-07): câu lệnh hết hạn của lượt quét có điều kiện thời gian thì không đụng đề xuất còn hạn.
const SWEEP_EXPIRE = `update slot_offers set status = 'expired', responded_at = now()
  where id = $1 and status = 'pending' and expires_at <= now()`;

test("AC-10.7 lượt quét không làm hết hạn đề xuất còn hạn; bệnh nhân vẫn nhận được", async () => {
  const { offerId } = await createOffer();
  const sweep = await pool.query(SWEEP_EXPIRE, [offerId]);
  assert.equal(sweep.rowCount, 0);
  assert.equal((await accept(offerId, AN)).status, 201);
});

test("AC-10.7 chấp nhận đúng lúc chạm hạn, chạy cùng lượt quét: chỉ một kết quả xảy ra", async () => {
  for (let round = 0; round < 5; round += 1) {
    await migrateAndSeed({ reset: true });
    const { offerId, slotId } = await createOffer({ expiresIn: "150 milliseconds" });
    await new Promise((resolve) => setTimeout(resolve, 140));

    const [res, sweep] = await Promise.all([accept(offerId, AN), pool.query(SWEEP_EXPIRE, [offerId])]);

    const status = await offerStatus(offerId);
    const active = await activeAppointmentsOnSlot(slotId);
    if (res.status === 201) {
      assert.equal(sweep.rowCount, 0);
      assert.equal(status, "accepted");
      assert.equal(active.length, 1);
    } else {
      assert.equal(res.status, 409);
      assert.equal(res.body.error, "Đề xuất đã hết hạn");
      assert.equal(status, "expired");
      assert.equal(active.length, 0);
    }
  }
});

// AC-05.10
test("AC-05.10 mã đề xuất sai định dạng bị từ chối bằng tiếng Việt, không đổi dữ liệu", async () => {
  const { offerId } = await createOffer();
  for (const bad of ["abc", "0", "-5", "1.5", "12abc", "99999999999"]) {
    const res = await accept(bad, AN);
    assert.equal(res.status, 400, `id=${bad}`);
    assert.equal(res.body.error, "Mã đề xuất không hợp lệ");
  }
  assert.equal(await offerStatus(offerId), "pending");
});

// AC-05.10
test("AC-05.10 mã đề xuất không tồn tại trả 404 tiếng Việt", async () => {
  const res = await accept(999999, AN);
  assert.equal(res.status, 404);
  assert.equal(res.body.error, "Không tìm thấy đề xuất");
});

// AC-05.10 (BR-27)
test("AC-05.10 hình thức khám không hợp lệ trả 400, không đổi dữ liệu", async () => {
  const { offerId, slotId } = await createOffer();
  for (const type of ["video", null, ""]) {
    const res = await accept(offerId, AN, { type });
    assert.equal(res.status, 400, `type=${JSON.stringify(type)}`);
    assert.equal(res.body.error, "Hình thức khám không hợp lệ");
  }
  assert.equal(await offerStatus(offerId), "pending");
  assert.equal(await slotStatus(slotId), "available");
});

// AC-05.11
test("AC-05.11 nhân viên đã sửa giờ slot thì đề xuất không chấp nhận được", async () => {
  const { offerId, slotId } = await createOffer({ slot: { start: "09:00", end: "09:30" } });
  const edit = await request(`/api/slots/${slotId}`, {
    userId: STAFF,
    method: "PUT",
    body: { startTime: "10:00", endTime: "10:30" },
  });
  assert.equal(edit.status, 200);

  const res = await accept(offerId, AN);

  assert.equal(res.status, 409);
  assert.equal(res.body.error, "Khung giờ đã thay đổi");
  assert.equal((await activeAppointmentsOnSlot(slotId)).length, 0);
});

// AC-05.11 (CX-02): chỉ đổi giờ kết thúc cũng là sửa giờ.
test("AC-05.11 nhân viên chỉ đổi giờ kết thúc thì đề xuất cũng không chấp nhận được", async () => {
  const { offerId, slotId } = await createOffer({ slot: { start: "09:00", end: "09:30" } });
  const edit = await request(`/api/slots/${slotId}`, { userId: STAFF, method: "PUT", body: { endTime: "10:00" } });
  assert.equal(edit.status, 200);

  const res = await accept(offerId, AN);

  assert.equal(res.status, 409);
  assert.equal(res.body.error, "Khung giờ đã thay đổi");
  assert.equal((await activeAppointmentsOnSlot(slotId)).length, 0);
});

// BR-28 (CX-04): lượt chờ không còn waiting hoặc không thuộc bệnh nhân → hủy cả giao dịch.
test("BR-28 lượt chờ đã bị rút hoặc thuộc người khác thì không tạo lịch, không đổi gì", async () => {
  for (const setup of [
    (entryId) => sql("update waitlist_entries set status = 'removed' where id = $1", [entryId]),
    (entryId) => sql("update waitlist_entries set patient_id = $2 where id = $1", [entryId, LINH.patientId]),
  ]) {
    await migrateAndSeed({ reset: true });
    const { offerId, slotId, entryId, vacancyId } = await createOffer();
    await setup(entryId);

    const res = await accept(offerId, AN);

    assert.equal(res.status, 409);
    assert.equal(res.body.error, "Đề xuất không còn hiệu lực");
    assert.equal(await offerStatus(offerId), "pending");
    assert.equal(await slotStatus(slotId), "available");
    assert.equal((await activeAppointmentsOnSlot(slotId)).length, 0);
    assert.equal((await sql("select status from slot_vacancies where id = $1", [vacancyId]))[0].status, "open");
    assert.equal((await sql("select count(*)::int as n from notifications"))[0].n, 0);
  }
});

// DC-1 → DC-4 (CX-08): chỉ mục duy nhất ở DB là lớp phòng thủ cuối (NT-V).
test("DC-1..DC-4 DB từ chối bản ghi trùng và cho phép lại khi bản ghi cũ rời trạng thái", async () => {
  const { offerId, slotId, entryId, vacancyId } = await createOffer();
  const otherSlot = await createSlot({ start: "11:00", end: "11:30" });
  const rejects = (text, params) => assert.rejects(pool.query(text, params), { code: "23505" });
  const offerInsert = `insert into slot_offers (vacancy_id, slot_id, waitlist_entry_id, patient_id, slot_date, slot_start, slot_end, expires_at)
    values ($1, $2, $3, $4, '${DAY}', '09:00', '09:30', now() + interval '15 minutes')`;
  const [linhEntry] = await sql(
    "insert into waitlist_entries (patient_id, specialization_id, priority) values ($1, 1, 'normal') returning id",
    [LINH.patientId],
  );

  await rejects(offerInsert, [vacancyId, slotId, linhEntry.id, LINH.patientId]); // DC-1 cùng slot
  await rejects(offerInsert, [vacancyId, otherSlot, entryId, AN.patientId]); // DC-2 cùng bệnh nhân
  await rejects("insert into slot_vacancies (slot_id, reason) values ($1, 'reopened')", [slotId]); // DC-3
  await rejects(
    "insert into waitlist_entries (patient_id, specialization_id, priority) values ($1, 1, 'high')",
    [AN.patientId],
  ); // DC-4

  // Bản ghi cũ rời trạng thái thuộc chỉ mục thì tạo mới được.
  await sql("update slot_offers set status = 'declined' where id = $1", [offerId]);
  await sql("update slot_vacancies set status = 'exhausted' where id = $1", [vacancyId]);
  await sql("update waitlist_entries set status = 'fulfilled' where id = $1", [entryId]);
  await pool.query(offerInsert, [vacancyId, slotId, linhEntry.id, LINH.patientId]);
  await pool.query("insert into slot_vacancies (slot_id, reason) values ($1, 'reopened')", [slotId]);
  await pool.query(
    "insert into waitlist_entries (patient_id, specialization_id, priority) values ($1, 1, 'high')",
    [AN.patientId],
  );
});

// Thứ tự kiểm tra (development-context.md mục 9, Q-T2): người không phải chủ luôn nhận 403,
// kể cả khi gửi kèm hình thức khám sai. Không để lộ cho người khác biết đề xuất có hợp lệ hay không.
test("AC-05.4 người khác gửi kèm hình thức khám sai vẫn nhận 403, không phải 400", async () => {
  const { offerId } = await createOffer();
  const res = await accept(offerId, LINH, { type: "video" });
  assert.equal(res.status, 403);
  assert.equal(res.body.error, "Không đủ quyền");
  assert.equal(await offerStatus(offerId), "pending");
});

// AC-05.10: "không lộ chi tiết kỹ thuật" áp dụng cả khi body không phải JSON.
test("AC-05.10 body không phải JSON trả 400 tiếng Việt, không lộ lỗi phân tích, không đổi dữ liệu", async () => {
  const { offerId, slotId } = await createOffer();
  const response = await fetch(`${baseUrl}/api/offers/${offerId}/accept`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Demo-User-Id": String(AN.userId) },
    body: "{not json",
  });
  const body = await response.json();
  assert.equal(response.status, 400);
  assert.equal(body.error, "Dữ liệu gửi lên không hợp lệ");
  assert.doesNotMatch(JSON.stringify(body), /token|JSON|position|syntax/i);
  assert.equal(await offerStatus(offerId), "pending");
  assert.equal(await slotStatus(slotId), "available");
});

// NT-I: bộ xử lý lỗi mới chỉ gắn cho API của danh sách chờ; endpoint cũ giữ nguyên cách báo lỗi.
test("NT-I endpoint cũ vẫn báo lỗi body hỏng như trước, không bị bộ xử lý lỗi mới thay đổi", async () => {
  const response = await fetch(`${baseUrl}/api/appointments`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Demo-User-Id": String(AN.userId) },
    body: "{not json",
  });
  const body = await response.json();
  assert.equal(response.status, 400);
  assert.notEqual(body.error, "Dữ liệu gửi lên không hợp lệ");
});

// AC-05.1: lịch trả về là lịch đã ghi trong cùng giao dịch (CX-05), và khớp với "Lịch của tôi".
test("AC-05.1 lịch trả về sau khi nhận trùng khớp với lịch trong Lịch của tôi", async () => {
  const { offerId } = await createOffer();
  const res = await accept(offerId, AN, { type: "online" });
  assert.equal(res.status, 201);
  const mine = await request("/api/my-appointments", { userId: AN.userId });
  assert.deepEqual(
    mine.body.data.find((item) => item.id === res.body.data.id),
    res.body.data,
  );
});

/* ─────────────────────────  US-04 Xem đề xuất của tôi (API-04, phần tối thiểu của T7)  ───────────────────────── */

test("AC-04.1 bệnh nhân thấy đề xuất đang chờ của mình kèm bác sĩ, phòng, giờ khám và hạn trả lời", async () => {
  const { offerId } = await createOffer();
  const res = await request("/api/my-offers", { userId: AN.userId });
  assert.equal(res.status, 200);
  assert.equal(res.body.data.length, 1);
  const offer = res.body.data[0];
  assert.equal(offer.id, offerId);
  assert.equal(offer.status, "pending");
  assert.equal(offer.doctorName, "BS. Phạm Mạnh Hùng");
  assert.equal(offer.room, "A-201");
  assert.equal(offer.date, DAY);
  assert.equal(offer.startTime, "09:00");
  assert.equal(offer.endTime, "09:30");
  assert.ok(new Date(offer.expiresAt) > new Date());
});

test("AC-04.2 API-04 không trả mức ưu tiên, thứ hạng hay mã lượt chờ (BR-24)", async () => {
  await createOffer();
  const res = await request("/api/my-offers", { userId: AN.userId });
  const keys = Object.keys(res.body.data[0]);
  for (const hidden of ["priority", "rank", "position", "waitlistEntryId", "waitlist_entry_id", "vacancyId", "patientId"]) {
    assert.ok(!keys.includes(hidden), hidden);
  }
  assert.doesNotMatch(JSON.stringify(res.body), /urgent|high|normal/);
});

test("AC-04.3 bệnh nhân chỉ thấy đề xuất của chính mình, nhân viên bị chặn (BR-E09)", async () => {
  await createOffer({ patientId: AN.patientId });
  const linh = await request("/api/my-offers", { userId: LINH.userId });
  assert.equal(linh.status, 200);
  assert.deepEqual(linh.body.data, []);
  const staff = await request("/api/my-offers", { userId: STAFF });
  assert.equal(staff.status, 403);
});

test("AC-04.4 đề xuất quá hạn hiển thị là đã hết hạn dù lượt quét chưa chạy, không ghi vào DB", async () => {
  const { offerId } = await createOffer({ expiresIn: "-1 minute" });
  const res = await request("/api/my-offers", { userId: AN.userId });
  assert.equal(res.body.data[0].status, "expired");
  assert.equal(await offerStatus(offerId), "pending");
});

test("AC-04.4 sau khi nhận, đề xuất hiển thị đã nhận kèm mã lịch hẹn", async () => {
  const { offerId } = await createOffer();
  const accepted = await accept(offerId, AN);
  const res = await request("/api/my-offers", { userId: AN.userId });
  assert.equal(res.body.data[0].status, "accepted");
  assert.equal(res.body.data[0].appointmentId, accepted.body.data.id);
});

test("AC-04.4 bệnh nhân chưa có đề xuất nào nhận danh sách rỗng", async () => {
  const res = await request("/api/my-offers", { userId: AN.userId });
  assert.equal(res.status, 200);
  assert.deepEqual(res.body.data, []);
});

/* ─────────────────────────  Dữ liệu demo  ───────────────────────── */

test("Demo: lệnh demo:offer tạo đề xuất nhận được qua API-05, không chèn trùng khi bệnh nhân đã có đề xuất chờ", async () => {
  const { createDemoOffer } = require("../scripts/demo-offer");
  const log = console.log;
  console.log = () => {};
  try {
    await createDemoOffer(AN.patientId, 15);
    await assert.rejects(createDemoOffer(AN.patientId, 15), /đang chờ/);
  } finally {
    console.log = log;
  }
  const [offer] = await sql("select id from slot_offers where patient_id = $1 and status = 'pending'", [AN.patientId]);
  const res = await accept(offer.id, AN);
  assert.equal(res.status, 201);
});
