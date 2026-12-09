# Bước 1: Impact Analysis

**Chức năng:** Dynamic Appointment Rescheduling & Waiting List Management (MedBook)
**Đầu vào:** Requirement Context từ `activity1-requirement/`, Current System Context `context/boi-canh-chung/` và mã nguồn

## Quy ước mã dùng chung cho Activity 2

| Mã | Nghĩa | Định nghĩa ở |
| --- | --- | --- |
| US, AC, BR, BR-E, Q | Requirement từ Activity 1 | `activity1-requirement/` |
| HT-xx | Hiện trạng hệ thống (HT-CMP thành phần, HT-API endpoint, HT-ENT bảng, HT-BR quy tắc, HT-GAP khoảng trống) | `context/boi-canh-chung/` |
| NT-I … NT-VIII | 8 nguyên tắc bất biến | `context/boi-canh-chung/10-nguyen-tac-va-rang-buoc.md` |
| CMP, API, EVT, ENT | Thành phần, endpoint, sự kiện, thực thể **mới hoặc mở rộng** | `04-architecture-blueprint.md` |
| **Cần xác nhận** | Chưa đủ căn cứ trong Requirement Context | |

---

## 1. Task-specific Context

Chỉ lấy những gì liên quan trực tiếp đến tính năng.

| Loại | Nội dung chọn lọc |
| --- | --- |
| User Stories (MVP, Must) | US-04, US-05, US-06, US-09, US-10, US-11, US-13 |
| User Stories (Should, cần chừa chỗ) | US-01, US-03, US-07, US-12, US-14 |
| Acceptance Criteria | AC-09.1 → AC-09.13, AC-05.1 → AC-05.11, AC-10.1 → AC-10.10; AC-04.1 → AC-04.4 bổ sung khi hiện thực T5 |
| Business Rules mới | BR-01 → BR-07 (nguồn [YC], [WB2]), BR-08 → BR-28 (chốt từ Q) |
| Business Rules hiện có bị chạm | BR-E02, BR-E03, BR-E06, BR-E07, BR-E08, BR-E09, BR-E10, BR-E11, BR-E12 |
| Thành phần hiện có liên quan | HT-CMP-01 `server.js`, HT-CMP-02 `pool.js`, HT-CMP-03 `migrate.js`, HT-CMP-04 `seed.js`, HT-CMP-07/08 xác thực, phân quyền, HT-CMP-13 `slotService`, HT-CMP-14 `appointmentService`, HT-CMP-17/18 repository slot, lịch hẹn, HT-CMP-25/26 giao diện |
| API hiện có liên quan | HT-API-11 `PUT /api/slots/:id`, HT-API-12 `POST /api/appointments`, HT-API-16 `POST /api/appointments/:id/cancel` |
| Dữ liệu hiện có liên quan | HT-ENT-01 `patients`, HT-ENT-03 `specializations`, HT-ENT-04 `doctors`, HT-ENT-05 `slots`, HT-ENT-06 `appointments`; chỉ mục `one_active_appointment_per_slot` |
| Ràng buộc kỹ thuật | NT-I không phá 16 endpoint, 14 test · NT-II chỉ `express`, `pg` · NT-III route → service → repository, service không gọi service · NT-IV SQL tham số hóa · NT-V đổi `slots.status` trong giao dịch + khóa dòng + chỉ mục duy nhất · NT-VIII test từ AC |
| Ràng buộc bảo mật, riêng tư | Xác thực demo giả mạo được (HT-GAP-12) nên kiểm chủ sở hữu ở service · Không lộ mức ưu tiên cho bệnh nhân (BR-24) · Lỗi không lộ SQL (HT-GAP-06) |
| Khoảng trống hiện trạng phải lưu ý | HT-GAP-01/02 seed ghi đè · HT-GAP-03 không chặn trùng giờ · HT-GAP-10 sửa slot không giao dịch · HT-GAP-15 thiếu chỉ mục · HT-GAP-23 máy chủ chạy UTC |
| Assumption còn lại | Toàn bộ Q đã chốt ở mức workshop (Activity 1). Mới phát sinh ở bước này: xem mục 5 |

## 2. Impact Analysis

