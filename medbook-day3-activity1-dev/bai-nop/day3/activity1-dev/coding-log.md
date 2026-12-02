# Coding Log: Waiting List (Selected Task T01..T18)

Bước 3 của Activity 1 (Session 3). Mỗi đợt một mục; chỉ ghi những gì thực sự đã xảy ra. Nhánh `feature/waitlist`, so với `main`.

Môi trường chạy: PostgreSQL 16 cục bộ (múi giờ CSDL đặt `UTC` giống `docker compose`), Node.js 22. Sandbox không truy cập được npm registry nên `express` và `pg` được thay bằng shim tối thiểu chỉ dùng để chạy test (`NODE_PATH`, ngoài repo, không commit). Trước mọi thay đổi: 14 test cũ chạy với shim đều pass (baseline). **Nhóm phải chạy lại `npm ci && npm test` trên máy thật** (xem `dev-handoff.md`).

## Batch 1: nền dữ liệu và Offer Engine (T01..T07)

Commit `feat(waitlist): batch 1 - migration, repositories, offer engine, cancel hook`.

**AI đã sinh:**

| Task | Nội dung | File |
|---|---|---|
| T01 | 4 bảng mới, 10 chỉ mục, 3 chỉ mục hiệu năng trên bảng cũ; chỉ `create ... if not exists` | `src/db/migrate.js` |
| T02 | Đọc 9 tham số env + hằng số BR-25; kiểm chu kỳ < 60 giây | `src/config/waitlist.js` (mới) |
| T03 | `openVacancy` (`on conflict ... do nothing`, lỗi CSDL thành 500 tiếng Việt), `listUnconsidered`, `lockById`, `close`, `recordFailure` | `src/repositories/vacancyRepository.js` (mới) |
| T04 | Tạo / liệt kê mục chờ, `findBestCandidate` (SQL Blueprint 5.3, `for update of w skip locked`), các chuyển trạng thái có điều kiện | `src/repositories/waitlistRepository.js` (mới) |
| T05 | Tạo đề xuất kèm ảnh chụp ngày giờ và `expires_at`, khóa, chuyển trạng thái `where status = 'pending'`, DTO bệnh nhân / staff | `src/repositories/offerRepository.js` (mới) |
| T06 | `processVacancy`, `processOpenVacancies`, xử lý lỗi lặp lại (D-8) | `src/services/offerService.js` (mới) |
| T07 | `cancelAppointment` ghi lần trống trong cùng giao dịch | `src/services/appointmentService.js` (+4 dòng) |
| | `findForUpdateDetailed`, `insertSlot`, `updateSlotTx`; `countActiveBySlot(slotId, client?)`, `hasOverlappingActive`; `findPatientAccount`; seed bỏ qua slot có lần trống mở | `slotRepository.js`, `appointmentRepository.js`, `userRepository.js`, `seed.js` |

**Developer phát hiện khi rà soát:**

1. `git diff --stat` cho thấy `appointmentService.js` đổi 180 dòng dù chỉ thêm 4 dòng. Nguyên nhân gốc: file gốc dùng CRLF, công cụ sửa đã ghi lại toàn bộ file với LF. Đã yêu cầu khôi phục CRLF cho mọi file vốn CRLF ở `main` (file mới giữ LF); diff còn đúng phần thay đổi.
2. `slotRepository.findForUpdate` cũ chỉ trả `id, status`, không đủ cho BR-21 (giờ còn lại), BR-34 (ảnh chụp ngày giờ), BR-42. Giữ hàm cũ (nguyên tắc I), thêm `findForUpdateDetailed`, tính giờ còn lại trong SQL theo `Asia/Ho_Chi_Minh` (BR-32, HT-GAP-23).

**Kiểm chứng:** script thử: hủy lịch ở slot ngày +2 → `processOpenVacancies()` tạo đề xuất cho bệnh nhân mức 1 (không phải mức 3 vào trước), slot chuyển `booked`, mục chờ `offered`. `npm test`: 14/14 pass.

## Batch 2: phản hồi của bệnh nhân, hết hạn, sửa slot (T08..T11)

