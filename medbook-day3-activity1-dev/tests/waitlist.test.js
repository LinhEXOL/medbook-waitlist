// Kiểm thử chức năng danh sách chờ (WB-3 Activity 1, Bước 3). Viết từ Acceptance Criteria
// (bai-nop/day2/activity1-requirement/AcceptanceCriteria.md), không suy ra từ code (nguyên tắc VIII).
// Vòng xử lý được gọi trực tiếp bằng worker.tick() để kết quả xác định (AD D-11).
const test = require("node:test");
const assert = require("node:assert/strict");
const { app, migrateAndSeed, pool } = require("../server");
const worker = require("../src/worker");

// Tài khoản demo (seed): user 2 = staff; user 1/3/4/5/6 = bệnh nhân 1/2/3/4/5.
const STAFF = 2;
const USER_OF_PATIENT = { 1: 1, 2: 3, 3: 4, 4: 5, 5: 6 };

let server;
let baseUrl;

async function request(path, { method = "GET", user, body } = {}) {
  const headers = { "Content-Type": "application/json" };
  if (user) headers["X-Demo-User-Id"] = String(user);
  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { status: response.status, body: await response.json() };
}

async function sql(text, params = []) {
  return (await pool.query(text, params)).rows;
}

async function vnDate(offsetDays) {
  const rows = await sql(
    "select to_char((now() at time zone 'Asia/Ho_Chi_Minh')::date + $1::int, 'YYYY-MM-DD') as d",
    [offsetDays],
  );
  return rows[0].d;
}

/** Tạo slot tương lai (bác sĩ 1, Tim mạch) đang có lịch của `patientId`; trả về { slotId, appointmentId }. */
async function bookedSlot({ patientId = 3, doctorId = 1, dayOffset = 2, start = "10:00", end = "10:30" } = {}) {
  const [slot] = await sql(
    `insert into slots (doctor_id, date, start_time, end_time, status)
     values ($1, current_date + $2::int, $3, $4, 'booked') returning id`,
    [doctorId, dayOffset, start, end],
  );
  const [appointment] = await sql(
    "insert into appointments (patient_id, slot_id, status) values ($1, $2, 'booked') returning id",
    [patientId, slot.id],
  );
  return { slotId: slot.id, appointmentId: appointment.id };
}

async function addToWaitlist(patientId, overrides = {}) {
  const res = await request("/api/staff/waitlist", {
    method: "POST",
    user: STAFF,
    body: {
      patientId,
      specializationId: 1,
      fromDate: await vnDate(0),
      toDate: await vnDate(10),
      priority: 3,
      priorityReason: "Theo chỉ định bác sĩ",
      ...overrides,
    },
  });
  assert.equal(res.status, 201, JSON.stringify(res.body));
  return res.body.data;
}

async function cancel(appointmentId, user = STAFF) {
  const res = await request(`/api/appointments/${appointmentId}/cancel`, { method: "POST", user, body: {} });
  assert.equal(res.status, 200, JSON.stringify(res.body));
  return res;
}

