# Bước 1: Impact Analysis

Chức năng: **Dynamic Appointment Rescheduling & Waiting List Management** (MedBook). Vai trò: Software Architect.

Phạm vi: chỉ các story còn hiệu lực trong `PrioritizedBacklog.md`: 13 Must (US-01, 02, 04, 05, 06, 07, 08, 09, 10, 11, 12, 17, 18), 1 Should (US-03), 3 Could (US-13, 14, 19). Không phân tích US-15, US-16 [BỎ]. Nguồn: Requirement Context Activity 1 (BR-13..BR-44, Q1..Q50, R-01..R-20) và code thật của repo `medbook/` (`server.js`, `src/`, `tests/api.test.js`). Bước này chỉ xác định tác động; **không đề xuất phương án kiến trúc**, không tạo requirement hay BR mới. Chỗ thiếu thông tin ghi **Cần xác nhận** và gom ở mục 4.

Ghi chú nguồn (sửa ở Human checkpoint): thư mục `public/` (frontend HT-CMP-19..26) **có** trong repo (`public/index.html`, `js/api.js`, `main.js`, `state.js`, `ui.js`, `views/login.js`, `patient.js`, `staff.js`). Tác động giao diện bên dưới đã được đối chiếu với code thật (dòng 16, 28, 31..35 ma trận; OQ-01 đã đóng).

## 1. Task-specific Context

### 1.1 User Stories và Acceptance Criteria liên quan

| Story | MoSCoW | Nội dung cốt lõi | AC hiện có |
|---|---|---|---|
| US-01 | Must | Staff thêm mục chờ (chuyên khoa, bác sĩ, khoảng ngày, mức ưu tiên) | Chưa có AC riêng |
| US-02 | Must | Staff xem danh sách chờ, cảnh báo đã có lịch cùng chuyên khoa | Chưa có AC riêng (AC-05.8, AC-06.5 có phần hiển thị) |
| US-03 | Should | Staff sửa mức ưu tiên, lưu lịch sử | Chưa có AC |
| US-04 | Must | Staff hủy mục chờ | Chưa có AC riêng |
| US-05 | Must | Tự chọn bệnh nhân và gửi đề xuất khi slot trống | AC-05.1..AC-05.12 |
| US-06 | Must | Tự mời người kế tiếp khi từ chối / hết hạn | AC-06.1..AC-06.10 |
| US-07 | Must | Staff xem đề xuất theo trạng thái | Chưa có AC riêng (một phần AC-11.1, AC-05.3) |
| US-08 | Must | Staff thu hồi đề xuất | AC-11.6, AC-11.12 |
| US-09 | Must | "Hủy do bác sĩ / bệnh viện", cờ "bị ảnh hưởng" | AC-09.1..AC-09.5 |
| US-10 | Must | Bệnh nhân xem đề xuất đang chờ | AC-05.1 (phần hiển thị) |
| US-11 | Must | Bệnh nhân chấp nhận đề xuất, chọn hình thức | AC-11.1..AC-11.12 |
| US-12 | Must | Bệnh nhân từ chối, giữ vị trí | AC-11.4, AC-06.1, AC-06.8, AC-06.9 |
| US-13 | Could | Bệnh nhân xem mục chờ của mình | Chưa có AC |
| US-14 | Could | Bệnh nhân tự hủy mục chờ | AC-06.2 |
| US-17 | Must | Slot không lấp được trả về đặt thường | AC-05.3, AC-05.5, AC-06.3, AC-06.6, AC-06.7 |
| US-18 | Must | Phân biệt slot đang giữ với slot chặn giờ | AC-11.11 |
| US-19 | Could | Bệnh nhân xem kết quả đề xuất | Chưa có AC |

### 1.2 Business Rules liên quan

| Nhóm | Mã | Trạng thái |
|---|---|---|
| Quy tắc hiện có bị chạm | BR-03, BR-07, BR-08, BR-09, BR-10, BR-11, BR-12; HT-BR-05..10, HT-BR-12, HT-BR-14..16 | Đang chạy |
| Mục chờ | BR-14, BR-15, BR-16 (Cần xác nhận Q5), BR-28, BR-36, BR-38 | |
| Kích hoạt, chọn ứng viên | BR-17, BR-18, BR-19 (Cần xác nhận Q4), BR-20, BR-21 (Cần xác nhận Q13, Q15), BR-42 | |
| Giữ chỗ, phản hồi | BR-22, BR-23 (Cần xác nhận Q13), BR-24, BR-25, BR-26, BR-27, BR-34, BR-37 | |
| Rescheduling | BR-13, BR-33, BR-35 | |
| Hiển thị, quyền | BR-29, BR-30, BR-31, BR-32 | |
| NFR | BR-39 (Reliability), BR-40 (Concurrency), BR-41 (Performance, lỗi tiếng Việt), BR-43 (Privacy), BR-44 (đo lường) | |

### 1.3 Existing Modules/Services liên quan

