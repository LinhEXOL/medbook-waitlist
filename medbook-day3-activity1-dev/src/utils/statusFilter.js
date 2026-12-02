const { httpError } = require("../errors");

/** Đọc tham số `status` dạng "a,b" và kiểm từng giá trị (N-02, N-06, N-09). */
function parseStatuses(raw, allowed, fallback) {
  if (raw === undefined || raw === null || raw === "") return fallback;
  const list = String(raw)
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
  if (!list.length || list.some((item) => !allowed.includes(item))) {
    throw httpError(400, "Trạng thái không hợp lệ");
  }
  return list;
}

/** Ngày dạng YYYY-MM-DD và có thật (CR-10: 2026-13-45 không được tới CSDL). */
function isValidIsoDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(value))) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

module.exports = { parseStatuses, isValidIsoDate };
