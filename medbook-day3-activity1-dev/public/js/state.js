export const state = {
  user: null,
  users: [],
  specializations: [],
  doctors: [],
  selectedDoctorId: null,
  heldSlotIds: new Set(),
};

export const labels = {
  patient: "Bệnh nhân",
  staff: "Nhân viên",
  booked: "Chờ xác nhận",
  confirmed: "Đã xác nhận",
  cancelled: "Đã hủy",
  in_person: "Khám trực tiếp",
  online: "Tư vấn online",
  available: "Còn trống",
};

export const offerLabels = {
  pending: "Đang chờ phản hồi",
  accepted: "Đã chấp nhận",
  declined: "Đã từ chối",
  expired: "Hết hạn",
  revoked: "Đã thu hồi",
};

export const waitlistLabels = {
  waiting: "Đang chờ",
  offered: "Đã gửi đề xuất",
  scheduled: "Đã xếp lịch",
  cancelled: "Đã hủy",
  expired: "Hết hạn",
};

export const priorityLabels = { 1: "Khẩn", 2: "Cao", 3: "Thường" };
