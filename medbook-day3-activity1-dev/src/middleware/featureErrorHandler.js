// CT-01..CT-03: xử lý lỗi riêng cho router mới của danh sách chờ (AD D-7, ADR-011, BR-41).
// Không thay bộ xử lý lỗi toàn cục trong server.js (nguyên tắc I).

function markFeature(req, res, next) {
  req.waitlistFeature = true;
  next();
}

function featureErrorHandler(error, req, res, next) {
  if (!req.waitlistFeature) return next(error);

  if (error.statusCode && error.statusCode < 500) {
    return res.status(error.statusCode).json({ error: error.message });
  }
  if (error.code === "23505") {
    return res
      .status(409)
      .json({ error: "Dữ liệu vừa được thay đổi bởi thao tác khác, vui lòng thử lại" });
  }
  console.error("[waitlist]", error);
  return res.status(500).json({ error: "Lỗi hệ thống, vui lòng thử lại" });
}

module.exports = { markFeature, featureErrorHandler };
