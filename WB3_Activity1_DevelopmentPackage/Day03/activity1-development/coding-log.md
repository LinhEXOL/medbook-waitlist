# Coding Log: T5 Bệnh nhân chấp nhận đề xuất (kèm T1, phần tối thiểu của T7 và T9)

**Bước 2: Coding.** Nhật ký chỉ ghi những gì thực sự đã xảy ra, theo thứ tự. Code được viết theo `development-context.md`; mỗi đợt đều được Developer rà soát trước khi sang bước sau.

## 1. Coding task đã thực hiện

**T5 "Bệnh nhân chấp nhận đề xuất" (US-05, API-05)**, kèm phụ thuộc bắt buộc **T1** (4 bảng mới) và phần tối thiểu của **T7** (API-04 cho bệnh nhân) và **T9** (khu "Đề xuất cho tôi" có nút Nhận). Lý do chọn và phạm vi: `task-plan.md` mục 3. Kế hoạch cấp file: `tasks.md`.

Code được làm trong 4 đợt:

| Đợt | Nội dung | Tasks |
| --- | --- | --- |
| 1 | T1 và T5: migration, repository, `acceptOffer`, API-05 | T5-01 đến T5-16 |
| 2 | Sửa theo review vòng 1 (RV-01, RV-02) | `review-report.md` mục 3 |
| 3 | Sửa theo review vòng 2 (CX-01, CX-02, CX-04, CX-06) | `review-report.md` mục 3 |
| 4 | Hoàn thiện: thứ tự kiểm tra, xử lý lỗi riêng cho API mới, đọc lịch trong giao dịch, API-04, giao diện, lệnh demo, test có mock, tài liệu dự án | T5-14, T5-17 đến T5-27 |

## 2. Đợt 1: T1 và T5

### 2.1 Tóm tắt trước khi code (Developer xác nhận)

- **Thành phần thay đổi:** `migrate.js` (T1); `slotRepository.findForUpdate` (trả thêm cột); `appointmentRepository` (thêm `hasOverlappingActive`); `server.js` (gắn router).
- **Thành phần mới:** `offerRepository`, `vacancyRepository`, `waitlistRepository`, `notificationRepository`, `offerService`, `waitlist.routes.js`.
- **Thành phần tái dùng:** `getClient`, `httpError`, `toInt`, `demoAuth`, `requireRole`, `slotRepository.updateStatus`, `appointmentRepository.create`, `appointmentRepository.findDetailedById`.
- **Business Rules:** BR-04, BR-06, BR-15, BR-17, BR-19, BR-20, BR-23, BR-24, BR-27, BR-28, BR-E02, BR-E03, BR-E08, BR-E09.
- **Giả định cần xác nhận:** Q-T1, Q-T3, Q-T4 trong `development-context.md` mục 9. Developer đã xác nhận.

### 2.2 Rà soát của Developer trong đợt 1

| # | Bản đầu | Developer phát hiện khi review | Sửa và lý do | Kết quả |
| --- | --- | --- | --- | --- |
| 1 | Theo Development Context Q-T4, nội dung thông báo staff định có tên bệnh nhân và bác sĩ | Lấy tên phải đọc thêm bằng `client` trong giao dịch. `findDetailedById` dùng pool nên không thấy dữ liệu chưa commit | Giữ thông báo ngắn: mã đề xuất, ngày giờ trong ảnh chụp, mã lịch hẹn. Staff tra chi tiết qua `GET /api/appointments`. Sửa Q-T4 trong `development-context.md` trước khi chốt code (NT-VII) | Đã áp dụng |
| 2 | Nhánh hết hạn: `markExpired`, `commit`, rồi `throw`. Khối `catch` vẫn chạy `rollback` | `rollback` sau `commit` chỉ sinh cảnh báo "no transaction in progress", không phải lỗi | Tạm giữ cấu trúc giống `bookAppointment`, ghi vào review để cân nhắc | Đã sửa ở đợt 2 (RV-02) |
| 3 | Các file sửa bằng script bị đổi CRLF thành LF, khiến `git diff` báo thay đổi toàn file | Diff không review được | Trả lại CRLF cho 4 file. Diff còn đúng các dòng thay đổi thật | Đã sửa |
| 4 | `npm test` dùng `node --test tests/*.test.js`, chạy các file song song | Hai file test cùng `truncate` và seed một CSDL, gây khóa chéo, dữ liệu chập chờn (task-plan R-4) | Nguyên nhân gốc là hai tiến trình test dùng chung một CSDL. Chạy tuần tự `--test-concurrency=1`. Không xóa hay nới lỏng test nào | Đã áp dụng |
| 5 | Cổng CSDL `55432` của `docker-compose.yml` | Trên Windows, 55432 nằm trong dải cổng bị Hyper-V giữ chỗ, `docker compose up` lỗi `bind: forbidden` | Đổi cổng máy thật sang `15432` | Đã áp dụng ở `docker-compose.yml`; cổng mặc định trong `pool.js` và tài liệu được đồng bộ ở đợt 4 |

