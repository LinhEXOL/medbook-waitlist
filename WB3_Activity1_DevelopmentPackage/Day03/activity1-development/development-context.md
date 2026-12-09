# Development Context: T5 Bệnh nhân chấp nhận đề xuất (kèm T1, phần tối thiểu của T7 và T9)

**Bước 1: Development Context.** Tài liệu này chỉ chứa ngữ cảnh trực tiếp cho coding task đã chọn ở `task-plan.md` §3. Không tóm tắt toàn bộ Specification Package.

| Coding task | |
| --- | --- |
| Task ID | T5, kèm phụ thuộc T1; phần tối thiểu của T7 (API-04) và T9 (nút Nhận) |
| Task name | Bệnh nhân chấp nhận đề xuất khung giờ trống |
| Task objective | Bệnh nhân chấp nhận đề xuất còn hiệu lực của chính mình và nhận một lịch hẹn `booked`, an toàn khi có đồng thời. Mọi trường hợp không hợp lệ bị từ chối bằng thông báo tiếng Việt |
| Related User Story | US-05 (MVP, Must) |

**Ký hiệu nguồn:**
- AC, BR, Q: `bai-nop/day2/activity1-requirement/`
- CMP, API, EVT, ENT, DC, EF, SR: `bai-nop/day2/04-architecture-blueprint.md` và `05-1-security-reliability-review.md`
- HT-, NT-: `context/boi-canh-chung/`
- NFR: `bai-nop/day2/04-architecture-blueprint.md` mục 7
- Đặc tả gom cho task: `doc/specs/waitlist-feature.md`

---

## 1. Requirement, User Story, Acceptance Criteria

**US-05:** "Là bệnh nhân, tôi muốn chấp nhận đề xuất trong thời hạn, để có lịch khám ở khung giờ đó."

| AC | Hành vi phải hiện thực | Cách dùng trong task |
| --- | --- | --- |
| AC-05.1 | Đề xuất hợp lệ → đúng một lịch `booked` ở S; S `booked`; đúng hình thức khám (mặc định `in_person`); đề xuất không dùng lại được; lượt chờ kết thúc | Luồng chính của `acceptOffer` |
| AC-05.2 | Còn 1 giây tới hạn mà yêu cầu đến trước hạn → vẫn thành công | So `expires_at > now()` trong DB, sau khi đã khóa đề xuất |
| AC-05.3 | Có lịch khác **không** trùng giờ → vẫn tạo; lịch cũ giữ nguyên | Chỉ chặn khi trùng giờ; không hủy lịch cũ (BR-19) |
| AC-05.4 | Người khác gửi chấp nhận → 403; đề xuất của chủ giữ nguyên | Kiểm chủ sở hữu ở service, trước mọi thay đổi |
| AC-05.5 | Đề xuất đã từ chối → từ chối, báo "không còn hiệu lực" | `status <> 'pending'` → 409 |
| AC-05.6 | Đề xuất quá hạn → từ chối, báo "đã hết hạn", kể cả khi S còn trống | Quá hạn nhưng còn `pending` → đổi thành `expired` rồi trả 409 (EF-4). Đề xuất đã ở trạng thái `expired` cũng trả "Đề xuất đã hết hạn", không trả câu chung (cập nhật sau review vòng 2 CX-01) |
| AC-05.7 | S đã có lịch của người khác hoặc bị chặn giờ → từ chối, báo khung giờ không còn; không đổi gì | `slot.status <> 'available'` → 409 |
| AC-05.8 | P1 đã có lịch trùng giờ S → từ chối, báo trùng giờ | Kiểm trùng giờ trong giao dịch (BR-17) |
| AC-05.9 | Hai yêu cầu giành S gần như cùng lúc → đúng một lịch hoạt động; bên kia nhận từ chối rõ ràng, không phải lỗi 500 | Khóa dòng theo DC-7, cùng chỉ mục duy nhất DC-5. Lỗi `23505` đổi thành 409 |
| AC-05.10 | Mã đề xuất thiếu, sai định dạng hoặc không tồn tại → thông báo tiếng Việt, không lộ kỹ thuật, không đổi dữ liệu | Validate ở service: 400 hoặc 404 |
| AC-05.11 | Nhân viên đã sửa giờ S → từ chối, báo khung giờ đã thay đổi | So ảnh chụp `slot_date`, `slot_start`, `slot_end` của đề xuất với slot hiện tại. Đổi riêng giờ kết thúc cũng tính là sửa giờ (cập nhật sau review vòng 2 CX-02) |
| AC-10.7 (liên quan) | Chấp nhận trùng lúc hệ thống cho hết hạn → chỉ một kết quả | Khóa dòng đề xuất; cập nhật có điều kiện `status = 'pending'` (DC-6) |

