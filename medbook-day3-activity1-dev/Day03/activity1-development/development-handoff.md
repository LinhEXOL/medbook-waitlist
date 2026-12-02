# Development Handoff: CT-02 "Tự động đề xuất khi slot trống"

WB-3, Activity 1, Bước 5 (Development Quality Gate). Vai trò AI: Technical Lead, tổng hợp bằng chứng và **đề xuất**; Human quyết định cuối cùng.

**Đầu vào:** `task-plan.md` (Task Plan), `development-context.md`, mã nguồn + `coding-log.md`, `tests/waitlist.test.js` + `unit-test-report.md`, `review-report.md`. Tài liệu bổ sung cho QA: `api-specification.md`.

**Bằng chứng mới nhất** (chạy lại ngay trước khi viết tài liệu này): `npm test` (`node --test --test-concurrency=1 tests/*.test.js`) **40/40 pass**; coverage dòng 91,28%, nhánh 81,40%. Môi trường: sandbox, `express` và `pg` thay bằng shim tối thiểu vì không truy cập được npm registry; `npm run lint` không chạy được (không cài được ESLint).

## 1. Coding task đã thực hiện

CT-02 "Tự động đề xuất khi slot trống" (US-05), kèm phần tối thiểu của CT-01 (US-01, 02), CT-03 (US-10, 11, 12), CT-04 (US-06), CT-05 (US-07, US-18; BR-34). Không làm: N-07 thu hồi bởi staff, CT-06, CT-07, CT-08.

## 2. Các thành phần chính đã thay đổi

| Loại | Thành phần |
|---|---|
| Mới (13 file) | `src/config/waitlist.js`, `src/repositories/{vacancy,waitlist,offer}Repository.js`, `src/services/{offer,waitlist}Service.js`, `src/routes/{waitlist,offers}.routes.js`, `src/middleware/featureErrorHandler.js`, `src/utils/statusFilter.js`, `src/worker.js`, `public/js/views/waitlist.js`, `tests/waitlist.test.js` |
| Sửa (16 file) | `server.js`, `package.json` (chỉ script `test`), `src/db/migrate.js`, `src/db/seed.js`, `src/services/appointmentService.js` (+4 dòng), `src/services/slotService.js`, `src/repositories/{slot,appointment,user}Repository.js`, `public/index.html`, `public/styles.css`, `public/js/{main,state,ui}.js`, `public/js/views/{patient,staff}.js` |
| Không đổi | `docker-compose.yml`, dependencies, `tests/api.test.js`, 3 file route cũ, bộ xử lý lỗi toàn cục |
| CSDL | 4 bảng mới (`waitlist_entries`, `waitlist_priority_history`, `slot_vacancies`, `slot_offers`), không đổi cột / CHECK bảng cũ |
| API | 6 endpoint mới (N-01, N-02, N-06, N-09, N-10, N-11); 16 endpoint cũ giữ hợp đồng, HT-API-10, 11, 16 đổi hành vi nội bộ (xem `api-specification.md`) |

## 3. Business Rules và Acceptance Criteria đã hiện thực

- BR: 14, 15, 16 (gán khi tạo), 17..26, 29..32, 34, 35, 36 (lịch sử khi tạo), 37..42, 44.
- AC có test: AC-05.1, 05.2, 05.3, 05.4 (một phần), 05.5..05.8, 05.10..05.12; AC-11.1..11.5, 11.7..11.11; AC-06.1, 06.3..06.5, 06.7..06.10.
- AC chưa có test: AC-05.9, AC-11.6, AC-11.12, AC-06.2, AC-09.x (ngoài phạm vi); AC-06.6 (cùng nhánh code với AC-05.5 nhưng chưa có test riêng).

## 4. Đánh giá Quality Gate (AI)

| # | Tiêu chí | Đánh giá | Bằng chứng |
|---|---|---|---|
| 1 | Coding task được thực hiện đúng phạm vi | **Đạt** | `task-plan.md` mục 3 nêu rõ phạm vi kèm theo; `git diff --stat main..feature/waitlist` chỉ chạm các file trong `development-context.md` mục 3; không có thay đổi ngoài phạm vi trừ script `test` (ghi trong `coding-log.md`) |
| 2 | Business Rules và Acceptance Criteria liên quan đã được hiện thực | **Đạt** | Mục 3 ở trên; bảng AC → test trong `unit-test-report.md` mục 4; các AC thiếu đều thuộc phần ngoài phạm vi hoặc đã ghi nhận |
| 3 | Unit Tests đã được thực thi và đạt yêu cầu | **Đạt** (có điều kiện môi trường) | 40/40 pass (14 test cũ không sửa + 26 test mới, gồm 6 test đồng thời); coverage 91,28%. Điều kiện: chạy bằng shim, chưa chạy với `express` / `pg` thật |
| 4 | Code Review đã hoàn thành | **Đạt** | `review-report.md`: 12 issue (4 Major, 8 Minor), có quyết định cho từng issue, chạy lại test sau khi sửa |
| 5 | Không còn Critical Issue chưa được xử lý | **Đạt** | Không có issue Critical. 4 issue Major: CR-01, CR-02, CR-04 (1) đã sửa có test chứng minh; CR-03 là mâu thuẫn tài liệu về thông báo lỗi, nhóm quyết giữ theo BR-37 |
| 6 | Các hạn chế, giả định và rủi ro còn lại đã được ghi nhận | **Đạt** | Mục 5, 6 dưới đây; `development-context.md` mục 7; `review-report.md` mục 9 |