**Kết quả đợt 1:** `npm run db:migrate` chạy 2 lần liên tiếp không lỗi; 14/14 test cũ đạt; lint 0 lỗi. Developer xác nhận code sẵn sàng chuyển sang Unit Testing.

## 3. Đợt 2 và 3: sửa theo code review

Chi tiết vấn đề và quyết định ở `review-report.md`. Theo NT-VII, với mỗi lỗi nghiệp vụ, tài liệu được sửa trước (`development-context.md`), rồi mới sửa code, rồi sửa và thêm test, rồi chạy test mới trên code cũ để chứng minh test bắt được lỗi.

| Issue | File | Thay đổi | Test chứng minh |
| --- | --- | --- | --- |
| RV-01 (Major): id vượt kiểu `integer` gây lỗi 500 lộ thông báo PostgreSQL | `offerService.js` | `normalizeOfferId` chặn `id > 2147483647` → 400 | Case `99999999999` trong AC-05.10: fail trước khi sửa, pass sau khi sửa |
| RV-02 (Minor): `rollback` sau `commit` ở nhánh hết hạn | `offerService.js` | Cờ `committed`; chỉ `rollback` khi chưa commit | AC-05.6 vẫn pass; không còn cảnh báo trong log PostgreSQL |
| CX-01 (Major): đề xuất đã `expired` báo sai thông báo | `offerService.js` | `expired` → 409 "Đề xuất đã hết hạn" | Test #9, #21 |
| CX-02 (Major): chỉ đổi giờ kết thúc vẫn nhận được | `migrate.js`, `slotRepository.js`, `offerRepository.js`, `offerService.js` | Cột `slot_end` (kèm `alter ... if not exists`); so cả giờ kết thúc | Test #23 |
| CX-04 (Major): lượt chờ đã rút hoặc của người khác vẫn tạo lịch | `waitlistRepository.js`, `offerService.js` | `markFulfilled(client, { id, patientId })` có `returning`; không đổi được dòng nào thì 409 và rollback | Test #24 |
| CX-06 (Minor): `type: null`, `""` bị đổi thành `in_person` | `offerService.js` | Chỉ thiếu trường mới dùng mặc định | Test #19 |
| CX-07, CX-08, CX-09 | `tests/waitlist.test.js` | Viết lại AC-10.7; thêm test DC-1 đến DC-4; kiểm BR-24 trên response | Test #16, #22, #25, #1 |

**Kết quả sau đợt 3:** chạy test mới trên code cũ thì 5 test fail; sau khi sửa: 39/39 đạt (3 lần), lint 0 lỗi; `npm run db:migrate` vẫn chạy được trên CSDL đã có bảng cũ.

## 4. Đợt 4: hoàn thiện