**US-04 (phần API-04, làm kèm để bệnh nhân dùng được API-05):** "Là bệnh nhân, tôi muốn nhận được đề xuất khung giờ kèm bác sĩ, thời gian khám và hạn phản hồi, để kịp quyết định."

| AC | Hành vi phải hiện thực | Cách dùng trong task |
| --- | --- | --- |
| AC-04.1 | Đề xuất còn hiệu lực hiện ở đầu trang: bác sĩ, chuyên khoa, phòng, ngày giờ, hạn theo giờ Việt Nam và thời gian còn lại, chọn hình thức khám, nút Nhận; tự hỏi lại định kỳ | `listForPatient` trả đủ trường; giao diện đếm ngược 1 giây, hỏi lại 15 giây |
| AC-04.2 | Không lộ mức ưu tiên, thứ hạng, mã lượt chờ | Chọn cột tường minh trong SQL (BR-24) |
| AC-04.3 | Chỉ thấy đề xuất của mình; nhân viên bị từ chối | Lọc theo `patientId` của người gọi; `requireRole("patient")` |
| AC-04.4 | Chưa có đề xuất: báo rỗng; quá hạn chưa quét: hiện "đã hết hạn"; đã nhận: hiện "đã nhận" kèm mã lịch | Tính trạng thái hiển thị trong SQL, không ghi DB (Q-T10) |

## 2. Business Rules cần hiện thực

| ID | Quy tắc | Hiện thực ở | Nguồn |
| --- | --- | --- | --- |
| BR-04 | Bệnh nhân phản hồi trong X phút | Kiểm `expires_at` | [YC], Q-05 |
| BR-06 / BR-E03 | Xử lý xung đột: một slot tối đa một bệnh nhân | Khóa slot, kiểm `available`, cùng chỉ mục `one_active_appointment_per_slot` | [YC], HT-BR-07 |
| BR-15 | Không giữ slot khi chờ phản hồi | Slot vẫn `available` cho tới khi chấp nhận; chỉ đổi sang `booked` lúc chấp nhận | Q-09 |
| BR-17 / BR-E02 | Ứng viên trùng giờ bị kiểm tra lại khi chấp nhận | Truy vấn lịch hoạt động trùng ngày và giao khoảng giờ | Q-13 |
| BR-19 | Chấp nhận không tự hủy lịch cũ | Không đụng lịch khác | Q-15, Q-16 |
| BR-20 | Thông báo trong ứng dụng cho nhân viên | Ghi `notifications` với `recipient_role = 'staff'`, kind `offer_accepted` (EVT-03) | Q-17, Q-18 |
| BR-23 | Slot bị sửa giờ thì đề xuất không chấp nhận được | So ảnh chụp ngày, giờ bắt đầu, giờ kết thúc | Q-21 |
| BR-24 | Bệnh nhân không thấy mức ưu tiên | Response và nội dung thông báo không chứa `priority` | Q-22, SR-05 |
| BR-27 | Bệnh nhân chọn hình thức khám, mặc định trực tiếp | `type` ∈ {`in_person`, `online`}; chỉ khi **thiếu** trường `type` mới dùng mặc định `in_person`; mọi giá trị khác, kể cả `null` và `""`, trả 400 (khác HT-GAP-09; cập nhật sau review vòng 2 CX-06) | Q-27, API-05 |
| BR-28 | Lượt chờ kết thúc khi chấp nhận thành công | `waitlist_entries.status` → `fulfilled` | Q-28 |
| BR-E08 | Đặt thành công: lịch `booked`, slot `booked` | Tái dùng `slotRepository.updateStatus`, `appointmentRepository.create` | HT-BR-06 |
| BR-E09 | Chỉ thao tác dữ liệu của mình | Kiểm `offer.patient_id === user.patientId` ở service | HT-BR-09 |