| HT-CMP | File | Hàm / điểm liên quan trực tiếp |
|---|---|---|
| HT-CMP-14 | `src/services/appointmentService.js` | `bookAppointment` (giao dịch khóa slot, :7-35), `cancelAppointment` (khóa lịch, slot về `available`, :54-80), `confirmAppointment` (:45-52) |
| HT-CMP-13 | `src/services/slotService.js` | `createSlot` (:18-26), `updateSlot` (kiểm `countActiveBySlot` rồi ghi, không giao dịch, :28-49), `normalizeStatus` |
| HT-CMP-17 | `src/repositories/slotRepository.js` | `slotSelect`, `listAvailable`, `listAvailableByDoctor`, `listAllUpcoming`, `findForUpdate` (chỉ trả `id, status`), `updateStatus`, `updateSlot` |
| HT-CMP-18 | `src/repositories/appointmentRepository.js` | `create` (ghi cứng `'booked'`), `findForUpdate`, `updateStatus`, `countActiveBySlot`, `confirmBooked`, `listByPatient`, `listForStaff`, `appointmentSelect` |
| HT-CMP-16 | `src/repositories/doctorRepository.js` | `searchDoctors` (đếm slot `available`) |
| HT-CMP-02..06 | `db/pool.js`, `db/migrate.js`, `db/seed.js`, `errors.js`, `utils/validate.js` | `getClient`, `query`; `migrate()`; `seed()` upsert slot 1..12; `httpError`; `toInt`, `required` |
| HT-CMP-07, 08, 12 | `middleware/demoAuth.js`, `requireRole.js`, `services/authService.js` | `req.user` (`role`, `patientId`), `requireRole` |
| HT-CMP-01 | `server.js` | Gắn router (:26-28), xử lý lỗi tập trung trả `error.message` (:38-42), `start()` (:49-55) |
| HT-CMP-27 | `tests/api.test.js` | 14 test, `beforeEach` gọi `migrateAndSeed({reset:true})` |
| HT-CMP-19 | `public/index.html` | Khung trang: `patientView` (`doctorList`, `slotList`, `myAppointments`, metric), `staffView` (`staffAppointments`, `manageSlots`, `slotForm`, metric); chưa có vùng nào cho mục chờ / đề xuất |
| HT-CMP-20 | `public/js/main.js` | `NAV` theo vai trò (:46-57), `loadAll` (:88-96), `bindEvents` (:120-140), lắng nghe `medbook:reload` (:139), `guard()` đưa lỗi API thành toast |
| HT-CMP-21 | `public/js/state.js` | `labels` chỉ có `booked / confirmed / cancelled / in_person / online / available` |
| HT-CMP-22 | `public/js/api.js` | `api()` gắn `X-Demo-User-Id`, ném `Error(payload.error)` (thông báo lỗi server hiện thẳng lên toast, BR-41); `today()` theo giờ máy người dùng; `escapeHtml` |
| HT-CMP-23 | `public/js/ui.js` | `slotChip` (:71-75) chỉ có "Còn trống" / "Đã đặt"; `appointmentChip`; `renderRail` cần `date`, `startTime`, `endTime` |
| HT-CMP-25 | `public/js/views/patient.js` | `loadDoctors`, `loadSlots`, `bookAppointment` (nút và toast dùng chữ "Giữ chỗ"), `loadMyAppointments`, `cancelAppointment` (HT-API-16) |
| HT-CMP-26 | `public/js/views/staff.js` | `loadStaffAppointments` (nút "Xác nhận", "Hủy" gọi HT-API-16), `loadManageSlots` (:76-113: mọi slot không `available` hiện "Mở lại" gửi `PUT {status: available}`, chip "Đã đặt"), `createSlot`, `updateSlot` (giao diện chỉ đổi `status`, không có form đổi giờ) |
| HT-CMP-24 | `public/js/views/login.js` | Đăng nhập demo, lưu `medbookUserId` trong `localStorage` |

### 1.4 Existing APIs và Database Entities liên quan

- API bị chạm: HT-API-07 `GET /api/doctors/:id/slots`, HT-API-08 `GET /api/slots/available`, HT-API-09 `GET /api/slots`, HT-API-10 `POST /api/slots`, HT-API-11 `PUT /api/slots/:id`, HT-API-12 `POST /api/appointments`, HT-API-13 `GET /api/my-appointments`, HT-API-14 `GET /api/appointments`, HT-API-15 `POST /api/appointments/:id/confirm`, HT-API-16 `POST /api/appointments/:id/cancel`; gián tiếp HT-API-06 `GET /api/doctors` (`availableSlots`).
- Entity: HT-ENT-05 `slots` (`status` CHECK `available|booked`, không phân biệt giữ chỗ / chặn giờ), HT-ENT-06 `appointments` (chỉ mục `one_active_appointment_per_slot`), HT-ENT-01 `patients`, HT-ENT-02 `users` (`role`, `patient_id`), HT-ENT-03 `specializations`, HT-ENT-04 `doctors`.
- Chỉ mục còn thiếu: `appointments.patient_id`, `slots.doctor_id`, `slots.date` (HT-GAP-15).
- Frontend gọi API qua `public/js/api.js`; staff hiện không có API tra cứu bệnh nhân ngoài HT-API-02 `GET /api/demo-users` (liên quan US-01, OQ-13).

### 1.5 Technical, Security, Privacy Constraints liên quan

- Nguyên tắc I: 16 endpoint giữ nguyên request / response / mã lỗi, 14 test xanh (BR-35, Q33).
- Nguyên tắc II: chỉ `express`, `pg` (ảnh hưởng cơ chế hết hạn BR-23, kênh thông báo BR-29).
- Nguyên tắc III: route → service → repository; service không gọi service (HT-GAP-20 không nhân rộng).
- Nguyên tắc IV: SQL tham số hóa. Nguyên tắc V: đổi `slots.status` trong giao dịch có khóa dòng, chuyển trạng thái khác bằng update có điều kiện, chỉ mục duy nhất cho ràng buộc sống còn (BR-40).
- Nguyên tắc VI, VII, VIII: rule có mã, tài liệu trước code, test từ AC và test đồng thời.
- Bảo mật: xác thực demo giả mạo được (HT-GAP-11, 12, R-08 chấp nhận rủi ro); kiểm sở hữu ở service (BR-31). Lỗi tiếng Việt, không lộ SQL (BR-41, HT-GAP-06).
- Privacy: API bệnh nhân không chứa mức ưu tiên, cờ, vị trí, ghi chú, lịch sử, người tạo / sửa (BR-30); không xóa dữ liệu v1, chỉ dữ liệu demo (BR-43).
- Thời gian: so sánh theo UTC+7 (BR-32), DB và app chạy UTC (HT-GAP-23), không đổi cấu hình múi giờ DB (Q24).
- Vận hành: seed chạy mỗi lần khởi động, ghi đè (HT-GAP-01, 02); không có tác vụ nền, không có restart policy.

### 1.6 Open Questions / Assumptions cần lưu ý

- Assumed: Q4 (BR-19), Q5 (BR-16), Q13 (BR-23), Q15 (BR-21); Open: Q27. Thiết kế phải để tham số cấu hình được bằng biến môi trường (Q37).
- Rủi ro đã chấp nhận: R-08 (xác thực demo), R-16 (lệch "hôm nay" UTC của luồng cũ), R-18 (kênh duy nhất trong ứng dụng).
- Điều kiện chuyển tiếp: ADR cho cơ chế hết hạn (R-04) và tách giao dịch (R-03); bổ sung AC cho US-01, 02, 04, 07, 10, 12, 17, 18 trước khi lập task.
- Câu hỏi mới phát sinh khi đọc code: OQ-01..OQ-13 (mục 4); quyết định Human cho OQ-01..04, 06..10, 12 ghi tại mục 4 (OQ-03, 06, 09 một phần); OQ-05, 13 chuyển Bước 2; OQ-11 chờ stakeholder.

## 2. Impact Analysis Matrix

