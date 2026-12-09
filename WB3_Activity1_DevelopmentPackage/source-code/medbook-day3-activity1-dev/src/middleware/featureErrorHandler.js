// Xử lý lỗi riêng cho các API của danh sách chờ (API-04, API-05).
// Chỉ gắn cho đường dẫn của chức năng mới, nên 16 endpoint cũ giữ nguyên cách báo lỗi (NT-I).
// Mục tiêu: client chỉ nhận thông báo tiếng Việt, không bao giờ thấy câu SQL hay lỗi phân tích JSON (AC-05.10).
function featureErrorHandler(error, req, res, _next) {
  const status = error.statusCode || error.status;
  if (error.isAppError && status && status < 500) {
    return res.status(status).json({ error: error.message });
  }
  if (error.code === "23505") {
    return res.status(409).json({ error: "Khung giờ không còn trống" });
  }
  if (status === 400) {
    // Body không phải JSON hợp lệ: thông báo gốc của trình phân tích là chi tiết kỹ thuật.
    return res.status(400).json({ error: "Dữ liệu gửi lên không hợp lệ" });
  }
  console.error(`[waitlist] ${req.method} ${req.originalUrl || req.path}: ${error.code || ""} ${error.message}`);
  return res.status(500).json({ error: "Lỗi hệ thống, vui lòng thử lại" });
}

module.exports = { featureErrorHandler };
