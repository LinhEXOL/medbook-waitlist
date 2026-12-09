// Test đơn vị cho T5, không cần CSDL: thay pool, repository và đối tượng response bằng mock.
// Mục đích: kiểm những nhánh mà test qua HTTP không chạm tới được (lỗi 23505, thứ tự commit / rollback,
// đọc lịch trong giao dịch), và thứ tự kiểm tra đầu vào. Tên test bắt đầu bằng mã AC, BR hoặc mã review.
const test = require("node:test");
const assert = require("node:assert/strict");
const pool = require("../src/db/pool");
const offerRepository = require("../src/repositories/offerRepository");
const vacancyRepository = require("../src/repositories/vacancyRepository");
const waitlistRepository = require("../src/repositories/waitlistRepository");
const notificationRepository = require("../src/repositories/notificationRepository");
const slotRepository = require("../src/repositories/slotRepository");
const appointmentRepository = require("../src/repositories/appointmentRepository");
const offerService = require("../src/services/offerService");
const { featureErrorHandler } = require("../src/middleware/featureErrorHandler");
const { httpError } = require("../src/errors");

test.after(async () => {
  await pool.pool.end();
});

const OFFER = {
  id: 7,
  vacancy_id: 3,
  slot_id: 13,
  waitlist_entry_id: 5,
  patient_id: 1,
  status: "pending",
  slot_date: "2099-05-10",
  slot_start: "09:00:00",
  slot_end: "09:30:00",
  expired: false,
};
const SLOT = { id: 13, status: "available", date: "2099-05-10", start_time: "09:00:00", end_time: "09:30:00" };
const DETAIL = { id: 40, patientId: 1, slotId: 13, status: "booked", type: "online" };

/** Client giả: ghi lại mọi câu lệnh giao dịch theo thứ tự gọi. */
function fakeClient(t, events) {
  return {
    query: t.mock.fn(async (sql) => {
      events.push(sql);
      return { rows: [] };
    }),
    release: t.mock.fn(() => events.push("release")),
  };
}

/** Dựng toàn bộ phụ thuộc của acceptOffer ở trạng thái "mọi thứ hợp lệ"; test chỉ ghi đè phần cần. */
function arrange(t, overrides = {}) {
  const events = [];
  const client = fakeClient(t, events);
  const mocks = {
    getClient: t.mock.method(pool, "getClient", async () => client),
    findById: t.mock.method(offerRepository, "findById", async () => ({ id: 7, vacancyId: 3, patientId: 1, status: "pending" })),
    lockVacancy: t.mock.method(vacancyRepository, "findForUpdate", async () => ({ id: 3, status: "open" })),
    lockOffer: t.mock.method(offerRepository, "findForUpdate", async () => ({ ...OFFER, ...overrides.offer })),
    markExpired: t.mock.method(offerRepository, "markExpired", async () => ({ id: 7 })),
    lockSlot: t.mock.method(slotRepository, "findForUpdate", async () => ({ ...SLOT, ...overrides.slot })),
    overlap: t.mock.method(appointmentRepository, "hasOverlappingActive", async () => overrides.overlap || false),
    updateSlot: t.mock.method(slotRepository, "updateStatus", async () => {}),
    create: t.mock.method(appointmentRepository, "create", async () => {
      events.push("create");
      return { id: 40 };
    }),
    markAccepted: t.mock.method(offerRepository, "markAccepted", async () => ({ id: 7 })),
    markFulfilled: t.mock.method(waitlistRepository, "markFulfilled", async () =>
      overrides.entryMissing ? null : { id: 5 },
    ),
    closeVacancy: t.mock.method(vacancyRepository, "close", async () => ({ id: 3 })),
    notify: t.mock.method(notificationRepository, "create", async () => {}),
    detail: t.mock.method(appointmentRepository, "findDetailedById", async (id, db) => {
      events.push(db === client ? "detail-in-tx" : "detail-outside-tx");
      return DETAIL;
    }),
  };
  return { events, client, mocks };
}

/* ═════════════════════════  Đầu vào và thứ tự kiểm tra  ═════════════════════════ */

test("AC-05.10 mã đề xuất sai bị từ chối trước khi chạm CSDL", async (t) => {
  const { mocks } = arrange(t);
  for (const bad of ["abc", "0", "-5", "1.5", "12abc", "99999999999", "", " "]) {
    await assert.rejects(offerService.acceptOffer({ offerId: bad, patientId: 1 }), {
      statusCode: 400,
      message: "Mã đề xuất không hợp lệ",
    });
  }
  assert.equal(mocks.findById.mock.callCount(), 0);
  assert.equal(mocks.getClient.mock.callCount(), 0);
});