| # | Requirement (US/AC/BR) | Module/Component Impact | Loại thay đổi | API/Data liên quan | Mức độ | Ghi chú (dependency, risk, Cần xác nhận) |
|---|---|---|---|---|---|---|
| 1 | US-01; BR-14, BR-15, BR-16, BR-36, BR-40 | Thành phần nghiệp vụ mục chờ (service + repository + route) | New | Endpoint staff mới tạo mục chờ; dữ liệu mục chờ mới; `patients`, `users` (kiểm tài khoản patient), `specializations`, `doctors` (đọc) | High | Dữ liệu và validate mới (30 ngày, 200 ký tự, 1 mục hoạt động / chuyên khoa). Chưa có AC riêng. Số mức ưu tiên Cần xác nhận (Q5) |
| 2 | US-01, US-03; BR-36 | Lịch sử gán / sửa mức ưu tiên | New | Dữ liệu lịch sử mới (người thực hiện từ `req.user.id`, thời điểm, mức cũ / mới, lý do) | Medium | US-03 Should; MVP tạm "hủy rồi tạo lại" (Backlog). Mỗi lần gán khi tạo cũng phải lưu |
| 3 | US-02, US-04; BR-28, BR-31, BR-38 | Truy vấn danh sách chờ cho staff, cảnh báo đã có lịch cùng chuyên khoa | New (dùng lại `appointmentSelect` / bảng `appointments`) | Endpoint staff mới; đọc `appointments` theo `patient_id`, chuyên khoa, khoảng ngày | Medium | Cần chỉ mục `appointments.patient_id` (HT-GAP-15, BR-41). "Hết hạn" đánh giá theo UTC+7 (BR-32). Chưa có AC riêng |
| 4 | US-04, US-14; BR-27; AC-06.2 | Hủy mục chờ (staff mọi mục, patient mục của mình) | New | Endpoint mới; mục chờ; nếu đang có đề xuất: đề xuất "đã từ chối" + mời kế tiếp | Medium | Kiểm sở hữu ở service (BR-31). Phụ thuộc #9 (mời kế tiếp) |
| 5 | US-05; AC-05.1, AC-05.3, AC-09.3; BR-17, BR-35 | `appointmentService.cancelAppointment` (:54-80): điểm kích hoạt sau `commit` | Extend | HT-API-16 giữ nguyên request / response (trả `findDetailedById` sau giao dịch) | High | Tìm ứng viên là giao dịch tách sau commit, lỗi không hoàn tác hủy (BR-35). Không gọi service khác (nguyên tắc III): vị trí logic chọn ứng viên Cần xác nhận ở Bước 2 (OQ-05). Thời gian thêm vào HT-API-16 tối đa 1 giây (BR-41) |
| 6 | US-05; BR-17, BR-42 | `slotService.createSlot` (:18-26): slot mới là sự kiện kích hoạt | Extend | HT-API-10 giữ nguyên `201` + slot `available` trong phản hồi; test :116-133 | High | Dữ liệu slot không validate (HT-GAP-05): chức năng mới phải tự loại slot quá khứ / giờ sai (BR-42). Sau phản hồi slot có thể đã chuyển giữ chỗ (BR-35, R-03) |
| 7 | US-05, US-18; AC-11.11; BR-17, BR-34 | `slotService.updateSlot` (:28-49) và `slotRepository.updateSlot`: mở lại slot đang giữ phải thu hồi đề xuất trước khi xét lần trống mới; đổi giờ slot đang giữ làm chấp nhận thất bại | Modify | HT-API-11 giữ nguyên body, mã lỗi 400 / 404 / 409; test :152-200 | High | Hiện kiểm rồi ghi không giao dịch (HT-GAP-10), trái nguyên tắc V khi slot đang giữ bị đổi `status`. `countActiveBySlot` chỉ đếm lịch hẹn nên không chặn mở lại slot giữ chỗ (R-02). Lỗi `id` body ghi đè path (HT-GAP-07) vẫn còn. Đưa vào giao dịch, giữ hợp đồng: đã quyết được phép (OQ-04) |
| 8 | US-05; AC-05.1..AC-05.12; BR-18, BR-19, BR-20, BR-21, BR-22, BR-42, BR-44 | Thành phần chọn ứng viên và tạo đề xuất (giữ chỗ slot) | New | Dữ liệu đề xuất mới; `slots.status` → `booked` không lịch (dùng `slotRepository.findForUpdate`, `updateStatus`); truy vấn trùng giờ trên `appointments` | High | Lõi thuật toán phụ thuộc Q4, Q5, Q15 (Assumed). Ghi lần trống, lượt mời theo lần trống (BR-21, Q43), mốc thời gian (BR-44). Giữ chỗ trùng hình dạng dữ liệu với chặn giờ (R-02) |
| 9 | US-06, US-12, US-17; AC-06.1..AC-06.10, AC-11.4; BR-17, BR-23, BR-25, BR-26 | Mời người kế tiếp, xử lý hết hạn, trả slot về `available` | New | Đề xuất (trạng thái, chuỗi không phản hồi), mục chờ, `slots.status` → `available` | High | Hết hạn xử lý chậm nhất 1 phút sau hạn, không phụ thuộc truy cập (BR-23, Q34): cơ chế chưa chọn, ADR ở Bước 2 (R-04). Không thêm dependency (nguyên tắc II). Chạy đồng thời hai lần xử lý (AC-06.10) |
| 10 | US-11; AC-11.1..AC-11.12; BR-24, BR-37 | Chấp nhận đề xuất: giao dịch khóa slot, kiểm "giữ cho đúng đề xuất", trùng giờ, tạo lịch | New (dùng lại `appointmentRepository.create`, `slotRepository.findForUpdate`) | Endpoint patient mới; `appointments` (lịch `booked`), đề xuất, mục chờ | High | Không dùng lại được `bookAppointment` vì slot giữ chỗ là `booked` (sẽ trả 409 :17) và service không gọi service. `findForUpdate` chỉ trả `id, status`, BR-34 cần ngày / giờ: Extend repository. Không bắt chước đổi âm thầm `type` (:9, HT-GAP-09), phải 400 (BR-37) |
| 11 | US-12; AC-11.4, AC-06.8, AC-06.9; BR-25, BR-37 | Từ chối đề xuất | New | Endpoint patient mới; đề xuất, mục chờ | Medium | Dùng mẫu update có điều kiện như `confirmBooked` (:82-88) để tránh đọc rồi ghi (nguyên tắc V) |
| 12 | US-08; AC-11.6, AC-11.12; BR-27, BR-34 | Thu hồi đề xuất (cách duy nhất giải phóng slot đang giữ) | New | Endpoint staff mới; đề xuất, `slots.status` | High | Đồng thời với chấp nhận (AC-11.12). Sau thu hồi slot về `available` hay xét lần trống mới: BR-27 ghi "slot không được mời tiếp"; đã quyết không mời tiếp (BR-27); trạng thái slot sau thu hồi chờ stakeholder (OQ-09) |
| 13 | US-09; AC-09.1..AC-09.5; BR-13, BR-33, BR-36 | "Hủy do bác sĩ / bệnh viện": hủy lịch, chặn slot, tạo / gắn cờ mục chờ trong một giao dịch | New (dùng lại `appointmentRepository.findForUpdate`, `updateStatus`, `slotRepository.updateStatus`) | Endpoint staff mới; `appointments`, `slots` (`booked` không lịch), mục chờ (cờ gắn mã lịch) | High | HT-API-16 không đổi (AC-09.3). Không kích hoạt BR-17. Thứ tự khóa lịch → slot như F-2. Áp dụng cho lịch `booked` và `confirmed` (OQ-08, người làm bài xác nhận). Giao diện: dòng 32 |
| 14 | US-10, US-13, US-19; AC-05.1, AC-11.3; BR-29, BR-30, BR-31 | Truy vấn đề xuất / mục chờ / kết quả cho bệnh nhân | New | Endpoint patient mới; phản hồi loại bỏ trường nhạy cảm | Medium | Kiểm sở hữu theo `req.user.patientId` ở service (BR-31); R-08 chấp nhận rủi ro. US-13, US-19 Could, chưa có AC |
| 15 | US-07, US-17; AC-05.3, AC-06.3, AC-06.6, AC-06.7; BR-26, BR-29, BR-44 | Danh sách đề xuất và kết quả lần trống cho staff | New | Endpoint staff mới; dữ liệu kết quả "không lấp được" (kèm "(sát giờ)") | Medium | Chưa có AC riêng cho US-07, US-17 |
| 16 | US-18; AC-05.1, AC-06.1, AC-11.11; BR-22, BR-34 | Nhãn "đang giữ cho đề xuất" trên danh sách slot của staff; giao diện ẩn sửa / chặn / mở | New (truy vấn nhãn qua endpoint mới) + Modify (UI `staff.js`, `ui.js`, xem dòng 31); `slotSelect` Reuse không đổi | HT-API-09 dùng `slotSelect` chung với HT-API-07, 08, 10, 11 nên không sửa | High | Thêm trường vào `slotSelect` làm đổi response của 5 endpoint, trái nguyên tắc I (OQ-02 đã quyết: không thêm). Hiện `staff.js` `loadManageSlots` hiện nút "Mở lại" cho mọi slot `booked` (kể cả slot đang giữ) và `ui.js` `slotChip` chỉ có "Đã đặt": nếu giữ nguyên, staff mở lại slot đang giữ ngay từ giao diện (trái BR-34) |
| 17 | US-05; AC-05.1; BR-22, HT-BR-12 | `slotRepository.listAvailable`, `listAvailableByDoctor`, `doctorRepository.searchDoctors` | Reuse | HT-API-06, 07, 08 | Low | Slot giữ chỗ là `booked` nên tự động biến khỏi danh sách trống, không cần sửa. Lệch "hôm nay" UTC (R-16 chấp nhận) |
| 18 | BR-22, BR-07 | `appointmentService.bookAppointment` | Reuse | HT-API-12, test :79-87, :178-189 | Low | Đặt slot đang giữ nhận 409 "Khung giờ đã được đặt" như hiện nay (Q14). Bệnh nhân vừa hủy có thể nhận 409 khi đặt lại (Q33 chấp nhận) |
| 19 | AC-11.1, AC-11.10; BR-10, Q29 | `confirmAppointment`, `listByPatient`, `listForStaff`, `cancelAppointment` cho lịch tạo từ đề xuất | Reuse | HT-API-13, 14, 15, 16 | Low | Lịch từ đề xuất là lịch thường. Hủy lịch này lại là sự kiện kích hoạt; mục chờ giữ "đã xếp lịch" (OQ-10) |
| 20 | BR-40, BR-15, BR-20 | `src/db/migrate.js` | Extend | Bảng mới (mục chờ, đề xuất, lịch sử ưu tiên, dữ liệu lần trống / kết quả); chỉ mục duy nhất từng phần: 1 đề xuất đang chờ / slot, 1 / bệnh nhân, 1 mục hoạt động / bệnh nhân / chuyên khoa | High | Idempotent `create ... if not exists` (ADR-005). Giữ CHECK `slots.status` (BR-22 dùng `booked`). Tách entity cụ thể: Bước 4 |
| 21 | BR-41; HT-GAP-15 | Chỉ mục hiệu năng | Extend | `appointments.patient_id`, `slots(date)`, `slots(doctor_id)` và chỉ mục cho truy vấn ứng viên | Medium | Mục tiêu 1 giây ở 500 mục chờ hoạt động; chưa có cách đo (R-15) |
| 22 | BR-39; HT-GAP-01, 02 | `src/db/seed.js` upsert slot 1..12 (`status = case ... else excluded.status`) | Modify | Slot giữ chỗ không có lịch hoạt động sẽ bị đặt lại `available` khi khởi động | High | Vi phạm BR-39 nếu giữ nguyên. `resetData()` truncate cascade phải bao gồm bảng mới để 14 test cô lập. Sửa seed, 14 test giữ nguyên kết quả: đã quyết chấp nhận (OQ-07) |
| 23 | BR-39, BR-23 | `server.js` `start()` (:49-55): phát hiện slot trống chưa xét, khởi chạy cơ chế hết hạn | Extend | Không đổi endpoint | High | Test dùng `app` không qua `start()`; số tiến trình chạy song song Cần xác nhận (OQ-06) |
| 24 | BR-41; HT-GAP-06 | `server.js` xử lý lỗi tập trung (:38-42) trả `error.message` | Modify hoặc Reuse có điều kiện | Lỗi 500 của endpoint mới | Medium | Bắt buộc cho endpoint mới; sửa toàn cục cho endpoint cũ đánh giá ở Bước 2, 3 (OQ-03) |
| 25 | Mọi endpoint mới; BR-31; nguyên tắc III | `server.js` gắn router (:26-28); file route mới; `demoAuth`, `requireRole`, `httpError`, `toInt`, `required` | Extend (server.js) / Reuse (middleware, utils) | Endpoint mới dưới `/api` | Low | `toInt` dùng `parseInt` ("1abc" → 1, HT-GAP-11). `requireRole` trả 403 trực tiếp. Route mới không gọi repository thẳng (HT-GAP-20) |
| 26 | BR-32; Q24; HT-GAP-23 | Mọi so sánh thời gian của chức năng mới (BR-21, BR-23, BR-28, BR-42) | New (quy ước truy vấn) | `slots.date` + `start_time` hiểu UTC+7; hạn phản hồi `timestamptz` | Medium | `pool.js` không đặt múi giờ; không đổi cấu hình DB (Q24) |
| 27 | Nguyên tắc I, VIII; BR-40 | `tests/api.test.js` | Reuse (14 test giữ nguyên) + Extend (test mới) | 14 test hiện có | High | Test mới trỏ AC, có test đồng thời cho 4 ràng buộc BR-40 (AC-05.12, AC-11.8, AC-11.12, AC-06.10). AC thiếu cho 8 story Must |
| 28 | BR-29, BR-30, BR-31; US-10, US-11, US-12, US-13, US-14, US-19 | Frontend bệnh nhân: `views/patient.js` (thêm hàm tải / chấp nhận (chọn hình thức) / từ chối đề xuất, mục chờ của tôi, kết quả), `index.html` (`patientView` thêm panel và metric) | Modify | Gọi endpoint patient mới qua `api()`; `loadMyAppointments` Reuse để hiện lịch tạo từ đề xuất | Medium | Mọi giá trị qua `escapeHtml`. Chữ "Giữ chỗ" của nút đặt lịch thường (`patient.js` `loadSlots`, `bookAppointment`) dễ nhầm với "đang giữ cho đề xuất": đổi chữ là thay đổi UI, không đổi API. Không có tự làm mới: bệnh nhân chỉ thấy đề xuất khi đăng nhập / tải lại (xem RK-13) |
| 29 | BR-44; Q27 | Ghi mốc thời gian lần trống / đề xuất | New (dữ liệu) | Thời điểm trống, tạo, phản hồi, kết quả | Low | Chỉ số Q27 còn Open, không chặn kiến trúc |
| 30 | BR-43; R-08 | Dữ liệu danh sách chờ, đề xuất | Reuse (không thêm xóa / xác thực mới) | | Low | Chỉ dữ liệu demo; xem lại trước khi dùng dữ liệu thật |
| 31 | BR-22, BR-34; US-18; AC-11.11 | Frontend staff, slot: `views/staff.js` `loadManageSlots` (ẩn "Chặn giờ / Mở lại" với slot đang giữ, hiện nhãn), `ui.js` `slotChip` (nhãn "đang giữ cho đề xuất"), metric `availableSlotMetric` | Modify | Dữ liệu nhãn lấy từ endpoint mới (không đổi HT-API-09, OQ-02) | High | Giao diện không có form đổi giờ slot; AC-11.11(b) chỉ xảy ra khi gọi thẳng HT-API-11, vẫn phải xử lý ở server |
| 32 | BR-33; US-09; AC-09.1..AC-09.4 | Frontend staff, lịch hẹn: `staff.js` `loadStaffAppointments` thêm thao tác "Hủy do bác sĩ / bệnh viện" (nhập khoảng ngày, mức ưu tiên) tách khỏi nút "Hủy" hiện có | Modify | Endpoint staff mới; nút "Hủy" cũ giữ HT-API-16 và vẫn là sự kiện kích hoạt (AC-09.3) | High | Nhầm hai nút làm mời người khác vào slot bác sĩ không làm việc (R-01): cần phân biệt rõ trên UI |
| 33 | US-01, US-02, US-03, US-04, US-07, US-08, US-17 | Frontend staff, danh sách chờ và đề xuất: `index.html` (`staffView` thêm panel), `staff.js` (view mới hoặc file view mới), `main.js` (`NAV`, `loadAll`, `bindEvents`), `state.js` (`labels` cho trạng thái mục chờ / đề xuất, mức ưu tiên, cờ) | Modify (main.js, state.js, index.html) + New (view) | Endpoint staff mới | Medium | `loadAll` chạy theo `staffDate`: danh sách chờ không theo ngày nên cần nguồn tải riêng. Thứ tự mục điều hướng: Bước 4 |
| 34 | BR-41, BR-31; R-08 | `public/js/api.js` `api()`, `views/login.js` | Reuse | Mọi endpoint mới | Low | `api()` hiện `payload.error` lên toast nên thông báo lỗi endpoint mới phải là tiếng Việt, không lộ SQL. Header `X-Demo-User-Id` giả mạo được (R-08 chấp nhận) |
| 35 | US-01; BR-14 | Staff chọn bệnh nhân khi thêm mục chờ | New (Cần xác nhận) | Không có API nào tra cứu bệnh nhân cho staff; chỉ HT-API-02 `GET /api/demo-users` (endpoint demo đăng nhập) trả danh sách user | Medium | Dùng HT-API-02 hay thêm endpoint tra cứu: OQ-13 (Bước 2). Không đổi HT-API-02 (nguyên tắc I) |

