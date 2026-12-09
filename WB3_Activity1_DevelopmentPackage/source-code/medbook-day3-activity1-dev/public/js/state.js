export const state = {
  user: null,
  users: [],
  specializations: [],
  doctors: [],
  selectedDoctorId: null,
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

/** Trạng thái đề xuất theo cách bệnh nhân hiểu (US-04). */
export const offerLabels = {
  pending: "Đang chờ bạn trả lời",
  accepted: "Đã nhận",
  declined: "Đã từ chối",
  expired: "Đã hết hạn",
  invalidated: "Không còn hiệu lực",
};