| # | Vấn đề phát hiện khi rà soát lại toàn bộ | Thay đổi | File |
| --- | --- | --- | --- |
| 1 | Thứ tự kiểm tra trong code (hình thức khám trước, chủ sở hữu sau) khác với Q-T2 của Development Context. Người khác gửi `type` sai nhận 400 thay vì 403 | Kiểm chủ sở hữu ngay sau khi đọc đề xuất, trước khi xét hình thức khám và trước khi mở giao dịch. Sửa Q-T2 và mục 10 của Development Context cho khớp | `offerService.js`, `development-context.md` |
| 2 | Body không phải JSON vào API-05 trả `Unexpected token ... in JSON` (RV-06), trái AC-05.10 "không lộ chi tiết kỹ thuật" | Bộ xử lý lỗi riêng cho `/api/offers`, `/api/my-offers`; `httpError` thêm cờ `isAppError`. Endpoint cũ không đổi | `featureErrorHandler.js`, `errors.js`, `server.js` |
| 3 | Lịch được đọc lại sau `commit` (CX-05): truy vấn cuối lỗi thì bệnh nhân thấy lỗi dù lịch đã tạo | `findDetailedById` nhận `client` tùy chọn; đọc trong giao dịch rồi mới `commit` | `appointmentRepository.js`, `offerService.js` |
| 4 | Nhánh `23505` không có test (RV-07); một số nhánh không chạm tới được qua HTTP | `offerService` gọi `pool.getClient()` qua đối tượng `pool` để test đơn vị thay được bằng mock; thêm 18 test đơn vị | `offerService.js`, `tests/waitlist.unit.test.js` |
| 5 | Bệnh nhân không có cách biết mình có đề xuất; chỉ thử được bằng `curl` | API-04 `GET /api/my-offers`; khu "Đề xuất cho tôi" có đếm ngược, chọn hình thức khám, nút Nhận, hỏi lại 15 giây một lần | `offerRepository.js`, `offerService.js`, `waitlist.routes.js`, `public/` |
| 6 | Demo phải chèn SQL tay với id cố định 100, không đẩy sequence nên có thể đụng khóa khi tạo slot sau này | Lệnh `npm run demo:offer`: dùng sequence, chọn khung giờ không giao với slot của bác sĩ và lịch của bệnh nhân, từ chối nếu bệnh nhân đã có đề xuất chờ | `scripts/demo-offer.js`, `package.json` |
| 7 | `pool.js` mặc định cổng 55432 và tài liệu dự án còn ghi 55432, trong khi `docker-compose.yml` đã đổi sang 15432 | Đồng bộ cổng 15432 | `pool.js`, `README.md`, `MEDBOOK.md` |
| 8 | Tài liệu dự án chưa có 4 bảng mới và luồng API-05, trái NT-VII | Thêm mục 10 `doc/data-model.md`, mục 8, 9 `doc/backend-flows.md`, bảng API trong `MEDBOOK.md` | `doc/`, `MEDBOOK.md`, `README.md` |
| 9 | US-04 chưa có AC nên test của API-04 đặt tên theo BR; nút Nhận bấm nhiều lần gửi nhiều yêu cầu (SR-16) | Viết AC-04.1 → AC-04.4 ở WB-2, đổi tên test theo mã AC, thêm test danh sách rỗng; khóa nút và hiện "Đang gửi..." khi đang gửi; gom đặc tả vào `doc/specs/waitlist-feature.md` | `AcceptanceCriteria.md`, `tests/waitlist.test.js`, `patient.js`, `doc/specs/` |

**Kết quả sau đợt 4:** `npm test` 68/68 đạt (14 hồi quy, 36 tích hợp, 18 đơn vị), chạy 3 lần liên tiếp; `npm run lint` 0 lỗi; luồng "tạo đề xuất demo → đăng nhập bệnh nhân → nhận đề xuất → lịch hiện trong Lịch của tôi" đã chạy thử trên trình duyệt, không có lỗi console.

## 5. Các file đã thay đổi

| File | Loại | Nội dung |
| --- | --- | --- |
| `src/db/migrate.js` | Mở rộng | 4 bảng `waitlist_entries`, `slot_vacancies`, `slot_offers`, `notifications`; 4 chỉ mục duy nhất từng phần (DC-1 đến DC-4); 3 chỉ mục DC-10. Toàn bộ dùng `if not exists` |
| `src/repositories/slotRepository.js` | Mở rộng | `findForUpdate` trả thêm `date`, `start_time`, `end_time` dạng chuỗi để so ảnh chụp |
| `src/repositories/appointmentRepository.js` | Mở rộng | `hasOverlappingActive`; `findDetailedById(id, client?)` |
| `src/repositories/offerRepository.js` | Mới | `findById`, `findForUpdate` (kèm cờ `expired` tính trong CSDL), `markAccepted`, `markExpired` (có điều kiện `status = 'pending'`), `listForPatient` |
| `src/repositories/vacancyRepository.js` | Mới | `findForUpdate`, `close` |
| `src/repositories/waitlistRepository.js` | Mới | `markFulfilled` |
| `src/repositories/notificationRepository.js` | Mới | `create` |
| `src/services/offerService.js` | Mới | `acceptOffer({ offerId, patientId, type })`, `listMyOffers({ patientId })` |
| `src/routes/waitlist.routes.js` | Mới | `POST /api/offers/:id/accept`, `GET /api/my-offers` (patient) |
| `src/middleware/featureErrorHandler.js` | Mới | Xử lý lỗi riêng cho API mới |
| `src/errors.js` | Mở rộng | Cờ `isAppError` cho lỗi nghiệp vụ |
| `src/db/pool.js` | Sửa | Cổng mặc định 15432 |
| `server.js` | Mở rộng | Gắn router và bộ xử lý lỗi mới, trước handler 404 |
| `package.json` | Sửa script | `test` tuần tự; thêm `test:coverage`, `demo:offer` |
| `docker-compose.yml` | Sửa | Cổng máy thật 15432 |
| `public/index.html`, `public/js/main.js`, `public/js/state.js`, `public/js/ui.js`, `public/js/views/patient.js`, `public/styles.css` | Mở rộng | Khu "Đề xuất cho tôi" |
| `scripts/demo-offer.js` | Mới | Tạo đề xuất demo |
| `tests/waitlist.test.js`, `tests/waitlist.unit.test.js` | Mới | 36 test tích hợp, 18 test đơn vị |
| `README.md`, `MEDBOOK.md`, `doc/data-model.md`, `doc/backend-flows.md` | Mở rộng | API mới, bảng mới, luồng mới, cách chạy demo |

