const { getClient } = require("../db/pool");
const waitlistRepository = require("../repositories/waitlistRepository");
const userRepository = require("../repositories/userRepository");
const { toInt } = require("../utils/validate");
const { parseStatuses } = require("../utils/statusFilter");
const { httpError } = require("../errors");

// Vòng đời mục chờ (US-01, US-02; BR-14, BR-15, BR-16, BR-36, BR-38). Chỉ gọi repository.

const TYPES = ["in_person", "online"];
const ENTRY_STATUSES = ["waiting", "offered", "scheduled", "cancelled", "expired"];
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const MAX_WINDOW_DAYS = 30; // BR-15

function requireField(value, name) {
  if (value === undefined || value === null || value === "") {
    throw httpError(400, `Thiếu ${name}`);
  }
  return value;
}

function parseDate(value) {
  if (!DATE_PATTERN.test(String(value))) throw httpError(400, "Ngày không hợp lệ");
  const [y, m, d] = String(value).split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  if (date.getUTCFullYear() !== y || date.getUTCMonth() !== m - 1 || date.getUTCDate() !== d) {
    throw httpError(400, "Ngày không hợp lệ");
  }
  return date;
}

function addDays(isoDate, days) {
  const date = parseDate(isoDate);
  date.setUTCDate(date.getUTCDate() + days);
  return date;
}

/** N-01: staff thêm bệnh nhân vào danh sách chờ (US-01). */
async function createEntry(body, staffUserId) {
  const patientId = toInt(requireField(body.patientId, "patientId"));
  const specializationId = toInt(requireField(body.specializationId, "specializationId"));
  const fromDate = requireField(body.fromDate, "fromDate");
  const toDate = requireField(body.toDate, "toDate");
  const doctorId =
    body.doctorId === undefined || body.doctorId === null || body.doctorId === ""
      ? null
      : toInt(body.doctorId);

  // BR-15: khoảng ngày hợp lệ, "đến ngày" tối đa 30 ngày sau ngày tạo (giờ Việt Nam, BR-32).
  const from = parseDate(fromDate);
  const to = parseDate(toDate);
  if (to < from) throw httpError(400, "Khoảng ngày không hợp lệ");
  const today = await waitlistRepository.todayInVietnam();
  if (to > addDays(today, MAX_WINDOW_DAYS)) {
    throw httpError(400, "Đến ngày tối đa 30 ngày sau ngày tạo");
  }

  const note = body.note === undefined || body.note === null ? null : String(body.note).trim();
  if (note && note.length > 200) throw httpError(400, "Ghi chú tối đa 200 ký tự");

  // BR-16: 3 mức, mặc định 3 (Thường). BR-36: mỗi lần gán cần lý do (≤ 200 ký tự).
  const priority = body.priority === undefined || body.priority === null || body.priority === ""
    ? 3
    : Number(body.priority);
  if (![1, 2, 3].includes(priority)) throw httpError(400, "Mức ưu tiên không hợp lệ");
  const reason = String(body.priorityReason || "").trim();
  if (!reason || reason.length > 200) {
    throw httpError(400, "Lý do sửa mức ưu tiên là bắt buộc, tối đa 200 ký tự");
  }

  const preferredType = body.preferredType || "in_person";
  if (!TYPES.includes(preferredType)) throw httpError(400, "Hình thức khám không hợp lệ");

  // BR-14: bệnh nhân phải có hồ sơ và tài khoản patient.
  if (!(await userRepository.findPatientAccount(patientId))) {
    throw httpError(400, "Bệnh nhân phải có hồ sơ và tài khoản bệnh nhân");
  }
  if (!(await waitlistRepository.findSpecialization(specializationId))) {
    throw httpError(404, "Không tìm thấy chuyên khoa");
  }
  if (doctorId !== null) {
    const doctor = await waitlistRepository.findDoctor(doctorId);
    if (!doctor) throw httpError(404, "Không tìm thấy bác sĩ");
    if (doctor.specializationId !== specializationId) {
      throw httpError(400, "Bác sĩ không thuộc chuyên khoa đã chọn");
    }
  }

  const client = await getClient();
  let entryId;
  try {
    await client.query("begin");
    const row = await waitlistRepository.create(client, {
      patientId,
      specializationId,
      doctorId,
      fromDate,
      toDate,
      preferredType,
      priority,
      note,
      createdBy: staffUserId,
    });
    await waitlistRepository.insertPriorityHistory(client, {
      entryId: row.id,
      oldPriority: null,
      newPriority: priority,
      reason,
      changedBy: staffUserId,
    });
    await client.query("commit");
    entryId = row.id;
  } catch (error) {
    await client.query("rollback");
    // BR-15 / BR-40: 1 mục chờ hoạt động mỗi bệnh nhân mỗi chuyên khoa.
    if (error.code === "23505") {
      throw httpError(409, "Bệnh nhân đã có mục chờ đang hoạt động cho chuyên khoa này");
    }
    throw error;
  } finally {
    client.release();
  }

  return waitlistRepository.findStaffView(entryId);
}

/** N-02: danh sách chờ cho staff (US-02; BR-31, BR-38). Mặc định mục đang hoạt động. */
async function listForStaff({ status, specializationId }) {
  return waitlistRepository.listForStaff({
    statuses: parseStatuses(status, ENTRY_STATUSES, ["waiting", "offered"]),
    specializationId: specializationId ? toInt(specializationId) : null,
  });
}

module.exports = { createEntry, listForStaff };
