import { state, labels, offerLabels, priorityLabels, waitlistLabels } from "../state.js";
import { api, el, escapeHtml, toast, today } from "../api.js";
import { empty, offerChip, renderRail } from "../ui.js";

// View của staff cho danh sách chờ (US-01, US-02) và đề xuất (US-07). WB-3 Activity 1, CT-01 / CT-05.

function addDays(iso, days) {
  const [y, m, d] = iso.split("-").map(Number);
  const date = new Date(y, m - 1, d + days);
  const pad = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function formatDateTime(value) {
  return value ? new Date(value).toLocaleString("vi-VN") : "";
}

export function renderWaitlistForm() {
  if (state.user.role !== "staff") return;

  // Reuse HT-API-02 (state.users) để chọn bệnh nhân (AB điểm chung 14).
  const patients = state.users.filter((user) => user.role === "patient" && user.patientId);
  el("wlPatient").innerHTML = patients
    .map(
      (user) =>
        `<option value="${escapeHtml(user.patientId)}">${escapeHtml(user.name)} · ${escapeHtml(user.email)}</option>`,
    )
    .join("");
  el("wlSpecialization").innerHTML = state.specializations
    .map((item) => `<option value="${escapeHtml(item.id)}">${escapeHtml(item.name)}</option>`)
    .join("");
  renderWaitlistDoctors();
  if (!el("wlFrom").value) el("wlFrom").value = today();
  if (!el("wlTo").value) el("wlTo").value = addDays(today(), 14);
}

export function renderWaitlistDoctors() {
  const specializationId = Number(el("wlSpecialization").value);
  const doctors = state.allDoctors || state.doctors;
  el("wlDoctor").innerHTML = [
    '<option value="">Bác sĩ bất kỳ trong chuyên khoa</option>',
    ...doctors
      .filter((doctor) => Number(doctor.specializationId) === specializationId)
      .map((doctor) => `<option value="${escapeHtml(doctor.id)}">${escapeHtml(doctor.name)}</option>`),
  ].join("");
}

export async function createWaitlistEntry(event) {
  event.preventDefault();
  await api("/api/staff/waitlist", {
    method: "POST",
    body: JSON.stringify({
      patientId: Number(el("wlPatient").value),
      specializationId: Number(el("wlSpecialization").value),
      doctorId: el("wlDoctor").value ? Number(el("wlDoctor").value) : null,
      fromDate: el("wlFrom").value,
      toDate: el("wlTo").value,
      preferredType: el("wlType").value,
      priority: Number(el("wlPriority").value),
      priorityReason: el("wlReason").value,
      note: el("wlNote").value,
    }),
  });
  toast("Đã thêm vào danh sách chờ");
  el("wlNote").value = "";
  await loadWaitlist();
}

export async function loadWaitlist() {
  if (state.user.role !== "staff") return;

  const entries = await api("/api/staff/waitlist");
  const list = el("waitlistList");
  list.innerHTML = entries.length
    ? entries
        .map(
          (entry) => `
            <article class="offer-card">
              <span class="offer-card-title">${escapeHtml(entry.patientName)} · ${escapeHtml(entry.specialization)}</span>
              <span class="offer-card-meta">
                ${escapeHtml(entry.doctorName || "Bác sĩ bất kỳ")} · ${escapeHtml(entry.fromDate)} đến ${escapeHtml(entry.toDate)}
                · ${escapeHtml(labels[entry.preferredType])}
              </span>
              <span class="offer-card-actions">
                <span class="chip chip--plain">Ưu tiên ${escapeHtml(entry.priority)} · ${escapeHtml(priorityLabels[entry.priority])}</span>
                <span class="chip chip--pending">${escapeHtml(waitlistLabels[entry.status] || entry.status)}</span>
                ${entry.appointmentWarning ? '<span class="chip chip--busy">Đã có lịch cùng chuyên khoa</span>' : ""}
              </span>
            </article>
          `,
        )
        .join("")
    : empty("Danh sách chờ đang trống.");
}

export async function loadStaffOffers() {
  if (state.user.role !== "staff") return;

  const status = el("offerStatusFilter").value;
  const offers = await api(`/api/staff/offers${status ? `?status=${encodeURIComponent(status)}` : ""}`);
  renderRail(el("staffOffers"), offers, {
    emptyText: "Chưa có đề xuất nào.",
    row: (offer) => ({
      state: offer.status === "accepted" ? "is-done" : offer.status === "pending" ? "is-pending" : "is-off",
      body: `
        <span class="rail-main">
          <span class="rail-title">${escapeHtml(offer.patientName)} · ${escapeHtml(offer.doctorName)}</span>
          <span class="rail-meta">
            Phòng ${escapeHtml(offer.room)} · ${escapeHtml(offerLabels[offer.status])}
            ${offer.status === "pending" ? ` · hạn ${escapeHtml(formatDateTime(offer.expiresAt))}` : ""}
          </span>
        </span>
        <span class="rail-actions">${offerChip(offer.status)}</span>
      `,
    }),
  });
}

/** US-18: slot đang giữ cho đề xuất lấy từ N-06 (không đổi phản hồi HT-API-09). */
export async function loadHeldSlotIds() {
  if (state.user.role !== "staff") return;
  const pending = await api("/api/staff/offers?status=pending");
  state.heldSlotIds = new Set(pending.map((offer) => offer.slotId));
}
