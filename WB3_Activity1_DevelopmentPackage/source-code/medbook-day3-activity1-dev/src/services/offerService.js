const pool = require("../db/pool");
const offerRepository = require("../repositories/offerRepository");
const vacancyRepository = require("../repositories/vacancyRepository");
const waitlistRepository = require("../repositories/waitlistRepository");
const notificationRepository = require("../repositories/notificationRepository");
const slotRepository = require("../repositories/slotRepository");
const appointmentRepository = require("../repositories/appointmentRepository");
const { toInt } = require("../utils/validate");
const { httpError } = require("../errors");

const APPOINTMENT_TYPES = ["in_person", "online"];
const MAX_INT = 2147483647; // giới hạn kiểu integer của PostgreSQL (RV-01)

function normalizeOfferId(value) {
  const id = toInt(value);
  if (!id || id <= 0 || id > MAX_INT || String(id) !== String(value).trim()) {
    throw httpError(400, "Mã đề xuất không hợp lệ");
  }
  return id;
}

// BR-27: chỉ thiếu trường mới dùng mặc định; null, "" hay giá trị lạ đều 400 (HT-GAP-09, CX-06).
function normalizeType(type) {
  if (type === undefined) return "in_person";
  if (!APPOINTMENT_TYPES.includes(type)) throw httpError(400, "Hình thức khám không hợp lệ");
  return type;
}

/**
 * API-05 · US-05 · Blueprint §2.1 bước 9-10.
 * Thứ tự kiểm tra: mã sai (400) → không tồn tại (404) → không phải chủ (403) → hình thức sai (400)
 * → trạng thái, hạn, slot, trùng giờ (409). Thứ tự khóa DC-7: vacancy → offer → slot.
 */
async function acceptOffer({ offerId, patientId, type }) {
  const id = normalizeOfferId(offerId);

  const preview = await offerRepository.findById(id);
  if (!preview) throw httpError(404, "Không tìm thấy đề xuất");
  // patient_id của đề xuất không bao giờ đổi, nên kiểm chủ sở hữu được ngay, trước khi mở giao dịch (AC-05.4).
  if (preview.patientId !== patientId) throw httpError(403, "Không đủ quyền");
  const appointmentType = normalizeType(type);

  const client = await pool.getClient();
  let committed = false;
  try {
    await client.query("begin");
    await vacancyRepository.findForUpdate(client, preview.vacancyId);
    const offer = await offerRepository.findForUpdate(client, id);

    if (offer.status === "expired") throw httpError(409, "Đề xuất đã hết hạn");
    if (offer.status !== "pending") throw httpError(409, "Đề xuất không còn hiệu lực");
    if (offer.expired) {
      // EF-4: quá hạn mà lượt quét chưa chạy thì đánh dấu luôn, rồi mới báo lỗi.
      await offerRepository.markExpired(client, id);
      await client.query("commit");
      committed = true;
      throw httpError(409, "Đề xuất đã hết hạn");
    }

    const slot = await slotRepository.findForUpdate(client, offer.slot_id);
    if (!slot || slot.status !== "available") throw httpError(409, "Khung giờ không còn trống");
    if (
      slot.date !== offer.slot_date ||
      slot.start_time !== offer.slot_start ||
      slot.end_time !== offer.slot_end
    ) {
      throw httpError(409, "Khung giờ đã thay đổi");
    }
    if (await appointmentRepository.hasOverlappingActive(client, { patientId, slotId: offer.slot_id })) {
      throw httpError(409, "Bạn đã có lịch trùng giờ");
    }

    await slotRepository.updateStatus(client, offer.slot_id, "booked");
    const appointment = await appointmentRepository.create(client, {
      patientId,
      slotId: offer.slot_id,
      type: appointmentType,
    });
    await offerRepository.markAccepted(client, { id, appointmentId: appointment.id });
    // CX-04: lượt chờ phải đúng của bệnh nhân này và còn waiting, nếu không thì hủy cả giao dịch.
    const entry = await waitlistRepository.markFulfilled(client, { id: offer.waitlist_entry_id, patientId });
    if (!entry) throw httpError(409, "Đề xuất không còn hiệu lực");
    await vacancyRepository.close(client, { id: offer.vacancy_id, status: "filled" });
    // BR-20 (EVT-03); không đưa mức ưu tiên vào nội dung (BR-24).
    await notificationRepository.create(client, {
      recipientRole: "staff",
      kind: "offer_accepted",
      offerId: id,
      vacancyId: offer.vacancy_id,
      message: `Đề xuất #${id} đã được bệnh nhân chấp nhận: khung giờ ${offer.slot_date} ${offer.slot_start.slice(0, 5)}, lịch hẹn #${appointment.id}`,
    });
    // CX-05: đọc chi tiết lịch ngay trong giao dịch, nên đã commit là chắc chắn có dữ liệu trả về.
    const detail = await appointmentRepository.findDetailedById(appointment.id, client);
    await client.query("commit");
    committed = true;
    return detail;
  } catch (error) {
    if (!committed) await client.query("rollback");
    // Lớp phòng thủ cuối DC-5: đừng để lỗi PostgreSQL lọt ra client (HT-GAP-06).
    if (error.code === "23505") throw httpError(409, "Khung giờ không còn trống");
    throw error;
  } finally {
    client.release();
  }
}

/** API-04 · US-04: đề xuất của chính bệnh nhân, không có mức ưu tiên hay thứ hạng (BR-24). */
async function listMyOffers({ patientId }) {
  return offerRepository.listForPatient(patientId);
}

module.exports = { acceptOffer, listMyOffers };
