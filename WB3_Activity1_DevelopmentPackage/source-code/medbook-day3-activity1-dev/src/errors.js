function httpError(statusCode, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  // Đánh dấu lỗi nghiệp vụ do chính ứng dụng tạo, thông báo được phép trả cho client.
  // Không dùng tên `expose` vì lỗi của trình đọc JSON (body-parser) cũng có `expose = true`.
  error.isAppError = true;
  return error;
}

module.exports = { httpError };