test("AC-05.10 đề xuất không tồn tại trả 404, không mở giao dịch", async (t) => {
  const { mocks } = arrange(t);
  mocks.findById.mock.mockImplementation(async () => null);
  await assert.rejects(offerService.acceptOffer({ offerId: "7", patientId: 1 }), { statusCode: 404 });
  assert.equal(mocks.getClient.mock.callCount(), 0);
});

test("AC-05.4 không phải chủ thì 403 trước khi xét hình thức khám và trước khi mở giao dịch", async (t) => {
  const { mocks } = arrange(t);
  await assert.rejects(offerService.acceptOffer({ offerId: "7", patientId: 2, type: "video" }), {
    statusCode: 403,
    message: "Không đủ quyền",
  });
  assert.equal(mocks.getClient.mock.callCount(), 0);
});

test("BR-27 hình thức khám: thiếu thì in_person; null, rỗng, giá trị lạ thì 400 sau khi đã xác nhận chủ", async (t) => {
  const { mocks } = arrange(t);
  for (const type of [null, "", "video", "IN_PERSON"]) {
    await assert.rejects(offerService.acceptOffer({ offerId: "7", patientId: 1, type }), {
      statusCode: 400,
      message: "Hình thức khám không hợp lệ",
    });
  }
  assert.equal(mocks.getClient.mock.callCount(), 0);
  await offerService.acceptOffer({ offerId: "7", patientId: 1 });
  assert.equal(mocks.create.mock.calls[0].arguments[1].type, "in_person");
});

/* ═════════════════════════  Giao dịch: commit, rollback, release  ═════════════════════════ */

test("AC-05.1 thành công: khóa đúng thứ tự vacancy → offer → slot, đọc lịch trong giao dịch rồi mới commit (CX-05)", async (t) => {
  const order = [];
  const { events, mocks } = arrange(t);
  mocks.lockVacancy.mock.mockImplementation(async () => order.push("vacancy"));
  mocks.lockOffer.mock.mockImplementation(async () => {
    order.push("offer");
    return OFFER;
  });
  mocks.lockSlot.mock.mockImplementation(async () => {
    order.push("slot");
    return SLOT;
  });

  const result = await offerService.acceptOffer({ offerId: "7", patientId: 1, type: "online" });

  assert.deepEqual(result, DETAIL);
  assert.deepEqual(order, ["vacancy", "offer", "slot"]);
  assert.deepEqual(events, ["begin", "create", "detail-in-tx", "commit", "release"]);
  assert.equal(mocks.create.mock.calls[0].arguments[1].type, "online");
  assert.equal(mocks.updateSlot.mock.calls[0].arguments[2], "booked");
  assert.equal(mocks.closeVacancy.mock.calls[0].arguments[1].status, "filled");
});

test("BR-20, BR-24 thông báo cho staff không chứa mức ưu tiên", async (t) => {
  const { mocks } = arrange(t);
  await offerService.acceptOffer({ offerId: "7", patientId: 1 });
  const note = mocks.notify.mock.calls[0].arguments[1];
  assert.equal(note.recipientRole, "staff");
  assert.equal(note.kind, "offer_accepted");
  assert.doesNotMatch(note.message, /urgent|high|normal|ưu tiên/i);
});

test("AC-05.6 quá hạn: đánh dấu expired rồi commit, không rollback sau commit (RV-02), vẫn trả connection", async (t) => {
  const { events, mocks } = arrange(t, { offer: { expired: true } });
  await assert.rejects(offerService.acceptOffer({ offerId: "7", patientId: 1 }), {
    statusCode: 409,
    message: "Đề xuất đã hết hạn",
  });
  assert.equal(mocks.markExpired.mock.callCount(), 1);
  assert.deepEqual(events, ["begin", "commit", "release"]);
  assert.equal(mocks.create.mock.callCount(), 0);
});

test("AC-05.7 slot không còn trống: rollback, không tạo lịch", async (t) => {
  const { events, mocks } = arrange(t, { slot: { status: "booked" } });
  await assert.rejects(offerService.acceptOffer({ offerId: "7", patientId: 1 }), {
    statusCode: 409,
    message: "Khung giờ không còn trống",
  });
  assert.deepEqual(events, ["begin", "rollback", "release"]);
  assert.equal(mocks.create.mock.callCount(), 0);
});

test("AC-05.11 giờ kết thúc đổi cũng bị coi là slot đã thay đổi (BR-23)", async (t) => {
  arrange(t, { slot: { end_time: "10:00:00" } });
  await assert.rejects(offerService.acceptOffer({ offerId: "7", patientId: 1 }), {
    statusCode: 409,
    message: "Khung giờ đã thay đổi",
  });
});

test("AC-05.8 trùng giờ với lịch khác: rollback, không đổi slot", async (t) => {
  const { events, mocks } = arrange(t, { overlap: true });
  await assert.rejects(offerService.acceptOffer({ offerId: "7", patientId: 1 }), {
    statusCode: 409,
    message: "Bạn đã có lịch trùng giờ",
  });
  assert.equal(mocks.updateSlot.mock.callCount(), 0);
  assert.deepEqual(events, ["begin", "rollback", "release"]);
});

