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

module.exports = { parseStatuses };
