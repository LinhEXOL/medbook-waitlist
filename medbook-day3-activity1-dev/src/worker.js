const offerService = require("./services/offerService");
const config = require("./config/waitlist");

// CT-02 / CT-04: vòng xử lý chạy trong tiến trình web (ADR-009, AD D-5, D-6). Là entry point như route:
// chỉ gọi service. T1 hết hạn đề xuất (BR-23, BR-25), T3 xét lần trống chưa được xét (BR-17, BR-39).
// T2 (hết hạn mục chờ, BR-28) ngoài phạm vi buổi này: truy vấn chọn ứng viên đã tự loại mục quá hạn.

let running = false;
let timer = null;

async function tick() {
  if (running) return { skipped: true }; // chống chạy chồng (D-6)
  running = true;
  const summary = { expired: 0, vacancies: [] };
  try {
    try {
      summary.expired = await offerService.expireDueOffers();
    } catch (error) {
      console.error("[waitlist] Lỗi pha T1 (hết hạn đề xuất):", error.message);
    }
    try {
      summary.vacancies = await offerService.processOpenVacancies();
    } catch (error) {
      console.error("[waitlist] Lỗi pha T3 (xét lần trống):", error.message);
    }
    return summary;
  } finally {
    running = false;
  }
}

function start() {
  const settings = config.load();
  if (!settings.workerEnabled) {
    console.log("[waitlist] Vòng xử lý danh sách chờ đang tắt (WAITLIST_WORKER_ENABLED=false)");
    return;
  }
  if (timer) return;
  console.log(`[waitlist] Vòng xử lý danh sách chờ chạy mỗi ${settings.tickSeconds} giây`);
  tick(); // sau khởi động lại: xử lý ngay đề xuất quá hạn và lần trống còn mở (D-5)
  timer = setInterval(tick, settings.tickSeconds * 1000);
  timer.unref();
}

function stop() {
  if (timer) clearInterval(timer);
  timer = null;
}

module.exports = { tick, start, stop };