## 3. Tổng hợp

### 3.1 Phân loại theo component

| Loại | Component (file, hàm) | Truy vết |
|---|---|---|
| Reuse | `bookAppointment`; `confirmAppointment`; `listMyAppointments`; `listAppointmentsForStaff`; `slotRepository.listAvailable`, `listAvailableByDoctor`, `updateStatus`, `slotSelect`, `listAllUpcoming` (không thêm trường, OQ-02); `appointmentRepository.create`, `findForUpdate`, `updateStatus`, `countActiveBySlot`, `appointmentSelect`; `doctorRepository.searchDoctors`; `pool.getClient`, `query`; `errors.httpError`; `validate.required`, `toInt`; `demoAuth`, `requireRole`; frontend `api.js` (`api`, `escapeHtml`), `ui.js` (`renderRail`, `onClick`), `views/login.js`, `patient.js` `loadMyAppointments`; mẫu giao dịch `begin → for update → commit / rollback`; mẫu update có điều kiện (`confirmBooked`); 14 test | BR-07, BR-10, BR-22, BR-31, Q29, nguyên tắc I, V |
| Extend | `cancelAppointment` (kích hoạt sau commit); `createSlot` (kích hoạt); `slotRepository.findForUpdate` (cần ngày / giờ cho BR-34); `migrate.js` (bảng, chỉ mục duy nhất, chỉ mục hiệu năng); `server.js` (router mới, khởi chạy cơ chế hết hạn / phục hồi); `tests/api.test.js` (test mới) | BR-17, BR-22, BR-34, BR-35, BR-39, BR-40, BR-41 |
| Modify | `slotService.updateSlot` (thu hồi trước khi xét lần trống mới, giao dịch); `seed.js` (không mở lại slot đang giữ, truncate bảng mới); xử lý lỗi `server.js` (OQ-03); frontend `views/staff.js` (`loadManageSlots`, `loadStaffAppointments`), `views/patient.js`, `ui.js` (`slotChip`), `main.js` (`NAV`, `loadAll`, `bindEvents`), `state.js` (`labels`), `index.html` (panel mới) | BR-22, BR-33, BR-34, BR-39, BR-41, US-09, US-10, US-18 |
| New | Nghiệp vụ mục chờ (thêm, xem, hủy, sửa ưu tiên + lịch sử); chọn ứng viên / tạo đề xuất; phản hồi (chấp nhận, từ chối); thu hồi; xử lý hết hạn và mời kế tiếp; "Hủy do bác sĩ / bệnh viện"; truy vấn cho bệnh nhân và staff (gồm nhãn "đang giữ cho đề xuất"); repository cho dữ liệu mới; route mới; view frontend danh sách chờ / đề xuất (staff) và đề xuất / mục chờ của tôi (patient) | US-01..14, 17..19; BR-13..BR-44 |
| Replace | Không có | Nguyên tắc I |

