const { getClient } = require("../db/pool");
const offerRepository = require("../repositories/offerRepository");
const waitlistRepository = require("../repositories/waitlistRepository");
const vacancyRepository = require("../repositories/vacancyRepository");
const slotRepository = require("../repositories/slotRepository");
const appointmentRepository = require("../repositories/appointmentRepository");
const config = require("../config/waitlist");
const { toInt } = require("../utils/validate");
const { httpError } = require("../errors");
const { parseStatuses, isValidIsoDate } = require("../utils/statusFilter");

const TYPES = ["in_person", "online"];
const OFFER_STATUSES = ["pending", "accepted", "declined", "expired", "revoked"];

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

/** BR-37: kiểm 404 rồi 403 trước giao dịch; trả bản ghi tối thiểu của đề xuất. */
async function loadOwnedOffer(offerId, patientId) {
  const id = toInt(offerId);
  const offer = id === null ? null : await offerRepository.findBasic(id);
  if (!offer) throw httpError(404, "Không tìm thấy đề xuất");
  if (offer.patient_id !== patientId) throw httpError(403, "Không đủ quyền");
  return offer;
}

/** Kiểm trạng thái đề xuất đã khóa trong giao dịch (BR-23, BR-37). */
function assertRespondable(locked) {
  if (!locked || locked.status !== "pending") {
    throw httpError(409, "Đề xuất không còn chờ phản hồi");
  }
  if (locked.is_expired) throw httpError(409, "Đề xuất đã hết hạn");
}

/** Mời người kế tiếp ngay sau khi giao dịch phản hồi đã commit (BR-17; A-2 trong dev-context). */
async function inviteNext(vacancyId) {
  try {
    await processVacancy(vacancyId);
  } catch (error) {
    // Không làm hỏng phản hồi của bệnh nhân; worker.tick() sẽ xét lại lần trống (BR-39).
    console.error(`[waitlist] Không mời được người kế tiếp cho lần trống ${vacancyId}:`, error.message);
  }
}

/**
 * N-10: bệnh nhân chấp nhận đề xuất (US-11; BR-24, BR-34, BR-37).
 * Thứ tự kiểm: 404, 403, 400 hình thức, rồi 409 trong giao dịch.
 */
async function acceptOffer({ offerId, patientId, type }) {
  const offer = await loadOwnedOffer(offerId, patientId);
  const chosenType = type === undefined || type === null || type === "" ? offer.preferred_type : type;
  if (!TYPES.includes(chosenType)) throw httpError(400, "Hình thức khám không hợp lệ");

  const outcome = await withTransaction(async (client) => {
    // Thứ tự khóa: slot -> đề xuất -> mục chờ -> lần trống (D-9).
    const slot = await slotRepository.findForUpdateDetailed(client, offer.slot_id);
    const locked = await offerRepository.lockById(client, offer.id);
    assertRespondable(locked);

    // BR-34: slot vẫn "giữ cho đúng đề xuất": booked, không lịch hoạt động, ngày giờ khớp ảnh chụp.
    const heldForThisOffer =
      slot &&
      slot.status === "booked" &&
      slot.date === locked.slot_date &&
      slot.start_time === locked.slot_start_time &&
      slot.end_time === locked.slot_end_time &&
      (await appointmentRepository.countActiveBySlot(slot.id, client)) === 0;
    if (!heldForThisOffer) throw httpError(409, "Khung giờ không còn khả dụng");

    // BR-24, BR-37: trùng giờ với lịch khác thì đề xuất "declined" (conflict) và mời người kế tiếp.
    const overlap = await appointmentRepository.hasOverlappingActive(client, {
      patientId,
      slotId: slot.id,
    });
    if (overlap) {
      await offerRepository.markDeclined(client, locked.id, "conflict");
      await waitlistRepository.backToWaitingResetStreak(client, locked.waitlist_entry_id);
      return { conflict: true, vacancyId: locked.vacancy_id };
    }

    const appointment = await appointmentRepository.create(client, {
      patientId,
      slotId: slot.id,
      type: chosenType,
    });
    await offerRepository.markAccepted(client, locked.id, appointment.id);
    await waitlistRepository.markScheduled(client, locked.waitlist_entry_id);
    await vacancyRepository.close(client, locked.vacancy_id, "filled");
    return { appointmentId: appointment.id };
  });

  if (outcome.conflict) {
    await inviteNext(outcome.vacancyId);
    throw httpError(409, "Khung giờ không còn khả dụng");
  }
  return {
    offer: await offerRepository.findPatientView(offer.id),
    appointment: await appointmentRepository.findDetailedById(outcome.appointmentId),
  };
}

/** N-11: bệnh nhân từ chối (US-12; BR-25): giữ vị trí, không mời lại slot đó, mời người kế tiếp. */
async function declineOffer({ offerId, patientId }) {
  const offer = await loadOwnedOffer(offerId, patientId);

  const vacancyId = await withTransaction(async (client) => {
    await slotRepository.findForUpdateDetailed(client, offer.slot_id);
    const locked = await offerRepository.lockById(client, offer.id);
    assertRespondable(locked);
    await offerRepository.markDeclined(client, locked.id, "patient");
    await waitlistRepository.backToWaitingResetStreak(client, locked.waitlist_entry_id);
    return locked.vacancy_id;
  });

  await inviteNext(vacancyId);
  return offerRepository.findPatientView(offer.id);
}

/**
 * T1 của worker.tick(): đánh dấu hết hạn các đề xuất quá hạn (BR-23), tăng chuỗi không phản hồi,
 * đủ ngưỡng thì hủy mục chờ (BR-25). Lần trống vẫn mở nên T3 mời người kế tiếp (BR-17).
 */
async function expireDueOffers() {
  const settings = config.load();
  const due = await offerRepository.listDue(settings.expireBatch);
  let expired = 0;
  for (const item of due) {
    try {
      const done = await withTransaction(async (client) => {
        await slotRepository.findForUpdateDetailed(client, item.slot_id);
        const locked = await offerRepository.lockById(client, item.id);
        if (!locked || locked.status !== "pending" || !locked.is_expired) return false;
        await offerRepository.markExpired(client, locked.id);
        await waitlistRepository.recordNoResponse(
          client,
          locked.waitlist_entry_id,
          settings.noResponseLimit,
        );
        return true;
      });
      if (done) expired += 1;
    } catch (error) {
      console.error(`[waitlist] Không xử lý được đề xuất hết hạn ${item.id}:`, error.message);
    }
  }
  return expired;
}

/** N-09 (US-10, US-19; BR-30, BR-31). */
async function listMyOffers({ patientId, status }) {
  return offerRepository.listForPatient(patientId, parseStatuses(status, OFFER_STATUSES, null));
}

/** N-06 (US-07, US-18; BR-31). */
async function listOffersForStaff({ status, date }) {
  if (date && !isValidIsoDate(date)) throw httpError(400, "Ngày không hợp lệ");
  return offerRepository.listForStaff({
    statuses: parseStatuses(status, OFFER_STATUSES, null),
    date: date || null,
  });
}


module.exports = {
  processVacancy,
  processOpenVacancies,
  acceptOffer,
  declineOffer,
  expireDueOffers,
  listMyOffers,
  listOffersForStaff,
};
