const { getClient } = require("../db/pool");
const offerRepository = require("../repositories/offerRepository");
const waitlistRepository = require("../repositories/waitlistRepository");
const vacancyRepository = require("../repositories/vacancyRepository");
const slotRepository = require("../repositories/slotRepository");
const appointmentRepository = require("../repositories/appointmentRepository");
const config = require("../config/waitlist");

// Offer Engine: chủ sở hữu BR-17..BR-27, BR-34 (phía đề xuất), BR-37 (AD D-2).
// Service này chỉ gọi xuống repository, không gọi service khác (nguyên tắc III).

async function withTransaction(work) {
  const client = await getClient();
  try {
    await client.query("begin");
    // D-6: giới hạn thời gian mỗi câu lệnh trong giao dịch của chức năng mới.
    await client.query("select set_config('statement_timeout', $1, true)", [
      String(config.load().statementTimeoutMs),
    ]);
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

/** Slot đang được giữ chỗ cho lần trống này (booked, không lịch hoạt động, đã có lượt mời). */
async function isHeldForVacancy(client, slot, offerCount) {
  if (slot.status !== "booked" || offerCount === 0) return false;
  return (await appointmentRepository.countActiveBySlot(slot.id, client)) === 0;
}

/** Đóng lần trống; nếu slot đang giữ chỗ thì trả slot về available (BR-26). */
async function closeAndRelease(client, { vacancyId, slot, held, outcome }) {
  await vacancyRepository.close(client, vacancyId, outcome);
  if (held) await slotRepository.updateStatus(client, slot.id, "available");
  return { vacancyId, outcome };
}

/**
 * Xét một lần trống: chọn ứng viên, giữ chỗ, tạo đề xuất trong một giao dịch (AB 2.1 M4..M6).
 * Trả về { offerId } nếu tạo đề xuất, { outcome } nếu đóng lần trống, { skipped } nếu bỏ qua.
 */
async function processVacancy(vacancyId) {
  const settings = config.load();
  const slotId = await vacancyRepository.findSlotId(vacancyId);
  if (!slotId) return { skipped: "not_found" };

  return withTransaction(async (client) => {
    // Thứ tự khóa: slot -> đề xuất -> mục chờ -> lần trống (D-9).
    const slot = await slotRepository.findForUpdateDetailed(client, slotId, { skipLocked: true });
    if (!slot) return { skipped: "slot_locked" };

    const vacancy = await vacancyRepository.lockById(client, vacancyId);
    if (!vacancy || vacancy.status !== "open") return { skipped: "closed" };
    // D-4: chỉ xét khi không có đề xuất đang chờ cho lần trống này.
    if ((await offerRepository.countPendingByVacancy(client, vacancyId)) > 0) {
      return { skipped: "pending_offer" };
    }

    const offerCount = await offerRepository.countByVacancy(client, vacancyId);
    const held = await isHeldForVacancy(client, slot, offerCount);
    if (slot.status !== "available" && !held) {
      // Slot đã bị đặt thường hoặc bị chặn sau khi trống.
      return closeAndRelease(client, { vacancyId, slot, held: false, outcome: "slot_unavailable" });
    }

    // BR-42: slot đã qua giờ bắt đầu hoặc khoảng giờ không hợp lệ.
    if (!slot.valid_range || Number(slot.hours_until_start) <= 0) {
      return closeAndRelease(client, { vacancyId, slot, held, outcome: "invalid_slot" });
    }
    // BR-21: chỉ đề xuất khi còn ít nhất N giờ (giờ Việt Nam, BR-32).
    if (Number(slot.hours_until_start) < settings.minLeadHours) {
      return closeAndRelease(client, { vacancyId, slot, held, outcome: "unfilled_near_start" });
    }
    // BR-21: tối đa N lượt mời cho mỗi lần trống.
    if (offerCount >= settings.maxOffersPerVacancy) {
      return closeAndRelease(client, { vacancyId, slot, held, outcome: "unfilled_max_offers" });
    }

    // BR-18, BR-19: chọn ứng viên.
    const candidate = await waitlistRepository.findBestCandidate(client, slot.id);
    if (!candidate) {
      return closeAndRelease(client, { vacancyId, slot, held, outcome: "unfilled_no_candidate" });
    }

    // BR-22: giữ chỗ; BR-23: hạn phản hồi; BR-20 / BR-40: chỉ mục duy nhất chặn đề xuất thứ hai.
    const offer = await offerRepository.create(client, {
      vacancyId,
      slotId: slot.id,
      waitlistEntryId: candidate.id,
      patientId: candidate.patient_id,
      responseMinutes: settings.responseMinutes,
    });
    await waitlistRepository.markOffered(client, candidate.id);
    if (slot.status === "available") {
      await slotRepository.updateStatus(client, slot.id, "booked");
    }
    return { offerId: offer.id, patientId: candidate.patient_id };
  });
}

/** D-8: một lần trống lỗi lặp lại thì đóng với kết quả "processing_error". */
async function handleVacancyFailure(vacancyId, error) {
  console.error(`[waitlist] Lỗi khi xét lần trống ${vacancyId}:`, error.message);
  const attempts = await vacancyRepository.recordFailure(vacancyId, error.message);
  if (attempts === null || attempts < config.load().maxAttempts) return;

  const slotId = await vacancyRepository.findSlotId(vacancyId);
  await withTransaction(async (client) => {
    const slot = await slotRepository.findForUpdateDetailed(client, slotId);
    const vacancy = await vacancyRepository.lockById(client, vacancyId);
    if (!slot || !vacancy || vacancy.status !== "open") return;
    const offerCount = await offerRepository.countByVacancy(client, vacancyId);
    const held = await isHeldForVacancy(client, slot, offerCount);
    await closeAndRelease(client, { vacancyId, slot, held, outcome: "processing_error" });
  });
}

/** T3 của worker.tick(): xét các lần trống chưa được xét (BR-39, D-4), slot sớm hơn trước (BR-20). */
async function processOpenVacancies() {
  const settings = config.load();
  const vacancies = await vacancyRepository.listUnconsidered(settings.vacanciesPerTick);
  vacancies.sort((a, b) =>
    `${a.date} ${a.startTime}`.localeCompare(`${b.date} ${b.startTime}`) || a.id - b.id,
  );

  const results = [];
  for (const vacancy of vacancies) {
    try {
      results.push({ vacancyId: vacancy.id, ...(await processVacancy(vacancy.id)) });
    } catch (error) {
      if (error.code === "23505") {
        // Giao dịch khác vừa tạo đề xuất cho cùng bệnh nhân / slot: chu kỳ sau xét lại.
        results.push({ vacancyId: vacancy.id, skipped: "conflict" });
      } else {
        await handleVacancyFailure(vacancy.id, error).catch((failure) =>
          console.error("[waitlist] Không ghi được lỗi lần trống", failure.message),
        );
        results.push({ vacancyId: vacancy.id, error: error.message });
      }
    }
  }
  return results;
}

module.exports = {
  processVacancy,
  processOpenVacancies,
};