## 3. Module, màn hình, dữ liệu và API bị ảnh hưởng

### 3.1 Module

| Module | Mức ảnh hưởng | Liên hệ với task | Căn cứ |
| --- | --- | --- | --- |
| Đề xuất (CMP-03 `offerRepository`, CMP-07 `offerService`) | Mới | Nhận đề xuất (API-05); danh sách đề xuất của bệnh nhân (API-04) | US-05, US-04; BR-04, BR-24 |
| Lần trống (CMP-04 `vacancyRepository`) | Mới, chỉ phần task cần | Khóa và đóng lần trống khi nhận | BR-28; DC-7 |
| Danh sách chờ (CMP-02 `waitlistRepository`) | Mới, chỉ phần task cần | Kết thúc lượt chờ khi nhận | BR-28 |
| Thông báo (CMP-05 `notificationRepository`) | Mới, chỉ phần task cần | Báo staff khi bệnh nhân nhận | BR-20 |
| Router danh sách chờ (CMP-09 `waitlist.routes.js`) | Mới | API-04, API-05 | Blueprint §4 |
| Xử lý lỗi của API mới (`featureErrorHandler`) | Mới | Mọi lỗi của API-04, API-05 trả tiếng Việt, không lộ chi tiết kỹ thuật, kể cả body không phải JSON | AC-05.10; HT-GAP-06 |
| CSDL (CMP-01 `migrate.js`) | Sửa (chỉ thêm) | 4 bảng, chỉ mục DC-1 đến DC-4, DC-10 | T1; ADR-005 |
| Đặt lịch (`appointmentRepository`) | Sửa (chỉ thêm) | Kiểm trùng giờ; tạo lịch; đọc lịch trong giao dịch | BR-17, BR-E08 |
| Quản lý slot (`slotRepository`) | Sửa (chỉ thêm cột trả về) | Khóa slot, so giờ khám với ảnh chụp | BR-23 |
| Khởi động (CMP-12 `server.js`) | Sửa | Gắn router và bộ xử lý lỗi mới | ADR-006 |
| Giao diện bệnh nhân (CMP-13 `patient.js`, `index.html`) | Sửa | Khu "Đề xuất cho tôi": hạn, đếm ngược, hình thức khám, nút Nhận; hỏi lại 15 giây một lần | US-04, US-05; BR-27 |
| Xác thực, phân quyền (`demoAuth`, `requireRole`) | Chỉ dùng lại | Chặn sai vai trò ở route | BR-E09 |
| Giao diện nhân viên (CMP-14) | Không đổi | Thuộc T10 | |

### 3.2 Bảng dữ liệu

| Bảng | Mức ảnh hưởng | Cách dùng trong task | Căn cứ |
| --- | --- | --- | --- |
| `waitlist_entries`, `slot_vacancies`, `slot_offers`, `notifications` | Mới (T1) | Xem mục 5 | ENT-01 đến ENT-04 |
| `slots` | Cũ, không đổi cấu trúc | Khóa dòng; `available` → `booked` khi nhận | BR-06, BR-15 |
| `appointments` | Cũ, không đổi cấu trúc; thêm chỉ mục `appointments_patient` | Tạo lịch `booked`; kiểm lịch trùng giờ | BR-17, BR-E08 |
| `patients`, `users`, `doctors`, `specializations` | Cũ, chỉ đọc | Tên bác sĩ, phòng, chuyên khoa cho API-04 | US-04 |

### 3.3 API

