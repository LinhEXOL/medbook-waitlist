# Coding Log: CT-02 "Tự động đề xuất khi slot trống"

WB-3, Activity 1, Bước 2 (AI-Assisted Coding). Đầu vào: `development-context.md`, mã nguồn hiện có, coding standards (nguyên tắc I..VIII). Nhánh `feature/waitlist`, so với `main`.

## 1. Coding task đã thực hiện

CT-02 "Tự động đề xuất khi slot trống" kèm phần tối thiểu của CT-01 (tạo, xem mục chờ), CT-03 (xem, chấp nhận, từ chối đề xuất), CT-04 (hết hạn) và CT-05 (nhãn slot đang giữ, thu hồi khi sửa slot). Hiện thực trong 3 đợt, mỗi đợt dừng để rà soát.

## 2. Tóm tắt trước khi sinh mã

### Thành phần thay đổi hoặc tái sử dụng

| Loại | Thành phần |
|---|---|
| Tái sử dụng | `db/pool.js`, `errors.js` (`httpError`), `utils/validate.js`, `demoAuth`, `requireRole`, `appointmentRepository.create / findDetailedById`, `slotRepository.updateStatus / findDetailedById`, HT-API-02 (danh sách user), `public/js/api.js` |
| Mở rộng | `appointmentService.cancelAppointment` (ghi lần trống), `slotService.createSlot / updateSlot` (giao dịch, BR-34), `slotRepository`, `appointmentRepository`, `userRepository`, `migrate.js`, `seed.js`, `server.js`, UI `index.html`, `main.js`, `state.js`, `ui.js`, `views/staff.js`, `views/patient.js` |
| Mới | `config/waitlist.js`, `repositories/{vacancy,waitlist,offer}Repository.js`, `services/{offer,waitlist}Service.js`, `routes/{waitlist,offers}.routes.js`, `middleware/featureErrorHandler.js`, `utils/statusFilter.js`, `worker.js`, `views/waitlist.js` |

### Chiến lược hiện thực (trình bày trước khi sinh mã)

| Câu hỏi | Quyết định | Nguồn |
|---|---|---|
| Offer Engine được gọi ở đâu? | Không gọi đồng bộ từ service cũ. Service cũ chỉ ghi "lần trống" (outbox) trong giao dịch gốc; `worker.tick()` (mỗi 10 giây, trong tiến trình web) gọi `offerService.processOpenVacancies()`. Từ chối gọi lại `processVacancy` ngay sau commit để mời người kế tiếp không phải chờ chu kỳ | AD ADR-008, ADR-009, D-3 |
| Giao dịch và khóa | Mỗi lần trống xử lý trong một giao dịch; thứ tự khóa: lịch → slot → đề xuất → mục chờ → lần trống; slot khóa `for update skip locked` trong vòng xử lý; mục chờ chọn `for update of w skip locked`; mọi chuyển trạng thái `update ... where status = '...' returning` | AD D-9, AB 3.4, nguyên tắc V |
| Sweeper | `tick()` = T1 (`expireDueOffers`, mỗi đề xuất một giao dịch) + T3 (`processOpenVacancies`). Cờ chống chạy chồng, `try/catch`, `setInterval(...).unref()`. Chu kỳ `WAITLIST_TICK_SECONDS` (1..59, mặc định 10). Test gọi `tick()` trực tiếp, không qua `start()` | AD D-5, D-6, D-11 |
| Lỗi | Router mới có `featureErrorHandler`: lỗi có `statusCode` giữ nguyên; `23505` → 409 "Dữ liệu vừa được thay đổi bởi thao tác khác, vui lòng thử lại"; còn lại → 500 "Lỗi hệ thống, vui lòng thử lại" | AD D-7 |
| Hết hạn khi có phản hồi trước khi T1 chạy | Chấp nhận / từ chối so `expires_at < now()` và trả 409 "Đề xuất đã hết hạn"; không tự xử lý hết hạn trong request (để T1 làm) | RQ BR-23, Q34 |


### Giả định cần Human xác nhận

Tham số 30 phút / 3 giờ / 5 lượt / 3 lần không phản hồi (Q13, Q15, Q43, CX-14); "Đề xuất đã hết hạn" trả 409 (CX-04); từ chối mời người kế tiếp ngay sau commit thay vì chờ chu kỳ (AI đề xuất để đạt BR-41 "trong 1 phút"). Nhóm đã xác nhận các giả định này.

## 3. Các file đã thay đổi