| Requirement | Module / Component Impact | Loại thay đổi | API / Data liên quan | Mức độ |
| --- | --- | --- | --- | --- |
| US-11 / BR-08, BR-14, BR-26 | Quản lý danh sách chờ (route, service, repository mới) | New | Endpoint thêm, xem danh sách chờ; bảng danh sách chờ mới; đọc `patients`, `specializations`, `doctors` | High |
| US-09 / AC-09.1, AC-09.11 / BR-13 | `appointmentService.cancelAppointment` (HT-CMP-14) | Extend | HT-API-16 giữ nguyên hợp đồng; ghi thêm sự kiện "slot trống" trong cùng giao dịch hủy | High |
| US-09 / AC-09.3 / BR-13, BR-23 | `slotService.updateSlot` (HT-CMP-13) | Extend | HT-API-11 giữ nguyên hợp đồng; ghi sự kiện "slot trống" khi `booked` → `available`; đưa kiểm tra + ghi vào giao dịch (HT-GAP-10) | High |
| US-09 / AC-09.1 → 09.13 / BR-01, 02, 03, 08, 09, 10, 16, 17, 18, 21, 22, 26 | Bộ chọn ứng viên và tạo đề xuất | New | Đọc danh sách chờ, `slots`, `appointments`; ghi đề xuất, thông báo | High |
| US-10 / AC-10.1 → 10.10 / BR-05, 11, 12, 16 | Xử lý hết hạn và chuyển người kế tiếp (chạy nền) | New | Hệ thống chưa có tác vụ nền nào; ghi trạng thái đề xuất | High |
| US-04 / AC-04.1 → AC-04.4 / BR-20, BR-24 | Thông báo trong ứng dụng | New | Endpoint đề xuất của tôi, thông báo; bảng thông báo mới | Medium |
| US-05 / AC-05.1 → 05.11 / BR-15, 17, 19, 23, 27, 28, BR-E03 | Chấp nhận đề xuất | New, tái dùng `slotRepository.findForUpdate`, `updateStatus`, `appointmentRepository.create` | Endpoint chấp nhận mới; ghi `appointments`, `slots` | High |
| US-06 / AC-10.1, AC-10.10 / BR-05 | Từ chối đề xuất | New | Endpoint từ chối mới | Low |
| US-13 / BR-23, BR-24 | Màn hình nhân viên xem danh sách chờ, tiến trình đề xuất | New API + Extend `staff.js` (HT-CMP-26) | Endpoint danh sách chờ, đề xuất cho nhân viên | Medium |
| US-04, US-05, US-06 | Màn hình bệnh nhân (HT-CMP-25) | Extend | Thêm khu "Đề xuất cho tôi", hỏi định kỳ | Medium |
| BR-21, BR-25 / AC-09.9 | Phép so giờ khám trong SQL mới | New (chỉ trong code mới) | `slots.date + start_time` hiểu theo Asia/Ho_Chi_Minh | Medium |
| BR-15 | `bookAppointment` (HT-CMP-14), HT-API-12 | Reuse, không đổi | Slot không bị giữ nên đặt trực tiếp hoạt động như cũ | Low |
| AC-05.4, BR-E09 | `demoAuth`, `requireRole` (HT-CMP-07, 08) | Reuse | Kiểm chủ sở hữu đề xuất ở service mới | Low |
| Tất cả | `migrate.js` (HT-CMP-03) | Extend | Thêm bảng và chỉ mục mới, idempotent; **không** đổi bảng cũ | Medium |
| Tất cả | `server.js` (HT-CMP-01) | Extend | Gắn router mới; khởi động tác vụ nền | Low |
| Tất cả | `seed.js` (HT-CMP-04) | Reuse, không đổi | Không seed bảng mới; tránh lặp HT-GAP-01 | Low |
| NT-VIII | `tests/` (HT-CMP-27) | New file test | 14 test cũ giữ nguyên | Medium |

**Tổng hợp:** Không thay hay xóa thành phần nào; không sửa hợp đồng của endpoint cũ.

## 3. Business flow và integration point bị ảnh hưởng