| API | Mức ảnh hưởng | Căn cứ |
| --- | --- | --- |
| API-05 `POST /api/offers/:id/accept` | Mới | US-05 |
| API-04 `GET /api/my-offers` | Mới (phần tối thiểu của T7) | US-04; BR-24 |
| `POST /api/appointments` | Không đổi hợp đồng; tranh chấp với API-05 khi cùng một slot, đã có khóa dòng | AC-05.9 |
| `PUT /api/slots/:id` | Không đổi hợp đồng; staff sửa giờ hoặc chặn slot làm đề xuất không nhận được | AC-05.7, AC-05.11 |
| 14 endpoint cũ còn lại | Giữ nguyên | NT-I |

## 4. Service, API, utility: tái dùng hoặc thay đổi

| Thành phần | File, hàm | Liên hệ | Cách dùng | Căn cứ |
| --- | --- | --- | --- | --- |
| Mẫu giao dịch khóa dòng | `appointmentService.bookAppointment` | Mẫu chuẩn: `getClient` → `begin` → `findForUpdate` → ghi → `commit`, nếu lỗi thì `rollback`, cuối cùng `release` | Làm theo trong `offerService.acceptOffer` | ADR-004 |
| `getClient` | `src/db/pool.js` | Lấy client cho giao dịch | Tái dùng; service gọi qua đối tượng `pool` để test đơn vị thay được bằng mock | NT-V |
| `httpError(status, msg)` | `src/errors.js` | Lỗi nghiệp vụ có mã HTTP | Tái dùng; thêm cờ `isAppError` để bộ xử lý lỗi mới phân biệt lỗi nghiệp vụ | AC-05.10 |
| `toInt` | `src/utils/validate.js` | Chuẩn hóa id | Tái dùng; tự kiểm `> 0`, không có ký tự thừa, không vượt kiểu `integer` | AC-05.10; RV-01 |
| `demoAuth`, `requireRole("patient")` | `src/middleware/` | Gắn `req.user`, chặn sai vai trò | Tái dùng ở route | AC-05.4 |
| `slotRepository.findForUpdate` | `slotRepository.js` | Khóa slot | **Mở rộng**: trả thêm `date`, `start_time`, `end_time` dạng chuỗi để so ảnh chụp. Người gọi cũ không ảnh hưởng | BR-23 |
| `slotRepository.updateStatus` | `slotRepository.js` | Slot → `booked` | Tái dùng | BR-E08 |
| `appointmentRepository.create` | `appointmentRepository.js` | Tạo lịch `booked` với `type` | Tái dùng | BR-27 |
| `appointmentRepository.findDetailedById` | `appointmentRepository.js` | Response giống `POST /api/appointments` | **Mở rộng**: nhận `client` tùy chọn để đọc trong giao dịch, trước `commit` | CX-05 |
| `appointmentRepository.hasOverlappingActive` | Mới | Kiểm trùng giờ | Thêm hàm SQL tham số hóa | BR-17 |
| `offerRepository` | Mới | `findById`, `findForUpdate`, `markAccepted`, `markExpired`, `listForPatient` | Mới | BR-04, BR-24 |
| `vacancyRepository` | Mới | `findForUpdate`, `close` | Mới, chỉ phần task cần | DC-7 |
| `waitlistRepository` | Mới | `markFulfilled` | Mới, chỉ phần task cần | BR-28 |
| `notificationRepository` | Mới | `create` | Mới, chỉ phần task cần | BR-20 |
| `offerService` | Mới | `acceptOffer`, `listMyOffers` | Mới | US-05, US-04 |
| `waitlist.routes.js` | Mới | `POST /offers/:id/accept`, `GET /my-offers` | Mới | API-04, API-05 |
| `featureErrorHandler` | Mới | Xử lý lỗi riêng | Gắn trong `server.js` cho `/api/offers`, `/api/my-offers`, sau router, trước handler chung | AC-05.10 |
| `server.js` | Sửa | Gắn router | `app.use("/api", waitlistRoutes)` **trước** handler 404 của `/api` | NT-I |
| `public/js/views/patient.js`, `main.js`, `ui.js`, `state.js`, `index.html`, `styles.css` | Sửa | Khu "Đề xuất cho tôi" | Dùng lại `api()`, `toast`, `onClick`, `empty`, `dayLabel`, `escapeHtml` | US-04, US-05 |

