const slotRepository = require("../repositories/slotRepository");
const appointmentRepository = require("../repositories/appointmentRepository");
const offerRepository = require("../repositories/offerRepository");
const waitlistRepository = require("../repositories/waitlistRepository");
const vacancyRepository = require("../repositories/vacancyRepository");
const { getClient } = require("../db/pool");
const { toInt, required } = require("../utils/validate");
const { httpError } = require("../errors");

function normalizeStatus(status) {
  if (!status) return undefined;
  if (!["available", "booked"].includes(status)) {
    throw httpError(400, "Trạng thái slot không hợp lệ");
  }
  return status;
}

async function listManageableSlots({ date }) {
  return slotRepository.listAllUpcoming({ date });
}

async function inTransaction(work) {
  const client = await getClient();
  try {
    await client.query("begin");
    const result = await work(client);
    await client.query("commit");
    return result;
  } catch (error) {
    await client.query("rollback");
    throw error;
  } finally {
    client.release();
  }
}

async function createSlot({ doctorId, date, startTime, endTime }) {
  const values = {
    doctorId: toInt(required(doctorId, "doctorId")),
    date: required(date, "date"),
    startTime: required(startTime, "startTime"),
    endTime: required(endTime, "endTime"),
    status: "available",
  };
  // CT-02: thêm slot và ghi "lần trống" (cause slot_created) trong cùng giao dịch (BR-17, D-10).
  // Phản hồi giữ nguyên: 201 với slot available (BR-35).
  const created = await inTransaction(async (client) => {
    const row = await slotRepository.insertSlot(client, values);
    await vacancyRepository.openVacancy(client, row.id, "slot_created");
    return row;
  });
  return slotRepository.findDetailedById(created.id);
}

/**
 * Slot đang có lần trống mở bị sửa: thu hồi đề xuất đang chờ (lý do slot_changed), mục chờ về hàng
 * chờ (không tính chuỗi), đóng lần trống (BR-34). Không gọi offerService (nguyên tắc III, D-2).
 */
async function releaseOpenVacancy(client, slotId) {
  const pending = await offerRepository.findPendingBySlotForUpdate(client, slotId);
  if (pending) {
    await offerRepository.markRevoked(client, pending.id, "slot_changed");
    await waitlistRepository.backToWaitingKeepStreak(client, pending.waitlist_entry_id);
  }
  const vacancy = await vacancyRepository.findOpenBySlotForUpdate(client, slotId);
  if (vacancy) await vacancyRepository.close(client, vacancy.id, "slot_changed");
  return Boolean(vacancy);
}

async function updateSlot({ id, startTime, endTime, status }) {
  const slotId = toInt(id);
  const normalizedStatus = normalizeStatus(status);

  // CT-05: toàn bộ sửa slot nằm trong giao dịch có khóa dòng (nguyên tắc V, HT-GAP-10).
  // Thứ tự lỗi giữ như cũ: 400 (trạng thái) -> 409 (mở lại slot có lịch) -> 404 (không thấy).
  const updatedId = await inTransaction(async (client) => {
    const slot = slotId === null ? null : await slotRepository.findForUpdateDetailed(client, slotId);

    // Mở lại slot đang có lịch hẹn sẽ khiến slots.status lệch với appointments,
    // và người đặt tiếp theo va vào unique index rồi nhận lỗi 500 khó hiểu.
    if (normalizedStatus === "available" && slot) {
      const active = await appointmentRepository.countActiveBySlot(slotId, client);
      if (active > 0) {
        throw httpError(409, "Không thể mở lại khung giờ đang có lịch hẹn");
      }
    }
    if (!slot) throw httpError(404, "Không tìm thấy khung giờ");

    const changesTime = Boolean(startTime) || Boolean(endTime);
    // BR-34: slot đang giữ cho đề xuất (hoặc đang chờ xét) bị mở lại, chặn giờ hoặc đổi giờ.
    // "Chặn giờ" (status = booked) trên slot đang giữ cũng phải thu hồi đề xuất, nếu không
    // thao tác của staff bị hoàn tác khi lần trống kết thúc (CR-02). Đặt available cho slot
    // vốn đã available thì không đụng lần trống đang chờ xét (D-10, G-8).
    const reopens = normalizedStatus === "available" && slot.status === "booked";
    const blocks = normalizedStatus === "booked";
    const released =
      changesTime || reopens || blocks ? await releaseOpenVacancy(client, slotId) : false;

    // CR-01, Q51: chỉ đổi giờ một slot đang giữ (booked, không lịch hoạt động) thì sau khi thu hồi
    // slot trở về available, không mở lần trống mới (AC-11.11 b, BR-34 "không mời tiếp").
    let status = normalizedStatus;
    if (released && !normalizedStatus && slot.status === "booked") {
      const active = await appointmentRepository.countActiveBySlot(slotId, client);
      if (active === 0) status = "available";
    }

    const row = await slotRepository.updateSlotTx(client, {
      id: slotId,
      startTime,
      endTime,
      status,
    });

    // D-10: chỉ ghi lần trống khi slot thật sự chuyển booked -> available (cause slot_reopened).
    if (reopens) {
      await vacancyRepository.openVacancy(client, slotId, "slot_reopened");
    }
    return row.id;
  });

  return slotRepository.findDetailedById(updatedId);
}

module.exports = { listManageableSlots, createSlot, updateSlot };