async function pendingOfferFor(patientId) {
  const res = await request("/api/my-offers?status=pending", { user: USER_OF_PATIENT[patientId] });
  assert.equal(res.status, 200);
  return res.body.data[0] || null;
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
  worker.stop();
  if (server) {
    await new Promise((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  }
  await pool.end();
});

// AC-05.1, BR-17, BR-22, BR-23, BR-35
test("AC-05.1 hủy lịch tạo đề xuất cho bệnh nhân phù hợp và giữ chỗ slot", async () => {
  await addToWaitlist(4);
  const { slotId, appointmentId } = await bookedSlot();

  const cancelRes = await cancel(appointmentId, USER_OF_PATIENT[3]);
  // BR-35: phản hồi endpoint cũ không đổi, slot available lúc thao tác gốc hoàn tất.
  assert.equal(cancelRes.body.data.status, "cancelled");
  assert.deepEqual((await sql("select status from slots where id = $1", [slotId]))[0], { status: "available" });

  await worker.tick();

  const offer = await pendingOfferFor(4);
  assert.ok(offer, "bệnh nhân 4 phải có đề xuất");
  assert.equal(offer.status, "pending");
  const minutes = (new Date(offer.expiresAt) - new Date(offer.createdAt)) / 60000;
  assert.equal(Math.round(minutes), 30); // BR-23 (Q13 Assumed)
  assert.deepEqual((await sql("select status from slots where id = $1", [slotId]))[0], { status: "booked" });

  // BR-22: slot đang giữ không xuất hiện trong danh sách trống và luồng đặt thường nhận 409.
  const available = await request("/api/doctors/1/slots", { user: 1 });
  assert.ok(!available.body.data.some((slot) => slot.id === slotId));
  const book = await request("/api/appointments", { method: "POST", user: 1, body: { slotId } });
  assert.equal(book.status, 409);

  // N-06 (US-07, US-18): staff thấy đề xuất đang chờ kèm slotId để gắn nhãn "đang giữ".
  const staffView = await request("/api/staff/offers?status=pending", { user: STAFF });
  assert.equal(staffView.status, 200);
  assert.deepEqual(
    staffView.body.data.map((item) => [item.slotId, item.patientName, item.status]),
    [[slotId, "Phạm Thảo Nhi", "pending"]],
  );
  assert.equal((await request("/api/staff/offers?date=2026-13-99x", { user: STAFF })).status, 400);
  // CR-10: ngày đúng định dạng nhưng không có thật cũng phải là 400, không phải 500.
  const badDate = await request("/api/staff/offers?date=2026-13-45", { user: STAFF });
  assert.equal(badDate.status, 400);
  assert.equal(badDate.body.error, "Ngày không hợp lệ");
  assert.equal((await request("/api/staff/offers", { user: 5 })).status, 403);
});

// AC-05.2, AC-05.10, BR-19
test("AC-05.2 chọn theo mức ưu tiên, cùng mức thì ai vào danh sách trước", async () => {
  await addToWaitlist(4, { priority: 2 });
  await addToWaitlist(5, { priority: 1 });
  await addToWaitlist(1, { priority: 1 });
  const { appointmentId } = await bookedSlot();
  await cancel(appointmentId);
  await worker.tick();

  assert.ok(await pendingOfferFor(5), "mức 1 vào trước được mời trước");
  assert.equal(await pendingOfferFor(1), null);
  assert.equal(await pendingOfferFor(4), null);
});

// AC-05.3, BR-26, BR-44
test("AC-05.3 không có ứng viên: slot trở lại available, lần trống đóng kèm kết quả", async () => {
  const { slotId, appointmentId } = await bookedSlot();
  await cancel(appointmentId);
  await worker.tick();

  assert.deepEqual((await sql("select status from slots where id = $1", [slotId]))[0], { status: "available" });
  const [vacancy] = await sql("select status, outcome, closed_at is not null as closed from slot_vacancies where slot_id = $1", [slotId]);
  assert.deepEqual(vacancy, { status: "closed", outcome: "unfilled_no_candidate", closed: true });
});

// AC-05.5, BR-21, BR-32, BR-42
test("AC-05.5 slot còn dưới 3 giờ (giờ Việt Nam) thì không tạo đề xuất", async () => {
  await addToWaitlist(4);
  const [slot] = await sql(
    `insert into slots (doctor_id, date, start_time, end_time, status)
     select 1, (t)::date, (t)::time, (t + interval '30 minutes')::time, 'booked'
     from (select (now() at time zone 'Asia/Ho_Chi_Minh') + interval '1 hour' as t) x
     returning id`,
  );
  const [appointment] = await sql(
    "insert into appointments (patient_id, slot_id, status) values (3, $1, 'booked') returning id",
    [slot.id],
  );
  await cancel(appointment.id);
  await worker.tick();

  assert.equal(await pendingOfferFor(4), null);
  const [vacancy] = await sql("select outcome from slot_vacancies where slot_id = $1", [slot.id]);
  // Gần nửa đêm thì giờ kết thúc nhỏ hơn giờ bắt đầu: BR-42 đóng với invalid_slot.
  assert.ok(["unfilled_near_start", "invalid_slot"].includes(vacancy.outcome), vacancy.outcome);
  assert.deepEqual((await sql("select status from slots where id = $1", [slot.id]))[0], { status: "available" });
});

// AC-05.6, BR-18
test("AC-05.6 bỏ qua bệnh nhân đã có lịch trùng giờ với slot", async () => {
  await addToWaitlist(5, { priority: 1 });
  await addToWaitlist(4, { priority: 3 });
  // Bệnh nhân 5 có lịch ở bác sĩ khác cùng giờ.
  await bookedSlot({ patientId: 5, doctorId: 2, start: "10:00", end: "10:30" });
  const { appointmentId } = await bookedSlot({ patientId: 3 });
  await cancel(appointmentId);
  await worker.tick();

  assert.equal(await pendingOfferFor(5), null);
  assert.ok(await pendingOfferFor(4));
});

// AC-11.1, AC-11.10, BR-24
test("AC-11.1 bệnh nhân chấp nhận: tạo lịch booked, mục chờ đã xếp lịch, lần trống filled", async () => {
  const entry = await addToWaitlist(4, { preferredType: "online" });
  const { slotId, appointmentId } = await bookedSlot();
  await cancel(appointmentId);
  await worker.tick();
  const offer = await pendingOfferFor(4);

  const res = await request(`/api/my-offers/${offer.id}/accept`, { method: "POST", user: 5, body: {} });
  assert.equal(res.status, 200, JSON.stringify(res.body));
  assert.equal(res.body.data.offer.status, "accepted");
  assert.equal(res.body.data.appointment.status, "booked");
  assert.equal(res.body.data.appointment.slotId, slotId);
  assert.equal(res.body.data.appointment.type, "online"); // AC-11.2: mặc định theo mục chờ

  const mine = await request("/api/my-appointments", { user: 5 });
  assert.ok(mine.body.data.some((item) => item.slotId === slotId));
  assert.deepEqual((await sql("select status from waitlist_entries where id = $1", [entry.id]))[0], { status: "scheduled" });
  assert.deepEqual((await sql("select outcome from slot_vacancies where slot_id = $1", [slotId]))[0], { outcome: "filled" });

  // AC-11.10: staff xác nhận lịch như lịch thường.
  const confirm = await request(`/api/appointments/${res.body.data.appointment.id}/confirm`, { method: "POST", user: STAFF, body: {} });
  assert.equal(confirm.status, 200);
});

// AC-11.3, AC-11.9, BR-31, BR-37
test("AC-11.3 / AC-11.9 sai chủ sở hữu 403, không tồn tại 404, hình thức sai 400", async () => {
  await addToWaitlist(4);
  const { appointmentId } = await bookedSlot();
  await cancel(appointmentId);
  await worker.tick();
  const offer = await pendingOfferFor(4);

  const other = await request(`/api/my-offers/${offer.id}/accept`, { method: "POST", user: 1, body: {} });
  assert.equal(other.status, 403);
  assert.equal(other.body.error, "Không đủ quyền");
  const missing = await request("/api/my-offers/99999/accept", { method: "POST", user: 5, body: {} });
  assert.equal(missing.status, 404);
  assert.equal(missing.body.error, "Không tìm thấy đề xuất");
  const badType = await request(`/api/my-offers/${offer.id}/accept`, { method: "POST", user: 5, body: { type: "video" } });
  assert.equal(badType.status, 400);
  assert.equal(badType.body.error, "Hình thức khám không hợp lệ");
  assert.equal((await pendingOfferFor(4)).id, offer.id, "đề xuất vẫn chờ phản hồi");

  // BR-30: DTO bệnh nhân không có mức ưu tiên, ghi chú, người tạo.
  for (const field of ["priority", "note", "createdBy", "affected", "patientId"]) {
    assert.equal(field in offer, false, field);
  }
});

// AC-06.1, AC-05.4, BR-25, BR-17
test("AC-06.1 từ chối: mời ngay người kế tiếp, người từ chối giữ vị trí và không được mời lại slot đó", async () => {
  const first = await addToWaitlist(5, { priority: 1 });
  await addToWaitlist(4, { priority: 3 });
  const { slotId, appointmentId } = await bookedSlot();
  await cancel(appointmentId);
  await worker.tick();
  const offer = await pendingOfferFor(5);

  const res = await request(`/api/my-offers/${offer.id}/decline`, { method: "POST", user: 6, body: {} });
  assert.equal(res.status, 200);
  assert.equal(res.body.data.status, "declined");

  const next = await pendingOfferFor(4);
  assert.ok(next, "người kế tiếp được mời ngay sau khi từ chối");
  assert.deepEqual((await sql("select status, priority from waitlist_entries where id = $1", [first.id]))[0], {
    status: "waiting",
    priority: 1,
  });

  // Người kế tiếp từ chối: lần trống không mời lại bệnh nhân 5 cho slot này (loại vĩnh viễn theo slot).
  await request(`/api/my-offers/${next.id}/decline`, { method: "POST", user: 5, body: {} });
  await worker.tick();
  assert.equal(await pendingOfferFor(5), null);
  assert.deepEqual((await sql("select status from slots where id = $1", [slotId]))[0], { status: "available" });
});

// AC-11.5, AC-06.4, BR-23
test("AC-11.5 / AC-06.4 quá hạn: chấp nhận bị từ chối, tick đánh dấu hết hạn và mời người kế tiếp", async () => {
  await addToWaitlist(5, { priority: 1 });
  await addToWaitlist(4, { priority: 3 });
  const { appointmentId } = await bookedSlot();
  await cancel(appointmentId);
  await worker.tick();
  const offer = await pendingOfferFor(5);
  await sql("update slot_offers set expires_at = now() - interval '1 second' where id = $1", [offer.id]);

  const late = await request(`/api/my-offers/${offer.id}/accept`, { method: "POST", user: 6, body: {} });
  assert.equal(late.status, 409);
  assert.equal(late.body.error, "Đề xuất đã hết hạn");
  assert.equal((await sql("select count(*)::int as n from appointments where patient_id = 5"))[0].n, 0);

  await worker.tick();
  const mine = await request("/api/my-offers", { user: 6 });
  assert.equal(mine.body.data[0].status, "expired");
  assert.ok(await pendingOfferFor(4), "người kế tiếp được mời sau khi hết hạn");
});

// AC-06.5, BR-25
test("AC-06.5 không phản hồi 3 lần liên tiếp thì mục chờ bị hủy (no_response)", async () => {
  const entry = await addToWaitlist(4);
  for (let i = 0; i < 3; i += 1) {
    const { appointmentId } = await bookedSlot({ start: `1${i}:00`, end: `1${i}:30` });
    await cancel(appointmentId);
    await worker.tick();
    const offer = await pendingOfferFor(4);
    assert.ok(offer, `lượt ${i + 1} phải có đề xuất`);
    await sql("update slot_offers set expires_at = now() - interval '1 second' where id = $1", [offer.id]);
    await worker.tick();
  }
  assert.deepEqual((await sql("select status, cancel_reason from waitlist_entries where id = $1", [entry.id]))[0], {
    status: "cancelled",
    cancel_reason: "no_response",
  });
});

// AC-11.7, BR-37
test("AC-11.7 chấp nhận thất bại vì trùng giờ: đề xuất declined (conflict), mời người kế tiếp", async () => {
  await addToWaitlist(5, { priority: 1 });
  await addToWaitlist(4, { priority: 3 });
  const { appointmentId } = await bookedSlot();
  await cancel(appointmentId);
  await worker.tick();
  const offer = await pendingOfferFor(5);

  // Sau khi nhận đề xuất, bệnh nhân 5 tự đặt một lịch trùng giờ ở bác sĩ khác (HT-API-12).
  const [other] = await sql(
    "insert into slots (doctor_id, date, start_time, end_time, status) values (2, current_date + 2, '10:15', '10:45', 'available') returning id",
  );
  const own = await request("/api/appointments", { method: "POST", user: 6, body: { slotId: other.id } });
  assert.equal(own.status, 201);

  const res = await request(`/api/my-offers/${offer.id}/accept`, { method: "POST", user: 6, body: {} });
  assert.equal(res.status, 409);
  assert.equal(res.body.error, "Khung giờ không còn khả dụng");
  const mine = await request("/api/my-offers", { user: 6 });
  assert.equal(mine.body.data[0].status, "declined");
  assert.equal(mine.body.data[0].reason, "conflict");
  assert.ok(await pendingOfferFor(4));
});

// AC-11.11, BR-34
test("AC-11.11 staff mở lại slot đang giữ: đề xuất bị thu hồi, chấp nhận nhận 409", async () => {
  await addToWaitlist(4);
  const { slotId, appointmentId } = await bookedSlot();
  await cancel(appointmentId);
  await worker.tick();
  const offer = await pendingOfferFor(4);

  const reopen = await request(`/api/slots/${slotId}`, { method: "PUT", user: STAFF, body: { status: "available" } });
  assert.equal(reopen.status, 200);
  assert.equal(reopen.body.data.status, "available"); // hợp đồng HT-API-11 không đổi

  const res = await request(`/api/my-offers/${offer.id}/accept`, { method: "POST", user: 5, body: {} });
  assert.equal(res.status, 409);
  assert.equal(res.body.error, "Đề xuất không còn chờ phản hồi");
  assert.deepEqual((await sql("select status, reason from slot_offers where id = $1", [offer.id]))[0], {
    status: "revoked",
    reason: "slot_changed",
  });
});

// AC-11.8, BR-40, HT-BR-07
test("AC-11.8 hai yêu cầu chấp nhận đồng thời: đúng một lịch được tạo", async () => {
  await addToWaitlist(4);
  const { slotId, appointmentId } = await bookedSlot();
  await cancel(appointmentId);
  await worker.tick();
  const offer = await pendingOfferFor(4);

  const results = await Promise.all([
    request(`/api/my-offers/${offer.id}/accept`, { method: "POST", user: 5, body: {} }),
    request(`/api/my-offers/${offer.id}/accept`, { method: "POST", user: 5, body: {} }),
  ]);
  assert.deepEqual(results.map((r) => r.status).sort(), [200, 409]);
  const rows = await sql("select count(*)::int as n from appointments where slot_id = $1 and status <> 'cancelled'", [slotId]);
  assert.equal(rows[0].n, 1);
});

// BR-22, BR-24, HT-BR-08 (AC-11.12 gốc là "chấp nhận đồng thời thu hồi": thu hồi N-07 ngoài phạm vi)
test("BR-22 chấp nhận và đặt thường chen cùng lúc trên slot đang giữ: chỉ người được đề xuất có lịch", async () => {
  await addToWaitlist(4);
  const { slotId, appointmentId } = await bookedSlot();
  await cancel(appointmentId);
  await worker.tick();
  const offer = await pendingOfferFor(4);

  const [accept, book] = await Promise.all([
    request(`/api/my-offers/${offer.id}/accept`, { method: "POST", user: 5, body: {} }),
    request("/api/appointments", { method: "POST", user: 1, body: { slotId } }),
  ]);
  assert.equal(accept.status, 200);
  assert.equal(book.status, 409);
  const rows = await sql("select patient_id from appointments where slot_id = $1 and status <> 'cancelled'", [slotId]);
  assert.deepEqual(rows, [{ patient_id: 4 }]);
});

// AC-05.12, BR-40, D-6. Lưu ý (CR-04): tick() thứ hai bị cờ chống chạy chồng bỏ qua, nên phần
// kiểm đồng thời thật là hai processOpenVacancies() chạy song song bên dưới.
test("AC-05.12 xét lần trống đồng thời: mỗi slot và mỗi bệnh nhân tối đa một đề xuất chờ", async () => {
  await addToWaitlist(4);
  await addToWaitlist(5);
  const a = await bookedSlot({ start: "10:00", end: "10:30" });
  const b = await bookedSlot({ start: "11:00", end: "11:30" });
  await cancel(a.appointmentId);
  await cancel(b.appointmentId);

  await Promise.all([worker.tick(), worker.tick()]);
  const { processOpenVacancies } = require("../src/services/offerService");
  await Promise.all([processOpenVacancies(), processOpenVacancies()]);

  const perSlot = await sql("select slot_id, count(*)::int as n from slot_offers where status = 'pending' group by slot_id");
  const perPatient = await sql("select patient_id, count(*)::int as n from slot_offers where status = 'pending' group by patient_id");
  assert.ok(perSlot.every((row) => row.n === 1));
  assert.ok(perPatient.every((row) => row.n === 1));
  assert.equal(perSlot.length, 2);
});

// US-01, BR-14, BR-15, BR-36, BR-40
test("N-01 kiểm dữ liệu khi staff thêm mục chờ", async () => {
  const base = {
    patientId: 4,
    specializationId: 1,
    fromDate: await vnDate(0),
    toDate: await vnDate(10),
    priorityReason: "Theo chỉ định bác sĩ",
  };
  const post = (body, user = STAFF) => request("/api/staff/waitlist", { method: "POST", user, body });

  assert.equal((await post({ ...base, specializationId: undefined })).body.error, "Thiếu specializationId");
  assert.equal((await post({ ...base, toDate: await vnDate(31) })).body.error, "Đến ngày tối đa 30 ngày sau ngày tạo");
  assert.equal((await post({ ...base, toDate: await vnDate(-1) })).body.error, "Khoảng ngày không hợp lệ");
  assert.equal((await post({ ...base, doctorId: 2 })).body.error, "Bác sĩ không thuộc chuyên khoa đã chọn");
  assert.equal((await post({ ...base, priority: 5 })).body.error, "Mức ưu tiên không hợp lệ");
  assert.equal((await post({ ...base, priorityReason: "" })).status, 400);
  assert.equal((await post(base, 1)).status, 403);

  const created = await post(base);
  assert.equal(created.status, 201);
  assert.equal(created.body.data.priority, 3);
  const history = await sql("select old_priority, new_priority, changed_by from waitlist_priority_history where waitlist_entry_id = $1", [created.body.data.id]);
  assert.deepEqual(history, [{ old_priority: null, new_priority: 3, changed_by: STAFF }]);

  const duplicate = await post(base);
  assert.equal(duplicate.status, 409);
  assert.equal(duplicate.body.error, "Bệnh nhân đã có mục chờ đang hoạt động cho chuyên khoa này");

  const list = await request("/api/staff/waitlist", { user: STAFF });
  assert.equal(list.status, 200);
  assert.equal(list.body.data.length, 1);
  assert.equal((await request("/api/staff/waitlist?status=bogus", { user: STAFF })).status, 400);
});

// AC-09.3 (một phần), BR-17: tạo slot và mở lại slot chặn giờ cũng kích hoạt
test("BR-17 thêm slot mới và mở lại slot đang chặn giờ đều kích hoạt đề xuất", async () => {
  await addToWaitlist(4);
  await addToWaitlist(5);
  const created = await request("/api/slots", {
    method: "POST",
    user: STAFF,
    body: { doctorId: 1, date: await vnDate(3), startTime: "09:00", endTime: "09:30" },
  });
  assert.equal(created.status, 201);
  assert.equal(created.body.data.status, "available"); // BR-35: phản hồi không đổi

  const [blocked] = await sql(
    "insert into slots (doctor_id, date, start_time, end_time, status) values (4, current_date + 3, '14:00', '14:30', 'booked') returning id",
  );
  const reopen = await request(`/api/slots/${blocked.id}`, { method: "PUT", user: STAFF, body: { status: "available" } });
  assert.equal(reopen.status, 200);

  await worker.tick();
  const pending = await sql("select slot_id from slot_offers where status = 'pending' order by slot_id");
  assert.deepEqual(pending.map((row) => row.slot_id).sort((x, y) => x - y), [created.body.data.id, blocked.id].sort((x, y) => x - y));
});

// D-6, ADR-009: kiểm thử khói vòng xử lý thật (setInterval) với chu kỳ ngắn
test("worker.start() tự xét lần trống theo chu kỳ", async () => {
  await addToWaitlist(4);
  const { appointmentId } = await bookedSlot();
  await cancel(appointmentId);

  process.env.WAITLIST_TICK_SECONDS = "1";
  worker.start();
  try {
    let offer = null;
    for (let i = 0; i < 30 && !offer; i += 1) {
      await new Promise((resolve) => setTimeout(resolve, 100));
      offer = await pendingOfferFor(4);
    }
    assert.ok(offer, "vòng xử lý phải tạo đề xuất");
  } finally {
    worker.stop();
    delete process.env.WAITLIST_TICK_SECONDS;
  }
});

// AC-05.7, BR-20: bệnh nhân đang giữ đề xuất khác thì bị bỏ qua
test("AC-05.7 bệnh nhân đang có đề xuất chờ ở slot khác được bỏ qua", async () => {
  await addToWaitlist(5, { priority: 1 });
  await addToWaitlist(4, { priority: 3 });
  const first = await bookedSlot({ start: "10:00", end: "10:30" });
  await cancel(first.appointmentId);
  await worker.tick();
  assert.ok(await pendingOfferFor(5));

  const second = await bookedSlot({ start: "15:00", end: "15:30" });
  await cancel(second.appointmentId);
  await worker.tick();
  const offer4 = await pendingOfferFor(4);
  assert.ok(offer4, "người kế tiếp nhận slot thứ hai");
  assert.equal((await sql("select slot_id from slot_offers where id = $1", [offer4.id]))[0].slot_id, second.slotId);
});

// AC-05.8, AC-05.11, BR-18, BR-25, BR-28
test("AC-05.8 / AC-05.11 mục chờ đã quá 'đến ngày' hoặc đã hủy không được xét", async () => {
  const expired = await addToWaitlist(5, { priority: 1 });
  const cancelled = await addToWaitlist(1, { priority: 1 });
  await sql("update waitlist_entries set to_date = (now() at time zone 'Asia/Ho_Chi_Minh')::date - 1, from_date = (now() at time zone 'Asia/Ho_Chi_Minh')::date - 5 where id = $1", [expired.id]);
  await sql("update waitlist_entries set status = 'cancelled', cancel_reason = 'no_response' where id = $1", [cancelled.id]);
  await addToWaitlist(4, { priority: 3 });

  const { appointmentId } = await bookedSlot();
  await cancel(appointmentId);
  await worker.tick();
  assert.equal(await pendingOfferFor(5), null);
  assert.equal(await pendingOfferFor(1), null);
  assert.ok(await pendingOfferFor(4));

  const list = await request("/api/staff/waitlist?status=waiting", { user: STAFF });
  assert.equal(list.body.data.find((entry) => entry.id === expired.id).status, "expired");
});

// AC-06.7, BR-21, BR-26
test("AC-06.7 hết 5 lượt mời: không mời tiếp, slot trở lại available", async () => {
  const patients = [5, 4, 1, 2, 3];
  for (const [index, patientId] of patients.entries()) {
    await addToWaitlist(patientId, { priority: 1 + (index > 2 ? 2 : index > 0 ? 1 : 0) });
  }
  await addToWaitlist(5, { specializationId: 2 }); // mục khác chuyên khoa, không liên quan
  // P0 là bệnh nhân 3 nhưng lịch bị hủy nên không còn trùng giờ.
  const { slotId, appointmentId } = await bookedSlot({ patientId: 3 });
  await cancel(appointmentId);
  await worker.tick();

  for (let i = 0; i < 5; i += 1) {
    const [pending] = await sql("select id, patient_id from slot_offers where status = 'pending'");
    assert.ok(pending, `lượt ${i + 1} phải có đề xuất`);
    const res = await request(`/api/my-offers/${pending.id}/decline`, {
      method: "POST",
      user: USER_OF_PATIENT[pending.patient_id],
      body: {},
    });
    assert.equal(res.status, 200);
  }
  await worker.tick();
  assert.equal((await sql("select count(*)::int as n from slot_offers where status = 'pending'"))[0].n, 0);
  assert.deepEqual((await sql("select outcome from slot_vacancies where slot_id = $1", [slotId]))[0], {
    outcome: "unfilled_max_offers",
  });
  assert.deepEqual((await sql("select status from slots where id = $1", [slotId]))[0], { status: "available" });
});

// AC-06.8, AC-06.9, BR-23, BR-37
test("AC-06.8 / AC-06.9 từ chối đề xuất đã chấp nhận hoặc đã quá hạn nhận 409", async () => {
  await addToWaitlist(4);
  await addToWaitlist(5);
  const first = await bookedSlot({ start: "10:00", end: "10:30" });
  const second = await bookedSlot({ start: "15:00", end: "15:30" });
  await cancel(first.appointmentId);
  await cancel(second.appointmentId);
  await worker.tick();
  const offer4 = await pendingOfferFor(4);
  const offer5 = await pendingOfferFor(5);

  await request(`/api/my-offers/${offer4.id}/accept`, { method: "POST", user: 5, body: {} });
  const afterAccept = await request(`/api/my-offers/${offer4.id}/decline`, { method: "POST", user: 5, body: {} });
  assert.equal(afterAccept.status, 409);
  assert.equal(afterAccept.body.error, "Đề xuất không còn chờ phản hồi");

  await sql("update slot_offers set expires_at = now() - interval '1 second' where id = $1", [offer5.id]);
  const late = await request(`/api/my-offers/${offer5.id}/decline`, { method: "POST", user: 6, body: {} });
  assert.equal(late.status, 409);
  assert.equal(late.body.error, "Đề xuất đã hết hạn");
});

// AC-06.10, BR-40: hết hạn được xử lý đồng thời bởi hai vòng
test("AC-06.10 hai lần xử lý hết hạn đồng thời: một đề xuất hết hạn, đúng một đề xuất mới", async () => {
  await addToWaitlist(5, { priority: 1 });
  await addToWaitlist(4, { priority: 3 });
  const { appointmentId } = await bookedSlot();
  await cancel(appointmentId);
  await worker.tick();
  const offer = await pendingOfferFor(5);
  await sql("update slot_offers set expires_at = now() - interval '1 second' where id = $1", [offer.id]);

  const { expireDueOffers, processOpenVacancies } = require("../src/services/offerService");
  const counts = await Promise.all([expireDueOffers(), expireDueOffers()]);
  assert.equal(counts[0] + counts[1], 1);
  await Promise.all([processOpenVacancies(), processOpenVacancies()]);
  assert.equal((await sql("select count(*)::int as n from slot_offers where status = 'pending'"))[0].n, 1);
  assert.ok(await pendingOfferFor(4));
});

// AC-11.11 (b), BR-34, Q51 (CR-01, CR-04)
test("AC-11.11 (b) staff đổi giờ slot đang giữ: đề xuất thu hồi, slot về available, không mời tiếp", async () => {
  await addToWaitlist(4);
  await addToWaitlist(5);
  const { slotId, appointmentId } = await bookedSlot();
  await cancel(appointmentId);
  await worker.tick();
  const [first] = await sql("select id from slot_offers where status = 'pending'");

  const res = await request(`/api/slots/${slotId}`, {
    method: "PUT",
    user: STAFF,
    body: { startTime: "11:00", endTime: "11:30" },
  });
  assert.equal(res.status, 200);
  assert.equal(res.body.data.startTime, "11:00");
  assert.equal(res.body.data.status, "available");
  assert.deepEqual((await sql("select status, reason from slot_offers where id = $1", [first.id]))[0], {
    status: "revoked",
    reason: "slot_changed",
  });

  await worker.tick();
  assert.equal((await sql("select count(*)::int as n from slot_offers where status = 'pending'"))[0].n, 0);
  const book = await request("/api/appointments", { method: "POST", user: 1, body: { slotId } });
  assert.equal(book.status, 201, "slot đặt được theo luồng thường");
});

// BR-34 (CR-02): "Chặn giờ" slot đang giữ
test("BR-34 staff chặn giờ slot đang giữ: đề xuất thu hồi, slot giữ booked kể cả sau khi lần trống kết thúc", async () => {
  await addToWaitlist(4);
  const { slotId, appointmentId } = await bookedSlot();
  await cancel(appointmentId);
  await worker.tick();
  const offer = await pendingOfferFor(4);

  const res = await request(`/api/slots/${slotId}`, { method: "PUT", user: STAFF, body: { status: "booked" } });
  assert.equal(res.status, 200);
  assert.equal(res.body.data.status, "booked");
  assert.deepEqual((await sql("select status, reason from slot_offers where id = $1", [offer.id]))[0], {
    status: "revoked",
    reason: "slot_changed",
  });

  await worker.tick();
  assert.deepEqual((await sql("select status from slots where id = $1", [slotId]))[0], { status: "booked" });
  assert.equal((await sql("select count(*)::int as n from slot_vacancies where slot_id = $1 and status = 'open'", [slotId]))[0].n, 0);
  const decline = await request(`/api/my-offers/${offer.id}/decline`, { method: "POST", user: 5, body: {} });
  assert.equal(decline.status, 409);
});

// BR-31: bệnh nhân không từ chối được đề xuất của người khác (CR-04)
test("BR-31 từ chối đề xuất của người khác nhận 403", async () => {
  await addToWaitlist(4);
  const { appointmentId } = await bookedSlot();
  await cancel(appointmentId);
  await worker.tick();
  const offer = await pendingOfferFor(4);
  const res = await request(`/api/my-offers/${offer.id}/decline`, { method: "POST", user: 1, body: {} });
  assert.equal(res.status, 403);
  assert.equal((await pendingOfferFor(4)).id, offer.id);
});