## 5. Data entity, DTO, trạng thái

**T1: migration (CMP-01, mở rộng `src/db/migrate.js`)**, theo Blueprint §3.1. Mọi lệnh đều `create … if not exists` nên chạy lại được (ADR-005).

| Bảng | Cột chính | Ràng buộc |
| --- | --- | --- |
| `waitlist_entries` (ENT-01) | `patient_id`, `specialization_id` (not null), `doctor_id` (null được), `priority` (`urgent`/`high`/`normal`, not null), `status` (`waiting`/`fulfilled`/`removed`), `created_by` → users, `created_at` | DC-4: duy nhất `(patient_id, specialization_id) where status='waiting'` (C-1); chỉ mục `(status, specialization_id)` |
| `slot_vacancies` (ENT-02) | `slot_id`, `reason` (`cancelled`/`reopened`), `source_appointment_id`, `status` (`open`/`filled`/`exhausted`/`too_late`/`slot_taken`), `created_at`, `closed_at` | DC-3: duy nhất `(slot_id) where status='open'` |
| `slot_offers` (ENT-03) | `vacancy_id`, `slot_id`, `waitlist_entry_id`, `patient_id`, `status` (`pending`/`accepted`/`declined`/`expired`/`invalidated`), `slot_date`, `slot_start`, `slot_end`, `created_at`, `expires_at`, `responded_at`, `appointment_id` | DC-1: duy nhất `(slot_id) where pending`; DC-2: duy nhất `(patient_id) where pending`; chỉ mục `(vacancy_id, patient_id)` |
| `notifications` (ENT-04) | `recipient_patient_id` hoặc `recipient_role='staff'`, `kind`, `offer_id`, `vacancy_id`, `message`, `created_at` | check: có đúng một người nhận |

Chỉ mục DC-10 `appointments(patient_id)` cũng thêm luôn, vì việc kiểm trùng giờ (BR-17) dùng tới.

**Chuyển trạng thái trong task** (Blueprint §3.3, bước 9-10 của §2.1):

| Entity | Từ → Đến | Điều kiện |
| --- | --- | --- |
| `slot_offers` | `pending` → `accepted` | Mọi kiểm tra đạt |
| `slot_offers` | `pending` → `expired` | Quá hạn khi bệnh nhân bấm nhận (EF-4) |
| `slots` | `available` → `booked` | Như `bookAppointment` |
| `appointments` | (mới) → `booked` | `type` của bệnh nhân |
| `waitlist_entries` | `waiting` → `fulfilled` | BR-28 |
| `slot_vacancies` | `open` → `filled` | Kèm `closed_at` |

**DTO:**
- Request: `{ "type": "in_person" | "online" }`. Body rỗng thì dùng mặc định.
- Response 201: `{ data: <appointment> }`, cùng dạng với `POST /api/appointments`.
- Lỗi: `{ error: "<tiếng Việt>" }`.

## 6. Source code cần xem trước khi code

`src/services/appointmentService.js`, `src/repositories/slotRepository.js`, `src/repositories/appointmentRepository.js`, `src/routes/appointments.routes.js`, `src/db/migrate.js`, `server.js`, `tests/api.test.js`, `doc/adr/004-transaction-lock-booking.md`, `doc/adr/005-migration-strategy.md`.

## 7. Coding conventions và technical constraints