### 3.2 API cũ bị ảnh hưởng

| API | Tác động | Giữ hợp đồng (nguyên tắc I) |
|---|---|---|
| HT-API-16 `POST /appointments/:id/cancel` | Sau commit kích hoạt tìm ứng viên (BR-17) | Có: phản hồi vẫn `status: cancelled`, phản ánh lúc hủy (BR-35); thêm độ trễ ≤ 1 giây (BR-41) |
| HT-API-10 `POST /slots` | Slot mới kích hoạt tìm ứng viên | Có: `201`, slot `available` trong phản hồi; slot có thể chuyển giữ chỗ ngay sau (R-03 chấp thuận) |
| HT-API-11 `PUT /slots/:id` | Mở lại slot đang giữ: thu hồi đề xuất rồi xét lần trống mới; đổi giờ slot đang giữ làm chấp nhận thất bại | Có về request / response / mã lỗi; đưa vào giao dịch được phép (OQ-04) |
| HT-API-09 `GET /slots` | Cần nhãn "đang giữ cho đề xuất" (BR-22), `staff.js` đang dùng endpoint này | Có: OQ-02 đã quyết không thêm trường vào `slotSelect`; nhãn lấy qua endpoint mới |
| HT-API-07, 08, 06 | Slot giữ chỗ không còn trong danh sách trống / số `availableSlots` | Có, không sửa code |
| HT-API-12 `POST /appointments` | Slot giữ chỗ trả 409 | Có, không sửa code |
| HT-API-13, 14, 15 | Hiển thị / xác nhận lịch tạo từ đề xuất | Có, không sửa code |