Tổng hợp số liệu: `change-summary.md`.

## 6. Business Rules đã hiện thực

| BR | Vị trí |
| --- | --- |
| BR-04 (hạn X) | `offerRepository.findForUpdate`: `expires_at <= now()`; `offerService.acceptOffer` nhánh hết hạn |
| BR-06, BR-E03 | Khóa slot, kiểm `available`; bắt lỗi `23505` của `one_active_appointment_per_slot` |
| BR-11 (X = 15 phút) | `scripts/demo-offer.js` tạo đề xuất hạn 15 phút (giá trị thật do T4 đặt) |
| BR-15 | Slot giữ `available` khi đề xuất đang chờ; chỉ chuyển `booked` lúc nhận |
| BR-17, BR-E02 | `appointmentRepository.hasOverlappingActive` |
| BR-19 | Không đụng lịch khác của bệnh nhân |
| BR-20 | `notificationRepository.create`, `recipientRole: 'staff'`, kind `offer_accepted` |
| BR-23 | So `slot.date`, `slot.start_time`, `slot.end_time` với ảnh chụp `slot_date`, `slot_start`, `slot_end` |
| BR-24 | Response API-05 là lịch hẹn, không có mức ưu tiên; `offerRepository.listForPatient` chỉ chọn cột được phép; thông báo không có mức ưu tiên |
| BR-25 (múi giờ) | Giao diện hiển thị hạn trả lời theo `Asia/Ho_Chi_Minh`; so hạn trong CSDL bằng `timestamptz` |
| BR-27 | `normalizeType`: thiếu thì `in_person`, sai thì 400; giao diện chọn sẵn "Khám trực tiếp" |
| BR-28 | `waitlistRepository.markFulfilled` |
| BR-E08 | `slotRepository.updateStatus`, `appointmentRepository.create` |
| BR-E09 | `preview.patientId !== patientId` → 403 ở service; API-04 lọc theo `patient_id` của người gọi |

## 7. Giả định

Toàn bộ giả định đã được Developer xác nhận, ghi ở `development-context.md` mục 9 (Q-T1 đến Q-T10). Giả định chính:
- Câu chữ lỗi chưa có trong spec do nhóm đặt theo văn phong hiện có (Q-T1).
- Thêm cột `slot_end` vào `slot_offers`, lệch so với Blueprint ENT-03 (Q-T6); cần báo lại cho Architect.
- Làm thêm API-04 phía bệnh nhân và nút Nhận để kiểm thử được trên giao diện (Q-T8).

## 8. Những nội dung còn lại cần thực hiện

| Nội dung | Task |
| --- | --- |
| Ghi lần trống khi hủy lịch hoặc mở lại slot | T2 |
| Staff thêm và xem danh sách chờ (API-01, API-02) | T3 |
| Offer Engine: chọn ứng viên, tạo đề xuất | T4 |
| Từ chối (API-06), hết hạn tự động và mời người kế tiếp | T6 |
| Staff xem đề xuất (API-03), thông báo (API-07) | T7 (phần còn lại) |
| Khởi động engine theo chu kỳ | T8 |
| Nút Từ chối trên giao diện bệnh nhân | T9 (phần còn lại) |
| Giao diện nhân viên | T10 |
| Cập nhật Blueprint ENT-03 (cột `slot_end`) | Báo lại cho Architect |

Hệ quả: khi chạy ứng dụng, đề xuất chưa tự sinh ra khi hủy lịch. Dùng `npm run demo:offer` để có đề xuất chạy thử.