Commit `feat(waitlist): batch 2 - accept/decline, expiry, slot hooks in transactions`.

**AI đã sinh:** `acceptOffer` (thứ tự 404 → 403 → 400 → 409 trong giao dịch; kiểm BR-34 ảnh chụp; trùng giờ thì `declined/conflict` và mời người kế tiếp), `declineOffer` (mời người kế tiếp ngay sau commit), `expireDueOffers` (mỗi đề xuất một giao dịch, đếm chuỗi không phản hồi), `listMyOffers`, `listOffersForStaff`; `slotService.createSlot` và `updateSlot` đưa vào giao dịch có khóa dòng, thu hồi đề xuất khi sửa slot đang có lần trống mở, ghi lần trống khi slot chuyển `booked → available`; `src/utils/statusFilter.js`.

**Developer phát hiện khi rà soát:**

1. Bản đầu đặt `parseStatuses` trong `offerService` và export để `waitlistService` dùng: vi phạm nguyên tắc III (service gọi service). Đã chuyển sang `src/utils/statusFilter.js`.
2. Kịch bản thử "từ chối → hết hạn → staff chặn rồi mở lại slot → có đề xuất mới" thất bại (không có đề xuất). Phân tích: hai bệnh nhân duy nhất đã từ chối / bỏ lỡ chính slot đó nên bị loại vĩnh viễn theo BR-18. Đây là lỗi kịch bản, không phải lỗi code; thêm một bệnh nhân khác vào kịch bản thì đúng như kỳ vọng.
3. Kiểm thứ tự lỗi của `PUT /api/slots/:id` sau khi đưa vào giao dịch: 400 (trạng thái sai) → 409 (mở lại slot có lịch) → 404 (không thấy) như cũ; không sửa lỗi HT-GAP-07 (`id` trong body ghi đè) vì nằm ở route cũ (nguyên tắc I).

**Kiểm chứng:** script thử: từ chối → người kế tiếp được mời ngay; sai chủ sở hữu 403; chấp nhận sau hạn 409 "Đề xuất đã hết hạn"; `expireDueOffers()` = 1; lần trống đóng `unfilled_no_candidate`, slot về `available`; chấp nhận thành công tạo lịch `booked` hình thức `online`, lần trống `filled`; chấp nhận lần hai 409. `npm test`: 14/14 pass.

## Batch 3: vòng xử lý, API, UI (T12..T17)

Commit `feat(waitlist): batch 3 - worker, new endpoints, feature error handler, minimal UI`.

**AI đã sinh:** `src/worker.js` (`tick` = T1 + T3, cờ chống chạy chồng, `start` chạy ngay một chu kỳ rồi `setInterval(...).unref()`, `stop`); `featureErrorHandler` + `markFeature`; `waitlistService` (N-01, N-02); `waitlist.routes.js` (N-01, N-02), `offers.routes.js` (N-06, N-09, N-10, N-11); `server.js` mount 2 router sau router cũ, trước handler 404, `worker.start()` trong `start()`; UI: `index.html` (panel "Đề xuất lịch khám" cho bệnh nhân; "Danh sách chờ", "Đề xuất" cho staff), `views/waitlist.js` (mới), `views/patient.js` (thẻ đề xuất có đếm ngược, Chấp nhận / Từ chối), `views/staff.js` (nhãn "Đang giữ cho đề xuất", ẩn Chặn / Mở lại), `ui.js`, `state.js`, `main.js`, `styles.css`.

**Developer phát hiện khi rà soát:**

1. Middleware lỗi gắn vào router mới có nguy cơ xử lý cả lỗi không thuộc chức năng mới. Thêm `markFeature` để handler chỉ xử lý request của route mới, lỗi khác chuyển tiếp cho bộ xử lý toàn cục (nguyên tắc I, D-7).
2. `worker.start()` chỉ gọi trong `start()` của `server.js`, không gọi khi test `require("../server")`; test gọi `worker.tick()` trực tiếp (D-11).