### 3.3 Dữ liệu bị ảnh hưởng

- `slots.status`: thêm ý nghĩa "giữ chỗ cho đề xuất" (`booked` không lịch), trùng hình dạng với chặn giờ (HT-BR-16, R-02); thêm đường chuyển `available → booked` (giữ chỗ), `booked → available` (hết lượt, thu hồi), `booked` không lịch → có lịch (chấp nhận), lịch → chặn giờ (BR-33). Bất biến I-H2, I-H3 (04 §5) phải giữ.
- `appointments`: thêm nguồn tạo (chấp nhận đề xuất), thêm đường hủy (BR-33); cần truy vấn trùng giờ theo bệnh nhân (BR-18, BR-24) và theo chuyên khoa (BR-38).
- Dữ liệu mới: mục chờ (BR-15), lịch sử ưu tiên (BR-36), đề xuất kèm ảnh chụp ngày / giờ slot lúc tạo (BR-34), lần trống và kết quả, mốc thời gian (BR-21, BR-26, BR-44), chuỗi không phản hồi (BR-25), danh sách loại vĩnh viễn theo slot (BR-18, Q43).
- Chỉ mục: 3 chỉ mục duy nhất mới (BR-40) và chỉ mục hiệu năng (BR-41, HT-GAP-15).
- `seed.js`: không ghi đè dữ liệu mới, không mở lại slot đang giữ (BR-39).

### 3.4 Business Flow và Integration Point bị ảnh hưởng

| Flow | Integration point | Truy vết |
|---|---|---|
| F-2 Hủy lịch | Sau `commit` trong `cancelAppointment` | BR-17, BR-35, AC-05.1 |
| F-4 Sửa slot | `updateSlot` khi `status = available` hoặc đổi giờ slot đang giữ | BR-17, BR-34, AC-11.11 |
| Thêm slot (HT-API-10) | Sau `createSlot` | BR-17, BR-42 |
| F-1 Đặt lịch | Không đổi; gặp slot giữ chỗ trả 409 | BR-22 |
| F-6 Khởi động | `start()`: seed, phục hồi slot trống chưa xét, cơ chế hết hạn | BR-23, BR-39 |
| Luồng mới | Tạo đề xuất → phản hồi (chấp nhận / từ chối / hết hạn / thu hồi) → mời kế tiếp hoặc trả slot | US-05, 06, 08, 11, 12, 17 |
| Luồng mới Rescheduling | "Hủy do bác sĩ / bệnh viện" | US-09, BR-33 |
| Frontend | Sự kiện `medbook:reload` (`main.js:139`), `loadAll` (`main.js:88-96`), `staff.js` `loadManageSlots` (nút "Mở lại"), `loadStaffAppointments` (nút "Hủy" vs "Hủy do bác sĩ / bệnh viện"), `patient.js` (vùng đề xuất mới) | BR-29, BR-33, BR-34, US-09, US-10, US-18 |

### 3.5 Dependency, constraint, risk

| Mã | Nội dung | Truy vết |
|---|---|---|
| D-1 | US-05 là nền cho US-06, 08, 11, 12, 17; US-01 là nền cho US-05, 09 | Backlog |
| D-2 | Logic tìm ứng viên được gọi từ `appointmentService`, `slotService` và luồng mới, trong khi service không gọi service | Nguyên tắc III, OQ-05 |
| RK-1 | Thứ tự khóa khác nhau: F-1 slot → lịch, F-2 lịch → slot; luồng mới (chấp nhận, thu hồi, hết hạn, BR-33) thêm khóa đề xuất / mục chờ: nguy cơ deadlock | 07 §4, BR-24, BR-40 |
| RK-2 | Slot giữ chỗ không phân biệt được với chặn giờ ở dữ liệu `slots`; `PUT /slots/:id` vẫn thao tác được | R-02, BR-34 |
| RK-3 | `updateSlot` kiểm rồi ghi không giao dịch | HT-GAP-10, nguyên tắc V |
| RK-4 | Seed mở lại slot giữ chỗ khi khởi động; HT-GAP-01 có thể làm app không lên | BR-39, R-13 |
| RK-5 | Cơ chế hết hạn trong tiến trình, không dependency, phải chịu được restart và chạy trùng | BR-23, AC-06.10, R-04 |
| RK-6 | Múi giờ UTC vs UTC+7 làm sai ngưỡng 3 giờ / hạn 30 phút / hết hạn mục chờ | BR-32, HT-GAP-23, R-16 |
| RK-7 | Dữ liệu slot không validate (quá khứ, giờ sai) đi vào chọn ứng viên | BR-42, HT-GAP-04, 05 |
| RK-8 | Xác thực giả mạo được, chức năng mới tăng giá trị giả mạo | R-08 (chấp nhận), BR-31 |
| RK-9 | Lỗi 500 lộ thông báo PostgreSQL | HT-GAP-06, BR-41 |
| RK-10 | Tham số Q4, Q5, Q13, Q15 chưa xác nhận: chưa viết được test cho AC phụ thuộc | Backlog điều kiện 2 |
| RK-11 | 8 story Must chưa có AC riêng, trái nguyên tắc VIII | R-05 |
| RK-12 | Độ trễ thêm vào HT-API-10, 11, 16 khi tìm ứng viên đồng bộ | BR-41 |
| RK-13 | Frontend không tự làm mới (chỉ tải khi đăng nhập, bấm "Tải lại" hoặc `medbook:reload`): với hạn phản hồi 30 phút (Q13 Assumed) bệnh nhân dễ không thấy đề xuất, tăng tỷ lệ hết hạn | BR-23, BR-29, R-18 |
| RK-14 | Giao diện staff hiện có nút "Mở lại" / "Chặn giờ" cho mọi slot không trống và nút "Hủy" gọi HT-API-16: nếu chưa sửa UI trước khi bật chức năng, staff có thể vô tình giải phóng slot đang giữ (BR-34) hoặc kích hoạt mời người khác vào slot bác sĩ không làm việc (R-01) | BR-33, BR-34, R-01, R-02 |