Xem bảng ở từng đợt bên dưới và `git diff --stat main..feature/waitlist`. Tổng (mã nguồn, giao diện, test): 13 file mới, 16 file sửa; `docker-compose.yml`, dependencies, `tests/api.test.js`, 3 route cũ không đổi; `package.json` chỉ đổi script `test`.

## 4. Business Rules đã hiện thực

BR-14, 15, 16 (một phần: chỉ gán khi tạo), 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 29, 30, 31, 32, 34, 35, 36 (một phần: lịch sử khi tạo), 37, 38, 39, 40, 41, 42, 44. Chưa hiện thực: BR-13, 27 (thu hồi bởi staff, hủy mục chờ), 28 (pha T2), 33, 43 (chính sách lưu trữ, không cần code).

## 5. Những nội dung còn lại cần thực hiện

N-07 thu hồi đề xuất bởi staff (CT-05), CT-06 "Hủy do bác sĩ / bệnh viện", CT-07 (sửa ưu tiên, hủy mục chờ, mục chờ của tôi), CT-08 (kết quả lần trống N-08, pha T2); ghi ADR-008..011 vào `doc/adr/`, cập nhật `doc/data-model.md`, `MEDBOOK.md`; các TECH DEBT ở `review-report.md`.

---

## Nhật ký chi tiết theo đợt

Môi trường chạy: PostgreSQL 16 cục bộ (múi giờ CSDL đặt `UTC` giống `docker compose`), Node.js 22. Sandbox không truy cập được npm registry nên `express` và `pg` được thay bằng shim tối thiểu chỉ dùng để chạy test (`NODE_PATH`, ngoài repo, không commit). Trước mọi thay đổi: 14 test cũ chạy với shim đều pass (baseline). **Nhóm phải chạy lại `npm ci && npm test` trên máy thật** (xem `dev-handoff.md`).

### Đợt 1: nền dữ liệu và Offer Engine

Commit `feat(waitlist): batch 1 - migration, repositories, offer engine, cancel hook`.

**AI đã sinh:**

| Hạng mục | Nội dung | File |
|---|---|---|
| Migration | 4 bảng mới, 10 chỉ mục, 3 chỉ mục hiệu năng trên bảng cũ; chỉ `create ... if not exists` | `src/db/migrate.js` |
| Cấu hình | Đọc 9 tham số env + hằng số BR-25; kiểm chu kỳ < 60 giây | `src/config/waitlist.js` (mới) |
| Lần trống | `openVacancy` (`on conflict ... do nothing`, lỗi CSDL thành 500 tiếng Việt), `listUnconsidered`, `lockById`, `close`, `recordFailure` | `src/repositories/vacancyRepository.js` (mới) |
| Mục chờ | Tạo / liệt kê mục chờ, `findBestCandidate` (SQL Blueprint 5.3, `for update of w skip locked`), các chuyển trạng thái có điều kiện | `src/repositories/waitlistRepository.js` (mới) |
| Đề xuất | Tạo đề xuất kèm ảnh chụp ngày giờ và `expires_at`, khóa, chuyển trạng thái `where status = 'pending'`, DTO bệnh nhân / staff | `src/repositories/offerRepository.js` (mới) |
| Offer Engine | `processVacancy`, `processOpenVacancies`, xử lý lỗi lặp lại (D-8) | `src/services/offerService.js` (mới) |
| Hook hủy lịch | `cancelAppointment` ghi lần trống trong cùng giao dịch | `src/services/appointmentService.js` (+4 dòng) |
| | `findForUpdateDetailed`, `insertSlot`, `updateSlotTx`; `countActiveBySlot(slotId, client?)`, `hasOverlappingActive`; `findPatientAccount`; seed bỏ qua slot có lần trống mở | `slotRepository.js`, `appointmentRepository.js`, `userRepository.js`, `seed.js` |

**Developer phát hiện khi rà soát:**

1. `git diff --stat` cho thấy `appointmentService.js` đổi 180 dòng dù chỉ thêm 4 dòng. Nguyên nhân gốc: file gốc dùng CRLF, công cụ sửa đã ghi lại toàn bộ file với LF. Đã yêu cầu khôi phục CRLF cho mọi file vốn CRLF ở `main` (file mới giữ LF); diff còn đúng phần thay đổi.
2. `slotRepository.findForUpdate` cũ chỉ trả `id, status`, không đủ cho BR-21 (giờ còn lại), BR-34 (ảnh chụp ngày giờ), BR-42. Giữ hàm cũ (nguyên tắc I), thêm `findForUpdateDetailed`, tính giờ còn lại trong SQL theo `Asia/Ho_Chi_Minh` (BR-32, HT-GAP-23).