### Tóm tắt những gì đã hoàn thành

Luồng P1 hoạt động từ đầu đến cuối: staff thêm bệnh nhân vào danh sách chờ → slot trống (hủy lịch, mở lại slot, thêm slot) → trong tối đa một chu kỳ (10 giây) hệ thống chọn đúng người theo ưu tiên, giữ chỗ, tạo đề xuất hạn 30 phút → bệnh nhân thấy thẻ đề xuất có đếm ngược, chấp nhận (tạo lịch) hoặc từ chối (mời ngay người kế tiếp) → hết hạn thì mời người kế tiếp; staff thấy đề xuất và nhãn slot đang giữ.

### Rủi ro và vấn đề còn tồn tại

| Mã | Mô tả | Ảnh hưởng cho QA |
|---|---|---|
| ENV | Test chạy bằng shim; lint chưa chạy; repo `session_3_activity_1` không có `.eslintrc.json` (repo gốc có) | Phải chạy lại `npm ci && npm test && npm run lint` trên máy thật trước khi kiểm thử |
| CR-03 | Chấp nhận đề xuất đã bị thu hồi trả "Đề xuất không còn chờ phản hồi" (BR-37), AC-11.6 / AC-11.11 ghi "Khung giờ không còn khả dụng" | Kiểm thông báo theo quyết định của nhóm |
| CR-05 | Luồng đặt thường (HT-API-12) vẫn cho đặt trùng giờ (HT-GAP-03); chen đúng lúc chấp nhận thì bệnh nhân có thể có 2 lịch trùng giờ | Rủi ro đã chấp nhận cho v1 (R-12) |
| CR-06 | Từ chối / hết hạn khi vòng xử lý tắt: slot giữ `booked` không lịch cho tới khi vòng chạy lại | Không tắt `WAITLIST_WORKER_ENABLED` khi test thủ công |
| CR-07 | "Slot sớm hơn trước" (BR-20) chỉ bảo đảm trong lô 20 lần trống mỗi chu kỳ | Chỉ thấy khi > 20 lần trống cùng lúc |
| CR-09 | `cancelAppointment` khóa lịch rồi đổi slot mà không khóa slot trước | Chưa thấy deadlock; nên test tải đồng thời hủy + chấp nhận |
| CR-12 | Đồng hồ đếm ngược theo giờ máy khách | Máy lệch giờ thấy số phút sai; hạn thật do server quyết |
| UI | Giao diện chưa được bấm thử bằng trình duyệt (chỉ kiểm cú pháp và API bằng curl) | QA cần kiểm thủ công theo mục 7 |

### Đề xuất của AI

**PASS – Ready for QA**, với một việc bắt buộc trước khi bàn giao: chạy `npm ci && npm test && npm run lint` trên máy của nhóm (thư viện thật) và xác nhận 40/40 pass, lint sạch. Nếu việc này không đạt thì kết quả chuyển thành **FAIL – Not Ready for QA** và cần: sửa lỗi phát sinh, chạy lại test, cập nhật `unit-test-report.md`, đánh giá lại Quality Gate.

## 5. Hướng dẫn chạy cho QA

```bash
docker compose up db -d
export DATABASE_URL="postgres://medbook:medbook@localhost:55432/medbook"
npm ci && npm run db:migrate && npm run db:seed
npm test                 # 40 test; DỪNG server dev hoặc đặt WAITLIST_WORKER_ENABLED=false nếu dùng chung CSDL
npm start                # http://localhost:4300, log có dòng "[waitlist] Vòng xử lý danh sách chờ chạy mỗi 10 giây"
```