## 4. Open Questions cần làm rõ trước khi thiết kế kiến trúc

| Mã | Câu hỏi | Liên quan | Ai trả lời | Trạng thái / quyết định Human |
|---|---|---|---|---|
| OQ-01 | Mã nguồn frontend `public/` (HT-CMP-19..26) có trong repo không, để đánh giá tác động US-10, US-18 và việc ẩn thao tác sửa / chặn / mở? | BR-29, BR-34 | IT | **Đóng.** `public/` có trong repo; đã đối chiếu code, xem dòng 16, 28, 31..35 |
| OQ-02 | Thêm trường nhãn giữ chỗ vào phản hồi slot (dùng chung `slotSelect` cho HT-API-07..11) có bị coi là đổi response theo nguyên tắc I không? | US-18, BR-22 | IT, Architect | **Quyết định Human:** có, là đổi response; không thêm trường vào `slotSelect` hay phản hồi 16 endpoint cũ. Nhãn cung cấp qua endpoint mới; cách cụ thể chọn ở Bước 2. Nguồn: nguyên tắc I ("chỉ được thêm endpoint mới, không sửa endpoint cũ"), BR-35 |
| OQ-03 | Sửa bộ xử lý lỗi tập trung (HT-GAP-06) áp dụng cho mọi endpoint hay chỉ endpoint mới? | BR-41 | IT | **Quyết định Human (một phần):** bắt buộc cho endpoint mới (BR-41); mã trạng thái của endpoint cũ không đổi (nguyên tắc I). Việc đổi luôn thông báo 500 của endpoint cũ là lựa chọn kỹ thuật, đưa vào đánh giá phương án Bước 2, 3 |
| OQ-04 | Khi mở rộng `updateSlot`, có được đưa toàn bộ vào giao dịch khóa dòng (nguyên tắc V) với điều kiện giữ nguyên request / response / mã lỗi không? | BR-34, HT-GAP-10 | IT, Architect | **Quyết định Human:** được. Nguyên tắc V bắt buộc đổi `slots.status` trong giao dịch có khóa dòng; BR-35 / Q33 đã chấp thuận đổi hành vi bên trong khi hợp đồng 16 endpoint và 14 test giữ nguyên |
| OQ-05 | Logic chọn ứng viên được gọi từ nhiều service: đặt ở đâu để không vi phạm nguyên tắc III? | BR-17, BR-35 | Architect | Chuyển Bước 2 (lựa chọn kiến trúc, không phải câu hỏi nghiệp vụ) |
| OQ-06 | Ứng dụng chạy một tiến trình hay nhiều? Ảnh hưởng cơ chế hết hạn và phục hồi khi khởi động | BR-23, BR-39 | IT | **Quyết định Human (giả định thiết kế):** hiện chạy một tiến trình (`server.js` `start()`, 07 mục cấu hình), nhưng thiết kế phải an toàn khi chạy trùng vì AC-06.10 yêu cầu chịu được hai lần xử lý đồng thời. IT xác nhận lại trước Bước 5.1 |
| OQ-07 | Sửa `seed.js` để không mở lại slot đang giữ mà 14 test vẫn xanh: có chấp nhận đổi logic upsert slot mẫu không? | BR-39, nguyên tắc I | IT | **Quyết định Human:** chấp nhận sửa `seed.js` (không phải endpoint) với điều kiện 14 test giữ nguyên kết quả và `resetData()` xóa cả bảng mới. Nguồn: BR-39, Q33 (dữ liệu mẫu / test không có mục chờ) |
| OQ-08 | "Hủy do bác sĩ / bệnh viện" áp dụng cho cả lịch `confirmed` không? | BR-33, BR-10 | Medical Staff | **Quyết định Human (diễn giải nguồn hiện có):** áp dụng cho mọi lịch đang hoạt động (`booked`, `confirmed`); chỉ từ chối lịch không còn hoạt động. Nguồn: AC-09.4 (ngoại lệ là "lịch không còn hoạt động"), BR-33 không giới hạn trạng thái, "hoạt động" = `booked`, `confirmed` (chỉ mục `one_active_appointment_per_slot`). Không đổi nghiệp vụ; người làm bài xác nhận lại |
| OQ-09 | Sau thu hồi đề xuất (không phải do sửa slot): có mời người kế tiếp không, và slot ở trạng thái nào? BR-17 liệt kê "thu hồi" là sự kiện kích hoạt, còn BR-27 / Q20 ghi "slot không được mời tiếp" | BR-17, BR-27, Q20, AC-11.6 | Medical Staff | **Quyết định Human (một phần):** không mời tiếp, theo BR-27 và Q20 (quy tắc cụ thể cho thu hồi, mục đích "dùng slot vào việc khác"). Cần cập nhật Activity 1: bỏ "thu hồi" khỏi danh sách sự kiện ở BR-17 (hoặc ghi ngoại lệ). **Chờ stakeholder** (Medical Staff): slot sau thu hồi trả `available` hay giữ `booked` (chặn giờ) |
| OQ-10 | Bệnh nhân hủy lịch tạo từ đề xuất: mục chờ "đã xếp lịch" giữ nguyên hay có thay đổi? | Q29, BR-17 | Medical Staff | **Quyết định Human:** giữ "đã xếp lịch"; lịch này hủy như mọi lịch (Q29), slot là sự kiện kích hoạt BR-17. Không có rule nào mở lại mục chờ, nên không thêm; nếu cần chờ tiếp, staff tạo mục chờ mới (US-01). Nếu stakeholder muốn tự mở lại, đó là rule mới, phải cập nhật Activity 1 |
| OQ-11 | Q4, Q5, Q13, Q15 (Assumed) và Q27 (Open) khi nào được xác nhận? | BR-16, 19, 21, 23 | Hội đồng chuyên môn, Business Owner | **Chờ stakeholder.** Không chặn Bước 2, 3 vì thiết kế để tham số cấu hình được (Q37, Backlog điều kiện 2); chặn việc viết test cho AC phụ thuộc |
| OQ-12 | AC cho US-01, 02, 04, 07, 10, 12, 17, 18 bổ sung trước Bước 4 hay trước lập task? | R-05, nguyên tắc VIII | BA, QA | **Quyết định Human:** trước khi lập task (điều kiện 3 của `PrioritizedBacklog.md`); không chặn Bước 2..4, nhưng Bước 5.2 (truy vết) phải ghi rõ các story này chưa có AC |
| OQ-13 | Staff chọn / tra cứu bệnh nhân thế nào khi thêm mục chờ (US-01, BR-14)? Hiện chỉ có HT-API-02 `GET /api/demo-users` (endpoint demo) trả danh sách user | US-01, BR-14, BR-30 | Architect, IT | Chuyển Bước 2 (lựa chọn kỹ thuật); không đổi HT-API-02 |