**Kiểm chứng:** script thử: hủy lịch ở slot ngày +2 → `processOpenVacancies()` tạo đề xuất cho bệnh nhân mức 1 (không phải mức 3 vào trước), slot chuyển `booked`, mục chờ `offered`. `npm test`: 14/14 pass.

### Đợt 2: phản hồi của bệnh nhân, hết hạn, sửa slot

Commit `feat(waitlist): batch 2 - accept/decline, expiry, slot hooks in transactions`.

**AI đã sinh:** `acceptOffer` (thứ tự 404 → 403 → 400 → 409 trong giao dịch; kiểm BR-34 ảnh chụp; trùng giờ thì `declined/conflict` và mời người kế tiếp), `declineOffer` (mời người kế tiếp ngay sau commit), `expireDueOffers` (mỗi đề xuất một giao dịch, đếm chuỗi không phản hồi), `listMyOffers`, `listOffersForStaff`; `slotService.createSlot` và `updateSlot` đưa vào giao dịch có khóa dòng, thu hồi đề xuất khi sửa slot đang có lần trống mở, ghi lần trống khi slot chuyển `booked → available`; `src/utils/statusFilter.js`.

**Developer phát hiện khi rà soát:**

1. Bản đầu đặt `parseStatuses` trong `offerService` và export để `waitlistService` dùng: vi phạm nguyên tắc III (service gọi service). Đã chuyển sang `src/utils/statusFilter.js`.
2. Kịch bản thử "từ chối → hết hạn → staff chặn rồi mở lại slot → có đề xuất mới" thất bại (không có đề xuất). Phân tích: hai bệnh nhân duy nhất đã từ chối / bỏ lỡ chính slot đó nên bị loại vĩnh viễn theo BR-18. Đây là lỗi kịch bản, không phải lỗi code; thêm một bệnh nhân khác vào kịch bản thì đúng như kỳ vọng.
3. Kiểm thứ tự lỗi của `PUT /api/slots/:id` sau khi đưa vào giao dịch: 400 (trạng thái sai) → 409 (mở lại slot có lịch) → 404 (không thấy) như cũ; không sửa lỗi HT-GAP-07 (`id` trong body ghi đè) vì nằm ở route cũ (nguyên tắc I).

**Kiểm chứng:** script thử: từ chối → người kế tiếp được mời ngay; sai chủ sở hữu 403; chấp nhận sau hạn 409 "Đề xuất đã hết hạn"; `expireDueOffers()` = 1; lần trống đóng `unfilled_no_candidate`, slot về `available`; chấp nhận thành công tạo lịch `booked` hình thức `online`, lần trống `filled`; chấp nhận lần hai 409. `npm test`: 14/14 pass.

### Đợt 3: vòng xử lý, API, UI

Commit `feat(waitlist): batch 3 - worker, new endpoints, feature error handler, minimal UI`.

**AI đã sinh:** `src/worker.js` (`tick` = T1 + T3, cờ chống chạy chồng, `start` chạy ngay một chu kỳ rồi `setInterval(...).unref()`, `stop`); `featureErrorHandler` + `markFeature`; `waitlistService` (N-01, N-02); `waitlist.routes.js` (N-01, N-02), `offers.routes.js` (N-06, N-09, N-10, N-11); `server.js` mount 2 router sau router cũ, trước handler 404, `worker.start()` trong `start()`; UI: `index.html` (panel "Đề xuất lịch khám" cho bệnh nhân; "Danh sách chờ", "Đề xuất" cho staff), `views/waitlist.js` (mới), `views/patient.js` (thẻ đề xuất có đếm ngược, Chấp nhận / Từ chối), `views/staff.js` (nhãn "Đang giữ cho đề xuất", ẩn Chặn / Mở lại), `ui.js`, `state.js`, `main.js`, `styles.css`.

**Developer phát hiện khi rà soát:**

1. Middleware lỗi gắn vào router mới có nguy cơ xử lý cả lỗi không thuộc chức năng mới. Thêm `markFeature` để handler chỉ xử lý request của route mới, lỗi khác chuyển tiếp cho bộ xử lý toàn cục (nguyên tắc I, D-7).
2. `worker.start()` chỉ gọi trong `start()` của `server.js`, không gọi khi test `require("../server")`; test gọi `worker.tick()` trực tiếp (D-11).