| Nguồn | Áp dụng cụ thể cho task |
| --- | --- |
| NT-I | Không sửa 16 endpoint cũ; chỉ thêm `POST /api/offers/:id/accept`; 14 test cũ phải xanh |
| NT-II | Không thêm dependency (chỉ `express`, `pg`) |
| NT-III | Route chỉ đọc `req.params.id`, `req.body.type`, `req.user.patientId` rồi gọi service; **không ghép `...req.body`** (HT-GAP-07). Service không gọi service khác; chỉ gọi repository |
| NT-IV | SQL tham số `$1…`; không nối chuỗi |
| NT-V | Khóa theo thứ tự DC-7: vacancy → offer → slot, rồi insert appointment. Chuyển trạng thái dùng `update … where status = 'pending' returning` |
| NT-VI | Không thêm quy tắc mới ngoài BR đã chốt. Các câu chữ lỗi chưa có trong spec được ghi ở §9 |
| NT-VIII | Test viết từ AC-05.x, có test đồng thời |
| Quy ước code | CommonJS `require`; `async function`; repository nhận `client` làm tham số đầu khi chạy trong giao dịch (xem `slotRepository.findForUpdate`); alias cột camelCase trong SQL (`as "slotId"`); route có dạng `try { … } catch (error) { next(error); }`; response `{ data }`; lỗi `httpError` tiếng Việt |

## 8. Dependencies và technical risks

| ID | Nội dung | Ảnh hưởng | Cách xử lý |
| --- | --- | --- | --- |
| D-1 | Chưa có T4, nên không có đề xuất nào được tự sinh | Không có dữ liệu để thử trên giao diện | Test tạo precondition bằng SQL; demo dùng `npm run demo:offer` (tạo đề xuất đúng ràng buộc); ghi vào handoff |
| D-2 | API-05 phụ thuộc T1 (bảng); API-04 và giao diện phụ thuộc API-05 | Thứ tự làm | Migration → repository → service, route → giao diện |
| D-3 | Dùng lại code cũ: `bookAppointment` (mẫu giao dịch), `appointmentRepository.create`, `slotRepository.updateStatus`, `httpError`, `demoAuth`, `requireRole` | Đổi chữ ký các hàm này sẽ ảnh hưởng luồng cũ | Chỉ thêm tham số tùy chọn hoặc thêm cột trả về; không đổi chữ ký cũ |
| K-4 | Bộ xử lý lỗi mới vô tình đổi cách báo lỗi của 16 endpoint cũ | Phá NT-I | Chỉ gắn cho `/api/offers`, `/api/my-offers`; test hồi quy cho endpoint cũ |
| K-1 | Deadlock với luồng hủy lịch cũ (khóa appointment → slot) | Giao dịch bị hủy | Luồng mới chỉ khóa slot rồi insert appointment, không khóa dòng appointment cũ (SR-10) |
| K-2 | Lỗi `23505` (unique) lọt ra handler chung thì lộ thông báo PostgreSQL (HT-GAP-06) | Lộ kỹ thuật, trái AC-05.9 | Bắt `23505` trong service, đổi thành 409 "Khung giờ không còn trống" |
| K-3 | Test chạy song song trên cùng DB | Test chập chờn | `--test-concurrency=1` (task-plan R-4) |

## 9. Assumptions và câu hỏi cần xác nhận