test("BR-28 lượt chờ không còn waiting: rollback toàn bộ, kể cả lịch vừa tạo", async (t) => {
  const { events, mocks } = arrange(t, { entryMissing: true });
  await assert.rejects(offerService.acceptOffer({ offerId: "7", patientId: 1 }), {
    statusCode: 409,
    message: "Đề xuất không còn hiệu lực",
  });
  assert.deepEqual(events, ["begin", "create", "rollback", "release"]);
  assert.equal(mocks.notify.mock.callCount(), 0);
});

test("RV-07 vi phạm chỉ mục duy nhất (23505) đổi thành 409 tiếng Việt và rollback", async (t) => {
  const { events, mocks } = arrange(t);
  mocks.create.mock.mockImplementation(async () => {
    throw Object.assign(new Error('duplicate key value violates unique constraint "one_active_appointment_per_slot"'), {
      code: "23505",
    });
  });
  await assert.rejects(offerService.acceptOffer({ offerId: "7", patientId: 1 }), (error) => {
    assert.equal(error.statusCode, 409);
    assert.equal(error.message, "Khung giờ không còn trống");
    assert.doesNotMatch(error.message, /duplicate|constraint/);
    return true;
  });
  assert.deepEqual(events, ["begin", "rollback", "release"]);
});

test("CX-05 lỗi khi đọc lịch sau khi ghi: rollback, không có lịch nào được commit", async (t) => {
  const { events, mocks } = arrange(t);
  mocks.detail.mock.mockImplementation(async () => {
    throw Object.assign(new Error("connection terminated"), { code: "57P01" });
  });
  await assert.rejects(offerService.acceptOffer({ offerId: "7", patientId: 1 }), { code: "57P01" });
  assert.deepEqual(events, ["begin", "create", "rollback", "release"]);
});

/* ═════════════════════════  Xử lý lỗi của API mới (AC-05.10)  ═════════════════════════ */

function mockResponse() {
  return {
    statusCode: null,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
}

const req = { method: "POST", originalUrl: "/api/offers/7/accept" };

test("AC-05.10 lỗi nghiệp vụ giữ nguyên mã và thông báo tiếng Việt", (t) => {
  const log = t.mock.method(console, "error", () => {});
  const res = mockResponse();
  featureErrorHandler(httpError(409, "Đề xuất đã hết hạn"), req, res, () => {});
  assert.equal(res.statusCode, 409);
  assert.deepEqual(res.body, { error: "Đề xuất đã hết hạn" });
  assert.equal(log.mock.callCount(), 0);
});

test("AC-05.10 body JSON hỏng trả 400 chung, không lộ thông báo của trình phân tích", (t) => {
  const res = mockResponse();
  const parseError = Object.assign(new SyntaxError("Unexpected token n in JSON at position 1"), {
    status: 400,
    statusCode: 400,
    expose: true, // body-parser đánh dấu lỗi 4xx là expose, nên handler không được dựa vào cờ này
    type: "entity.parse.failed",
  });
  t.mock.method(console, "error", () => {});
  featureErrorHandler(parseError, req, res, () => {});
  assert.equal(res.statusCode, 400);
  assert.deepEqual(res.body, { error: "Dữ liệu gửi lên không hợp lệ" });
});

test("AC-05.9 vi phạm chỉ mục duy nhất lọt tới handler vẫn thành 409, không lộ tên ràng buộc", () => {
  const res = mockResponse();
  featureErrorHandler(Object.assign(new Error('duplicate key "one_pending_offer_per_slot"'), { code: "23505" }), req, res, () => {});
  assert.equal(res.statusCode, 409);
  assert.doesNotMatch(JSON.stringify(res.body), /duplicate|one_pending/);
});

test("AC-05.10 lỗi hệ thống trả 500 chung, chi tiết chỉ ghi log", (t) => {
  const log = t.mock.method(console, "error", () => {});
  const res = mockResponse();
  featureErrorHandler(Object.assign(new Error('relation "slot_offers" does not exist'), { code: "42P01" }), req, res, () => {});
  assert.equal(res.statusCode, 500);
  assert.deepEqual(res.body, { error: "Lỗi hệ thống, vui lòng thử lại" });
  assert.equal(log.mock.callCount(), 1);
  assert.match(log.mock.calls[0].arguments[0], /42P01/);
});

test("httpError đánh dấu lỗi nghiệp vụ để handler biết thông báo nào được trả cho client", () => {
  const error = httpError(404, "Không tìm thấy đề xuất");
  assert.equal(error.statusCode, 404);
  assert.equal(error.isAppError, true);
});