**Kiểm chứng:** chạy `node server.js` với `WAITLIST_TICK_SECONDS=2`, gọi bằng curl: N-01 tạo mục chờ 201; tạo trùng 409; thiếu trường 400 "Thiếu specializationId"; bệnh nhân gọi N-02 403; `POST /api/slots` 201 như cũ và sau 2 giây bệnh nhân thấy đề xuất ở N-09; bệnh nhân khác chấp nhận 403; hình thức sai 400; chấp nhận 200; `status=bad` 400. Log khởi động có dòng "Vòng xử lý danh sách chờ chạy mỗi 2 giây". `npm test`: 14/14 pass. UI chưa được bấm thử bằng trình duyệt (chỉ kiểm cú pháp module).

### Chạy test và nguyên nhân gốc rễ

- Sau khi thêm `tests/waitlist.test.js`, `node --test tests/*.test.js` (2 file chạy song song) pass 6/6 lần chạy liên tiếp trong sandbox; **chưa tái hiện** được deadlock mà hướng dẫn cảnh báo.
- Phân tích từ code: cả hai file đều `migrateAndSeed({ reset: true })` (lệnh `truncate ... cascade`) trong `beforeEach` trên cùng một `DATABASE_URL`; khi hai tiến trình chạy song song, một file có thể xóa dữ liệu (hoặc chờ khóa `ACCESS EXCLUSIVE` của `truncate`) trong khi file kia đang ở giữa test. Kết quả phụ thuộc thời gian chạy nên có thể chỉ xuất hiện trên máy chậm hơn hoặc với driver `pg` thật.
- Sửa tận gốc: script `test` trong `package.json` thành `node --test --test-concurrency=1 tests/*.test.js` (chạy tuần tự từng file). Không xóa test, không nới assertion, không sửa `tests/api.test.js`. Không thêm dependency (nguyên tắc II).

### Unit test

Thêm `tests/waitlist.test.js` (23 test, chi tiết ở `unit-test-report.md`). Kết quả trước review: 37/37 pass (14 cũ + 23 mới), coverage dòng 91,05%. Sau review: 40/40 (xem mục dưới).

### Sửa sau code review

Nguồn: `review-report.md` (12 issue CR-01..CR-12, reviewer là agent AI độc lập). Quyết định Accept / Defer do AI đề xuất, nhóm đã xác nhận.

| Issue | Lỗi thật đã tái hiện | Sửa | Test mới |
|---|---|---|---|
| CR-01 | Đổi giờ slot đang giữ: đề xuất bị thu hồi nhưng slot kẹt `booked`, không lịch, không lần trống (đặt thường nhận 409 mãi) | `updateSlot` trả slot về `available` khi chỉ đổi giờ slot đang giữ (Q51) | AC-11.11 (b) |
| CR-02 | "Chặn giờ" slot đang giữ trả 200 nhưng đề xuất vẫn chờ; khi lần trống kết thúc, slot bị trả về `available`, mất thao tác chặn | `status = booked` trên slot có lần trống mở thu hồi đề xuất và đóng lần trống | BR-34 chặn giờ |
| CR-04 | Test AC-05.12 tưởng kiểm hai `tick()` song song nhưng lần hai bị cờ chống chạy chồng bỏ qua | Sửa mô tả; thêm test 403 khi từ chối đề xuất của người khác | BR-31 decline 403 |
| CR-10 | `?date=2026-13-45` trả 500 thay vì 400 | `isValidIsoDate` trong `src/utils/statusFilter.js` | assert trong AC-05.1 |

Bài học: hai lỗi Major (CR-01, CR-02) không bị 37 test phát hiện vì test chỉ đi nhánh "mở lại slot" của BR-34; review đọc code tìm ra nhánh "đổi giờ" và "chặn giờ". Kết quả sau sửa: `npm test` 40/40 pass.

## Human review (Human điền)

- Coding task đã được hiện thực đầy đủ chưa? Đạt. CT-02 đầy đủ, kèm phần tối thiểu của CT-01, 03, 04, 05.
- AI có tái sử dụng đúng các thành phần hiện có không? Đạt. Dùng lại pool, demoAuth, requireRole, httpError, slotRepository; không sửa API cũ.
- Business Rules và Acceptance Criteria đã được hiện thực đúng chưa? Đạt, trừ mâu thuẫn tài liệu CR-03 (nhóm quyết giữ theo BR-37).
- AI có đưa ra giả định hoặc thay đổi nào ngoài Development Context không? Có 2 điểm: đổi script `test` trong `package.json` và mời người kế tiếp ngay khi bệnh nhân từ chối. Nhóm chấp nhận cả hai.
- Mã nguồn đã sẵn sàng để chuyển sang Unit Testing chưa? Sẵn sàng.