| # | Nội dung | Trạng thái |
| --- | --- | --- |
| Q-T1 | Spec chỉ nêu loại lỗi (Blueprint API-05). Câu chữ cụ thể do nhóm đặt theo văn phong hiện có: "Mã đề xuất không hợp lệ", "Hình thức khám không hợp lệ", "Không tìm thấy đề xuất", "Đề xuất không còn hiệu lực", "Đề xuất đã hết hạn". Ba câu "Khung giờ không còn trống", "Khung giờ đã thay đổi", "Bạn đã có lịch trùng giờ" lấy nguyên từ Blueprint EF-5 → EF-7 | **Đã xác nhận** (Developer) |
| Q-T2 | Thứ tự kiểm tra khi nhiều lỗi xảy ra cùng lúc: mã đề xuất sai (400) → không tồn tại (404) → không phải chủ (403) → hình thức khám sai (400) → trạng thái → hạn → slot trống → giờ đổi → trùng giờ (409). Người không phải chủ luôn nhận 403, dù gửi gì (theo Blueprint bước 9, AC-05.4) | **Đã xác nhận** (Developer) |
| Q-T3 | Khi chấp nhận một đề xuất quá hạn: đánh dấu `expired`, nhưng không ghi thông báo cho bệnh nhân, vì bệnh nhân đã nhận phản hồi 409 ngay. Thông báo EVT-05 thuộc engine (T6) | **Đã xác nhận** (Developer) |
| Q-T4 | Nội dung thông báo cho staff: "Đề xuất #<id> đã được bệnh nhân chấp nhận: khung giờ <ngày> <giờ>, lịch hẹn #<id>". Không có mức ưu tiên (BR-24). Staff tra chi tiết qua `GET /api/appointments`. Bản đầu có tên bệnh nhân và bác sĩ, đã rút gọn ở Batch 1 (xem `coding-log.md` #1) | **Đã xác nhận** (Developer) |
| Q-T6 | Blueprint ENT-03 chỉ chụp `slot_date` và `slot_start`, không đủ để thực thi BR-23 khi staff chỉ đổi giờ kết thúc (review vòng 2, CX-02). Bổ sung cột `slot_end` vào `slot_offers`. Đây là thay đổi so với Blueprint, cần báo lại cho Architect | **Đã xác nhận** (Developer) |
| Q-T7 | Khi chấp nhận, lượt chờ phải đổi đúng 1 dòng từ `waiting` sang `fulfilled`, và lượt chờ phải thuộc cùng bệnh nhân với đề xuất. Nếu không, rollback và trả 409 "Đề xuất không còn hiệu lực" (review vòng 2, CX-04) | **Đã xác nhận** (Developer) |
| Q-T5 | "Trùng giờ" nghĩa là cùng ngày và hai khoảng `[start, end)` giao nhau, chỉ xét lịch `booked` hoặc `confirmed` | Theo BR-E02, AC-05.8 |
| Q-T8 | Làm thêm API-04 (chỉ phía bệnh nhân) và khu "Đề xuất cho tôi" chỉ có nút Nhận, để bệnh nhân thật dùng được API-05 và kiểm thử được trên giao diện. Không làm API-03, API-07, nút Từ chối | **Đã xác nhận** (Developer) |
| Q-T9 | AC-05.10 "không lộ chi tiết kỹ thuật" áp dụng cả khi body không phải JSON: trả 400 "Dữ liệu gửi lên không hợp lệ". Chỉ áp cho API mới, endpoint cũ giữ nguyên (NT-I) | **Đã xác nhận** (Developer) |
| Q-T10 | API-04 hiển thị đề xuất `pending` đã quá hạn là `expired` nhưng không ghi CSDL; việc đánh dấu thật thuộc lượt quét (T6) hoặc lúc bệnh nhân bấm nhận | **Đã xác nhận** (Developer) |

## 10. Implementation Strategy (đã duyệt)

`acceptOffer`:
1. Validate `offerId` (số nguyên dương, không ký tự thừa, không vượt kiểu `integer`; nếu không thì 400).
2. Đọc đề xuất không khóa: không có thì 404; không phải của bệnh nhân thì 403. Chưa mở giao dịch.
3. Validate `type` (400).
4. `begin`. Khóa vacancy, rồi khóa đề xuất.
5. Kiểm trạng thái `pending` (409); hạn: nếu quá hạn thì `markExpired`, `commit`, trả 409.
6. Khóa slot. Kiểm `available` (409), ảnh chụp ngày và khoảng giờ (409), trùng giờ (409).
7. Slot → `booked`; tạo lịch; `markAccepted` (có điều kiện `pending`); lượt chờ → `fulfilled` (không đổi được thì 409 và rollback); vacancy → `filled`; ghi thông báo staff.
8. Đọc chi tiết lịch bằng cùng `client`, rồi `commit` và trả về.
9. Lỗi `23505` → 409. Lỗi khác do `featureErrorHandler` trả 500 chung.

`listMyOffers`: một truy vấn chỉ chọn cột được phép, đề xuất còn hiệu lực đứng đầu, tối đa 20 dòng.

Giao diện: gọi API-04 khi đăng nhập, khi bấm "Tải lại", sau mỗi lần nhận, và 15 giây một lần; đếm ngược mỗi giây theo `expiresAt` của máy chủ.

Phê duyệt: Developer / Tech Lead của nhóm.