| Biến môi trường mới | Mặc định | Ý nghĩa |
|---|---|---|
| `OFFER_RESPONSE_MINUTES` | 30 | Hạn phản hồi đề xuất (BR-23) |
| `OFFER_MIN_LEAD_HOURS` | 3 | Không đề xuất nếu còn ít hơn N giờ tới giờ khám (BR-21) |
| `OFFER_MAX_PER_VACANCY` | 5 | Số lượt mời tối đa mỗi lần trống (BR-21) |
| `WAITLIST_WORKER_ENABLED` | `true` | Bật / tắt vòng xử lý |
| `WAITLIST_TICK_SECONDS` | 10 | Chu kỳ (1..59) |
| `WAITLIST_VACANCIES_PER_TICK`, `WAITLIST_EXPIRE_BATCH`, `WAITLIST_MAX_ATTEMPTS`, `WAITLIST_STATEMENT_TIMEOUT_MS` | 20, 50, 3, 5000 | Giới hạn mỗi chu kỳ, số lần thử lỗi, timeout câu lệnh |

Mẹo: `OFFER_RESPONSE_MINUTES=2 WAITLIST_TICK_SECONDS=5 npm start` để thấy hết hạn nhanh.

**Thiết lập nhanh "slot trống → đề xuất xuất hiện":**
1. Đăng nhập `mai.staff@medbook.local` (mật khẩu `demo123`) → "Danh sách chờ": thêm **Phạm Thảo Nhi**, chuyên khoa **Tim mạch**, mức **1 · Khẩn**, lý do bất kỳ.
2. "Lịch làm việc": thêm slot cho **BS. Phạm Mạnh Hùng** ngày mai 09:00 đến 09:30 (thêm slot cũng kích hoạt). Hoặc đăng nhập `linh@medbook.local`, đặt một slot Tim mạch ngày mai rồi hủy.
3. Chờ tối đa 10 giây, bấm "Tải lại" ở panel "Đề xuất": thấy đề xuất "Đang chờ phản hồi"; slot có nhãn "Đang giữ cho đề xuất", không có nút Chặn / Mở lại.
4. Đăng nhập `nhi@medbook.local` → "Đề xuất lịch khám": thẻ có đồng hồ đếm ngược → **Chấp nhận** → lịch xuất hiện trong "Lịch của tôi".

Lưu ý: slot hôm nay còn dưới 3 giờ (giờ Việt Nam) sẽ **không** tạo đề xuất (BR-21).

## 6. Khu vực rủi ro cần QA kiểm kỹ

1. Đồng thời: hai tab cùng chấp nhận; chấp nhận chen với đặt thường; nhiều instance server cùng CSDL.
2. Ranh giới thời gian: slot còn đúng khoảng 3 giờ; quanh nửa đêm giờ Việt Nam (server UTC); đề xuất hết hạn đúng lúc bấm Chấp nhận.
3. Sửa slot đang giữ qua `PUT /api/slots/:id` (mở lại, chặn giờ, đổi giờ) và trạng thái slot sau đó.
4. Khởi động lại server giữa chừng: đề xuất và giữ chỗ còn nguyên, lần trống còn mở được xét lại, seed không ghi đè.
5. Phân quyền và dữ liệu nhạy cảm: bệnh nhân thao tác đề xuất của người khác; API bệnh nhân không lộ mức ưu tiên, ghi chú.
6. Hợp đồng 16 endpoint cũ không đổi.

## 7. Kết luận của AI

Bằng chứng hiện có đáp ứng cả 6 tiêu chí; không còn issue Critical; rủi ro lớn nhất là môi trường test (shim) và hai issue thiết kế đã biết (CR-03 tài liệu, CR-05 luồng đặt thường). Đề xuất **PASS – Ready for QA** sau khi nhóm chạy lại test và lint trên máy thật.

## 8. Quyết định cuối cùng của Human

| Nội dung | Giá trị |
|---|---|
| Quyết định | **PASS – Ready for QA** (có điều kiện) |
| Người quyết định | Nhóm |
| Ngày | 2026-12-02 |
| Lý do | 6/6 tiêu chí Đạt; 40/40 unit test pass; các issue Major đã sửa hoặc đã có quyết định; app chạy được và demo trọn luồng. |
| Ngoại lệ được chấp nhận | CR-03 (giữ thông báo theo BR-37), CR-05 theo R-12, các issue TECH DEBT còn lại trong review-report.md |
| Kết quả `npm ci && npm test && npm run lint` trên máy nhóm | App build và chạy được bằng Docker trên máy nhóm. Điều kiện còn lại: chạy `npm test` và `npm run lint` trên máy thật trước khi QA bắt đầu. |

## 9. Development Package

- [task-plan.md](task-plan.md): Bước 0, danh sách coding task, dependency, task được chọn
- [development-context.md](development-context.md): Bước 1, Task Context
- [coding-log.md](coding-log.md): Bước 2, nhật ký coding và sửa sau review
- [unit-test-report.md](unit-test-report.md): Bước 3, kết quả test, AC → test, coverage
- [review-report.md](review-report.md): Bước 4, kết quả code review và quyết định
- [api-specification.md](api-specification.md): bổ sung cho QA
- [Slide-TrinhBay.md](Slide-TrinhBay.md): nội dung trình bày 5 phút
