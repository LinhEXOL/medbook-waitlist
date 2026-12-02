// CT-02: tham số của chức năng danh sách chờ, đọc từ biến môi trường (Q37, AD D-5, D-6, D-8).
// Giá trị mặc định là giả định đã ghi nhận ở Activity 1 (Q13, Q15, Q43 Assumed).

function positiveInt(name, fallback) {
  const raw = process.env[name];
  if (raw === undefined || raw === "") return fallback;
  const value = Number(raw);
  if (Number.isInteger(value) && value > 0) return value;
  console.warn(`[waitlist] ${name}=${raw} không hợp lệ, dùng mặc định ${fallback}`);
  return fallback;
}

function positiveNumber(name, fallback) {
  const raw = process.env[name];
  if (raw === undefined || raw === "") return fallback;
  const value = Number(raw);
  if (Number.isFinite(value) && value > 0) return value;
  console.warn(`[waitlist] ${name}=${raw} không hợp lệ, dùng mặc định ${fallback}`);
  return fallback;
}

function tickSeconds() {
  const value = positiveInt("WAITLIST_TICK_SECONDS", 10);
  // D-5: chu kỳ phải < 60 giây để bảo đảm BR-23 "xử lý chậm nhất 1 phút sau hạn".
  if (value >= 60) {
    console.warn("[waitlist] WAITLIST_TICK_SECONDS phải từ 1 đến 59, dùng mặc định 10");
    return 10;
  }
  return value;
}

function load() {
  return {
    responseMinutes: positiveInt("OFFER_RESPONSE_MINUTES", 30), // BR-23
    minLeadHours: positiveNumber("OFFER_MIN_LEAD_HOURS", 3), // BR-21
    maxOffersPerVacancy: positiveInt("OFFER_MAX_PER_VACANCY", 5), // BR-21
    workerEnabled: process.env.WAITLIST_WORKER_ENABLED !== "false", // D-6
    tickSeconds: tickSeconds(), // D-5
    vacanciesPerTick: positiveInt("WAITLIST_VACANCIES_PER_TICK", 20), // D-5
    expireBatch: positiveInt("WAITLIST_EXPIRE_BATCH", 50), // D-5
    maxAttempts: positiveInt("WAITLIST_MAX_ATTEMPTS", 3), // D-8
    statementTimeoutMs: positiveInt("WAITLIST_STATEMENT_TIMEOUT_MS", 5000), // D-6
    noResponseLimit: 3, // BR-25 (hằng số, CX-14)
    timeZone: "Asia/Ho_Chi_Minh", // BR-32
  };
}

module.exports = { load };