**Kiểm chứng:** chạy `node server.js` với `WAITLIST_TICK_SECONDS=2`, gọi bằng curl: N-01 tạo mục chờ 201; tạo trùng 409; thiếu trường 400 "Thiếu specializationId"; bệnh nhân gọi N-02 403; `POST /api/slots` 201 như cũ và sau 2 giây bệnh nhân thấy đề xuất ở N-09; bệnh nhân khác chấp nhận 403; hình thức sai 400; chấp nhận 200; `status=bad` 400. Log khởi động có dòng "Vòng xử lý danh sách chờ chạy mỗi 2 giây". `npm test`: 14/14 pass. UI chưa được bấm thử bằng trình duyệt (chỉ kiểm cú pháp module).

## Bước 3.2: chạy test và nguyên nhân gốc rễ

- Sau khi thêm `tests/waitlist.test.js`, `node --test tests/*.test.js` (2 file chạy song song) pass 6/6 lần chạy liên tiếp trong sandbox; **chưa tái hiện** được deadlock mà hướng dẫn cảnh báo.
- Phân tích từ code: cả hai file đều `migrateAndSeed({ reset: true })` (lệnh `truncate ... cascade`) trong `beforeEach` trên cùng một `DATABASE_URL`; khi hai tiến trình chạy song song, một file có thể xóa dữ liệu (hoặc chờ khóa `ACCESS EXCLUSIVE` của `truncate`) trong khi file kia đang ở giữa test. Kết quả phụ thuộc thời gian chạy nên có thể chỉ xuất hiện trên máy chậm hơn hoặc với driver `pg` thật.
- Sửa tận gốc: script `test` trong `package.json` thành `node --test --test-concurrency=1 tests/*.test.js` (chạy tuần tự từng file). Không xóa test, không nới assertion, không sửa `tests/api.test.js`. Không thêm dependency (nguyên tắc II).

## Bước 4: test

Thêm `tests/waitlist.test.js` (23 test, chi tiết ở `unit-test-report.md`). Kết quả trước review: 37/37 pass (14 cũ + 23 mới), coverage dòng 91,05%. Sau review: 40/40 (xem mục dưới).

## Fixes from review (Bước 5.2)

Nguồn: `review-report.md` (12 issue CR-01..CR-12, reviewer là agent AI độc lập). Quyết định Accept / Defer do AI đề xuất theo yêu cầu làm nhanh, chờ nhóm xác nhận.

| Issue | Lỗi thật đã tái hiện | Sửa | Test mới |
|---|---|---|---|
| CR-01 | Đổi giờ slot đang giữ: đề xuất bị thu hồi nhưng slot kẹt `booked`, không lịch, không lần trống (đặt thường nhận 409 mãi) | `updateSlot` trả slot về `available` khi chỉ đổi giờ slot đang giữ (Q51) | AC-11.11 (b) |
| CR-02 | "Chặn giờ" slot đang giữ trả 200 nhưng đề xuất vẫn chờ; khi lần trống kết thúc, slot bị trả về `available`, mất thao tác chặn | `status = booked` trên slot có lần trống mở thu hồi đề xuất và đóng lần trống | BR-34 chặn giờ |
| CR-04 | Test AC-05.12 tưởng kiểm hai `tick()` song song nhưng lần hai bị cờ chống chạy chồng bỏ qua | Sửa mô tả; thêm test 403 khi từ chối đề xuất của người khác | BR-31 decline 403 |
| CR-10 | `?date=2026-13-45` trả 500 thay vì 400 | `isValidIsoDate` trong `src/utils/statusFilter.js` | assert trong AC-05.1 |

Bài học: hai lỗi Major (CR-01, CR-02) không bị 37 test phát hiện vì test chỉ đi nhánh "mở lại slot" của BR-34; review đọc code tìm ra nhánh "đổi giờ" và "chặn giờ". Kết quả sau sửa: `npm test` 40/40 pass.

## Developer decisions (Human điền)

- Batch 1: `[CẦN XÁC NHẬN]`
- Batch 2: `[CẦN XÁC NHẬN]` (đề xuất của AI: chấp nhận A-2 "từ chối mời người kế tiếp ngay")
- Batch 3: `[CẦN XÁC NHẬN]`
- Bước 3.2: `[CẦN XÁC NHẬN]` (đổi script test)