## Human Checkpoint

Người review: agent đóng vai Human (AI), thay cho người làm bài; người làm bài cần xác nhận lại.

- [x] **Task-specific Context có đúng và đủ cho Impact Analysis không?** Đạt sau khi sửa. Phần backend, BR, AC, constraint đúng và trích dòng code chính xác (đã đối chiếu `appointmentService.js`, `slotService.js`, `server.js`). Thiếu sót chính: ghi sai "`public/` không có trong repo"; đã bổ sung HT-CMP-19..26 vào 1.3 và ghi chú HT-API-02 vào 1.4.
- [x] **AI có bỏ sót Requirement, AC hoặc Business Rule quan trọng không?** Không bỏ sót story / BR nào trong phạm vi. Bổ sung truy vết phía giao diện cho US-09 (AC-09.1..09.4, BR-33), US-11 / 12 / 13 / 14 / 19 và ràng buộc UI của BR-34; bổ sung nhu cầu chọn bệnh nhân của US-01 (BR-14).
- [x] **Các module/service/API/data bị ảnh hưởng có chính xác không?** Backend chính xác. Frontend đã sửa theo code thật: `staff.js` `loadManageSlots` hiện "Mở lại" cho mọi slot `booked`; nút "Hủy" gọi HT-API-16; `ui.js` `slotChip` chỉ có hai nhãn; `main.js` `NAV` / `loadAll`; `state.js` `labels`; `index.html` chưa có vùng mục chờ / đề xuất; `api.js` Reuse.
- [x] **Phân loại Reuse / Extend / New có hợp lý không?** Hợp lý sau khi sửa: `slotSelect` / `listAllUpcoming` chuyển từ Extend sang Reuse (không thêm trường, nguyên tắc I); nhãn giữ chỗ là New; frontend tách Modify (staff.js, patient.js, ui.js, main.js, state.js, index.html), New (view), Reuse (api.js, login.js).
- [x] **Constraint hoặc risk quan trọng nào bị bỏ sót?** Bổ sung RK-13 (frontend không tự làm mới, hạn 30 phút) và RK-14 (nút cũ trên UI staff giải phóng slot đang giữ hoặc kích hoạt sai). Thứ tự khóa, seed, múi giờ đã có.
- [ ] **Open Question nào cần được làm rõ trước khi thiết kế kiến trúc?** Còn mở: OQ-09 (trạng thái slot sau thu hồi, chờ Medical Staff; mâu thuẫn BR-17 / BR-27 cần cập nhật Activity 1), OQ-11 (Q4, Q5, Q13, Q15, Q27 chờ stakeholder, không chặn Bước 2 vì tham số cấu hình được). OQ-05, OQ-13 là lựa chọn kiến trúc, xử lý ở Bước 2. Các OQ còn lại đã có quyết định Human ở mục 4.

Thay đổi đã thực hiện:

1. Sửa ghi chú nguồn: `public/` có trong repo, đóng OQ-01.
2. Mục 1.3: thêm HT-CMP-19..26 (index.html, main.js, state.js, api.js, ui.js, login.js, patient.js, staff.js) với hàm / dòng liên quan. Mục 1.4: ghi chú HT-API-02 cho việc chọn bệnh nhân.
3. Ma trận: sửa dòng 16 (bỏ phương án thêm trường vào `slotSelect`, đổi phân loại), viết lại dòng 28 (frontend bệnh nhân); thêm dòng 31 (UI slot staff, BR-34), 32 (UI "Hủy do bác sĩ / bệnh viện", BR-33), 33 (UI danh sách chờ / đề xuất staff), 34 (`api.js`, `login.js` Reuse), 35 (chọn bệnh nhân US-01, OQ-13). Cập nhật ghi chú dòng 7, 12, 13, 19, 22, 24 theo quyết định OQ.
4. Mục 3.1, 3.2, 3.4: cập nhật phân loại, HT-API-09 giữ hợp đồng, integration point frontend. Mục 3.5: thêm RK-13, RK-14.
5. Mục 4: thêm cột quyết định; quyết định Human cho OQ-02, 03 (một phần), 04, 06 (giả định), 07, 08, 09 (một phần), 10, 12; thêm OQ-13.
6. Cần cập nhật Activity 1 (không sửa ở đây): BR-17 còn liệt kê "thu hồi" là sự kiện kích hoạt, mâu thuẫn BR-27 / Q20 (OQ-09).

Kết luận: **Duyệt có điều kiện** để chuyển sang Bước 2. Điều kiện: (1) người làm bài xác nhận các quyết định Human ở mục 4, đặc biệt OQ-08, OQ-09, OQ-10; (2) Bước 2 phải giữ hợp đồng 16 endpoint (không thêm trường vào phản hồi cũ) và giải quyết OQ-05, OQ-13; (3) OQ-09 (trạng thái slot sau thu hồi) có câu trả lời của Medical Staff trước Bước 4, và Activity 1 được cập nhật BR-17; (4) OQ-11 và AC còn thiếu (OQ-12) xử lý theo điều kiện của Backlog trước khi viết test / lập task.