| Luồng hiện có | Điểm tích hợp | Ảnh hưởng |
| --- | --- | --- |
| F-2 Hủy lịch | Trong giao dịch hủy, sau khi slot về `available` | Thêm một bản ghi sự kiện; phản hồi API không đổi |
| F-4 Sửa slot | Khi trạng thái chuyển `booked` → `available` | Thêm giao dịch và một bản ghi sự kiện; phản hồi API không đổi |
| F-1 Đặt lịch | Không chạm | Có thể cạnh tranh với đề xuất đang chờ (BR-15), đã có AC-05.7 |
| F-3 Xác nhận | Không chạm | Lịch tạo từ đề xuất là `booked`, xác nhận như cũ (Q-10) |
| F-6 Khởi động | Sau `listen` | Bắt đầu tác vụ nền; khi khởi động lại phải xử lý bù đề xuất quá hạn (AC-10.8) |

## 4. Dependency, constraint, risk

| # | Nội dung | Nguồn | Tác động |
| --- | --- | --- | --- |
| D-1 | Thứ tự khóa hiện tại ngược nhau: đặt lịch khóa slot → lịch; hủy khóa lịch → slot. Luồng mới thêm khóa đề xuất và sự kiện | HT-CMP-14, `context/boi-canh-chung/07-phi-chuc-nang-va-cau-hinh.md` §4 | Phải định nghĩa một thứ tự khóa cho code mới để tránh deadlock |
| D-2 | Không có tác vụ nền, không có thông báo | `context/boi-canh-chung/01-pham-vi-va-boi-canh.md` §4 | Hết hạn (US-10) cần cơ chế mới |
| D-3 | Server chạy UTC, giờ slot không kèm múi giờ | HT-GAP-23 | Mọi phép so "còn bao lâu tới giờ khám" phải đổi múi giờ |
| D-4 | `updateSlot` kiểm tra rồi ghi không giao dịch | HT-GAP-10 | Sửa khi mở rộng (NT-V), không đổi hợp đồng |
| D-5 | Seed ghi đè lịch mẫu mã 1, 2 mỗi lần khởi động | HT-GAP-01, 02 | Khởi động lại có thể "hồi sinh" lịch mẫu trên slot đang có đề xuất; ảnh hưởng kiểm thử AC-10.8 |
| D-6 | Lỗi 500 lộ thông báo PostgreSQL | HT-GAP-06 | Code mới phải kiểm tra đầu vào trước khi chạm SQL |
| D-7 | Thiếu chỉ mục trên `appointments.patient_id`, `slots.doctor_id`, `slots.date` | HT-GAP-15 | Truy vấn chọn ứng viên (kiểm trùng giờ) cần chỉ mục mới |
| D-8 | Xác thực demo giả mạo được | HT-GAP-12 | Kiểm chủ sở hữu đề xuất ở tầng service (AC-05.4) |

## 5. Cần xác nhận trước khi thiết kế

| # | Nội dung | Vì sao |
| --- | --- | --- |
| C-1 | Một bệnh nhân được có bao nhiêu lượt chờ đang hoạt động cho cùng một chuyên khoa? | Requirement không nói; trùng lượt có thể làm một người được xét hai lần |
| C-2 | Độ trễ tối đa từ lúc slot trống đến lúc gửi đề xuất | BR-12 chỉ quy định độ trễ chuyển người (60 giây) |
| C-3 | Thông báo lưu bao lâu, có đánh dấu đã đọc không | BR-20 chỉ nói kênh |

Ba điểm này không chặn việc khám phá phương án; được chốt ở `03-architecture-decision.md`.

## 6. Human checkpoint

- [x] Task-specific Context đúng và đủ: chỉ gồm story Must/Should, AC, BR và thành phần liên quan
- [x] Không bỏ sót Requirement, AC, Business Rule quan trọng (đối chiếu ở `05-2-requirement-traceability.md`)
- [x] Module, API, data bị ảnh hưởng khớp code hiện có (đã đọc `appointmentService`, `slotService`, `server.js`, `migrate.js`)
- [x] Phân loại Reuse / Extend / New hợp lý: không thay thế thành phần nào
- [x] Constraint và risk quan trọng đã liệt kê (D-1 → D-8)
- [x] Open Question cần làm rõ: C-1 → C-3
