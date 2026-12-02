# Code Review Report: Luồng P1 đầu cuối của Waiting List

WB-3, Activity 1, Bước 4 (AI-Assisted Code Review). Người review: AI đóng vai Senior Full-Stack Engineer, review độc lập (không phải tác giả code). Báo cáo này không sửa mã nguồn; mọi quyết định sửa thuộc về Human (mục 7).

## 1. Phạm vi và đầu vào review

| Nội dung | Chi tiết |
|---|---|
| Mã được review | Nhánh `feature/waitlist` so với `main`, thư mục `medbook-day3-activity1-dev/`, không gồm `bai-nop/`. Diff xuất sẵn `feature.diff` (29 file, +2442 / -31) tương ứng commit `99fb581`. Trong lúc review, nhánh có thêm commit `12c9fd0` (chỉ thêm 5 test vào `tests/waitlist.test.js`); báo cáo đọc mã tại HEAD `12c9fd0`, số dòng lấy từ HEAD |
| File chính | `src/services/offerService.js`, `slotService.js`, `appointmentService.js`, `waitlistService.js`; `src/repositories/offerRepository.js`, `vacancyRepository.js`, `waitlistRepository.js`, `slotRepository.js`, `appointmentRepository.js`; `src/worker.js`, `src/config/waitlist.js`, `src/middleware/featureErrorHandler.js`, `src/routes/offers.routes.js`, `waitlist.routes.js`, `src/db/migrate.js`, `seed.js`, `server.js`; `public/js/views/waitlist.js`, `patient.js`, `staff.js`; `tests/waitlist.test.js` |
| Development Context | `Day03/activity1-development/development-context.md`, `task-plan.md`, `coding-log.md` |
| Business Rules / AC | `bai-nop/day2/activity1-requirement/BusinessRules.md` (BR-14..BR-44, Q32, Q39, Q42, Q51), `AcceptanceCriteria.md` (AC-11.6, AC-11.11) |
| Kiến trúc | `bai-nop/day2/activity2-architecture/ArchitectureBlueprint.md` mục 3.4, 4, 5; D-3..D-11 qua `development-context.md` |
| Nguyên tắc | `context/boi-canh-chung/10-nguyen-tac-va-rang-buoc.md` (I..VIII), `08-khoang-trong.md` (HT-GAP-03, 10, 23) |
| Kết quả test | Tại `99fb581`: 32/32 pass, coverage dòng 88,95% (số liệu do tác giả cung cấp). Reviewer chạy lại tại HEAD `12c9fd0`: 37/37 pass (14 cũ + 23 mới), chạy bằng shim `express` / `pg` trong sandbox (shim không thuộc phạm vi review) |
| Cách kiểm chứng | (a) đọc code từng dòng; (b) chạy bộ test; (c) script thử tạm ở `/tmp/crprobe/` gọi trực tiếp service trên PostgreSQL thật (P1..P4 ở bảng issue). Không sửa file nào trong repo |

## 2. Code Quality Report (tóm tắt)

| Khía cạnh | Đánh giá | Ghi chú ngắn |
|---|---|---|
| Functional correctness | Khá, có lỗ hổng ở biên | Luồng chính (hủy lịch, tạo đề xuất, chấp nhận, từ chối, hết hạn, 5 lượt) đúng và có test. Sai ở nhánh staff sửa slot đang giữ (CR-01, CR-02) |
| Business rule compliance | Phần lớn đạt | BR-17..BR-26, BR-37, BR-39, BR-40, BR-42 hiện thực đúng chỗ, có chú thích mã BR. Lệch: BR-34 nhánh đổi giờ, Q51 trạng thái slot, AC-11.11 thông báo lỗi (CR-03) |
| Nhất quán thành phần | Tốt | Thứ tự khóa slot -> đề xuất -> mục chờ -> lần trống nhất quán ở 6 giao dịch mới; service không gọi service khác (slotService thu hồi đề xuất qua repository) |
| Maintainability | Khá | Đặt tên rõ, chú thích BR đầy đủ, tuân quy ước (CommonJS, `httpError`, `client` tham số đầu, giữ CRLF). Trùng lặp helper giao dịch và nguồn múi giờ (CR-08, CR-11) |
| Reliability | Khá | Outbox `slot_vacancies`, `skip locked`, cập nhật có điều kiện, D-8 đóng lần trống lỗi lặp. Phụ thuộc hoàn toàn vào worker để giải phóng slot sau hết hạn (CR-06) |
| Security | Tốt | Không thấy SQL injection; kiểm sở hữu ở service (404 rồi 403); DTO bệnh nhân không lộ ưu tiên / ghi chú; UI escape toàn bộ dữ liệu động |
| Performance | Chấp nhận được ở quy mô demo | Có chỉ mục cho truy vấn chọn ứng viên, hàng đợi và hết hạn; lô giới hạn 20 / 50. Ưu tiên "slot sớm hơn" chỉ trong lô (CR-07) |
| Unit test | Khá | 23 test theo AC, có test đồng thời thật cho accept, đặt thường chen, hết hạn kép. Thiếu test BR-34 (b) đúng chỗ có lỗi; một test đồng thời không kiểm được điều nó tuyên bố (CR-04) |

Kết luận tổng: chưa nên merge khi chưa xử lý CR-01, CR-02, CR-03 (Major, sửa nhỏ, ảnh hưởng toàn vẹn trạng thái slot và hợp đồng AC). Không có issue Critical.

## 3. Bảng issue

| ID | Mức độ | Hạng mục | Vị trí | Vấn đề và tác động | Đề xuất | FIX NOW / TECH DEBT + lý do | Decision | Status |
|---|---|---|---|---|---|---|---|---|
| CR-01 | Major | Correctness / Business Rule | `src/services/slotService.js:88-104` | Staff đổi giờ (`PUT /api/slots/:id` chỉ có `startTime` / `endTime`) một slot đang giữ cho đề xuất: `releaseOpenVacancy` thu hồi đề xuất và đóng lần trống, nhưng `slots.status` vẫn `booked`, không có lịch hoạt động, không còn lần trống mở. Không nhánh nào trả slot về `available` (processVacancy chỉ chạy trên lần trống mở). Slot bị "giữ ma" vĩnh viễn: đặt thường nhận 409, worker không bao giờ xét lại; staff chỉ gỡ được nếu tự phát hiện và bấm "Mở lại". Trái Q51 (thu hồi thì slot về `available`). **Kiểm chứng: chạy thử P1**: sau PUT đổi giờ và 2 lần `tick()`: slot `booked`, 0 lịch, lần trống `closed/slot_changed`, đề xuất `revoked`; `bookAppointment` trả 409 "Khung giờ đã được đặt" | Trong `updateSlot`, nếu slot đang giữ (`booked`, 0 lịch hoạt động, có đề xuất bị thu hồi) và request không đặt `status`, thì sau `updateSlotTx` đặt slot về `available` (đúng Q51, không mở lần trống mới theo AC-11.11 (b)). Ghi quyết định vào `coding-log.md` mục cần xác nhận vì BR-34 không nói rõ trạng thái slot sau khi đổi giờ | FIX NOW: mất năng lực khám âm thầm, sửa vài dòng trong giao dịch đã có khóa | Accept (AI đề xuất, chờ nhóm xác nhận) | Fixed: slotService.updateSlot trả slot về available khi chỉ đổi giờ slot đang giữ; test AC-11.11 (b) |
| CR-02 | Major | Correctness | `src/services/slotService.js:88-91`; `public/js/views/staff.js:104-111` | Staff "Chặn giờ" (`PUT status=booked`) trên slot đang giữ: `changesStatus` là `false` vì slot đã `booked`, nên đề xuất vẫn chờ, lần trống vẫn mở, API trả 200 như đã chặn. Khi bệnh nhân từ chối / hết hạn mà không còn ứng viên, `closeAndRelease` đặt slot về `available`: thao tác chặn của staff bị hoàn tác. Tình huống xảy ra thật qua UI: `state.heldSlotIds` chỉ nạp khi tải trang, nếu worker tạo đề xuất sau đó thì nút "Chặn giờ" vẫn hiện. **Kiểm chứng: chạy thử P2**: PUT `booked` trả slot `booked`, đề xuất `pending`, lần trống `open`; sau `declineOffer`: slot `available`, lần trống `unfilled_no_candidate` | Coi yêu cầu `status=booked` trên slot đang giữ (0 lịch, có lần trống mở) là "chặn": gọi `releaseOpenVacancy` (thu hồi `slot_changed`, đóng lần trống) và giữ `booked`. Điều kiện nên dựa vào "đang có lần trống mở" thay vì chỉ so trạng thái | FIX NOW: hợp đồng HT-API-11 trả "thành công" nhưng ý định của staff bị mất | Accept (AI đề xuất, chờ nhóm xác nhận) | Fixed: "Chặn giờ" slot đang giữ thu hồi đề xuất, đóng lần trống; test BR-34 chặn giờ |
| CR-03 | Major | Business Rule / Test | `src/services/offerService.js:167-172`, `:199-207`; `tests/waitlist.test.js:343-362` | (a) AC-11.11 và AC-11.6 yêu cầu chấp nhận đề xuất đã bị thu hồi / slot bị sửa trả "Khung giờ không còn khả dụng"; code trả 409 "Đề xuất không còn chờ phản hồi" (theo BR-37 / Q42). Tài liệu mâu thuẫn nhau nhưng code tự chọn một phía, không ghi `[CẦN XÁC NHẬN]` trong `coding-log.md` (nguyên tắc VI, VII). Test AC-11.11 khẳng định thông báo của code thay vì của AC (nguyên tắc VIII). (b) Nhánh ảnh chụp ngày giờ lệch (`heldForThisOffer = false`) ném 409 nhưng để đề xuất ở `pending`, trong khi BR-34 yêu cầu chuyển `revoked` (`slot_changed`); hiện nhánh này chỉ tới được khi slot bị sửa ngoài `updateSlot` (SQL tay, seed) nên tác động thấp. **Kiểm chứng: đọc code + đối chiếu AC; test hiện có chạy pass với thông báo của code** | Đưa mâu thuẫn AC-11.6 / AC-11.11 với BR-37 / Q42 lên Human quyết; sửa AC hoặc code theo quyết định rồi sửa test cho khớp AC. Ở nhánh (b): ghi `markRevoked(..., 'slot_changed')` rồi trả 409 (cần trả lỗi sau commit, giống mẫu `outcome.conflict`) | FIX NOW (quyết định tài liệu): sai hợp đồng thông báo lỗi đã chốt trong AC; phần (b) có thể TECH DEBT | Defer: giữ thông báo theo BR-37 / Q42 (rule cụ thể hơn); mâu thuẫn tài liệu AC-11.6 / AC-11.11 chuyển nhóm quyết [CẦN XÁC NHẬN]; phần (b) TECH DEBT | Open (tài liệu) |
| CR-04 | Major | Test | `tests/waitlist.test.js:399-417`; `src/worker.js:12` | (1) Không có test cho AC-11.11 (b) "staff chỉ đổi giờ slot đang giữ": đúng nhánh có lỗi CR-01. (2) Test AC-05.12 gọi `Promise.all([worker.tick(), worker.tick()])`: lần gọi thứ hai trả ngay `{ skipped: true }` do cờ `running`, nên phần này không kiểm đồng thời; chỉ phần `processOpenVacancies` song song là thật. (3) Chưa phủ: `handleVacancyFailure` (D-8), nhánh 23505 trong `processOpenVacancies` và `featureErrorHandler`, 403 cho `decline`, CR-02. **Kiểm chứng: đọc test + chạy bộ test 37/37** | Thêm test AC-11.11 (b) (kỳ vọng slot về `available`, không có đề xuất mới), test chặn giờ slot đang giữ, test D-8 bằng lỗi giả lập (ví dụ `WAITLIST_STATEMENT_TIMEOUT_MS` rất nhỏ kèm khóa slot), test 403 decline. Sửa mô tả AC-05.12 cho đúng phạm vi | FIX NOW cho (1) vì đi kèm CR-01; còn lại TECH DEBT | Accept (1) FIX NOW; (2) sửa mô tả test; (3) TECH DEBT | Fixed (1), (2); thêm test 403 decline; (3) còn lại |
| CR-05 | Minor | Reliability / Business Rule | `src/services/offerService.js:209-213`; `src/services/appointmentService.js:8-36` | HT-GAP-03 / R-1: `hasOverlappingActive` chạy ở READ COMMITTED và không có khóa theo bệnh nhân, nên một lần đặt thường trùng giờ (slot khác) chưa commit không bị thấy; cả hai cùng commit, bệnh nhân có hai lịch trùng giờ dù BR-24 nói "không trùng giờ". **Kiểm chứng: chạy thử P3**: giữ giao dịch đặt slot bác sĩ 2 lúc 10:00 chưa commit, gọi `acceptOffer` slot 10:00 bác sĩ 1: trả 200; sau commit bệnh nhân có 2 lịch `booked` 10:00 | Nếu muốn đóng hẳn: khóa theo bệnh nhân trong cả hai luồng (ví dụ `pg_advisory_xact_lock(patient_id)`), nhưng sẽ phải sửa `bookAppointment` (nguyên tắc I). Trước mắt ghi rõ giới hạn của BR-24 trong tài liệu | TECH DEBT: rủi ro đã được chấp nhận (R-1 / R-12), luồng đặt thường vốn cho phép trùng giờ | Defer: TECH DEBT (R-12 chấp nhận rủi ro v1, không sửa HT-API-12 theo nguyên tắc I) | Open |
| CR-06 | Minor | Reliability | `src/services/offerService.js:262-286`; `src/worker.js:32-37`; `src/config/waitlist.js:37` | Sau khi đề xuất hết hạn (T1) slot vẫn `booked` không lịch cho tới khi T3 xét lại lần trống (cùng tick nếu không bị `skip locked`, nếu không thì tick sau): trong khoảng này bệnh nhân đặt thường thấy slot "Đã đặt" và staff thấy "Đã đặt" kèm nút "Mở lại" (không còn nhãn giữ chỗ). Nặng hơn: hết hạn và giải phóng slot chỉ do worker; nếu `WAITLIST_WORKER_ENABLED=false` (hoặc mọi tiến trình đều tắt worker) thì đề xuất quá hạn không bao giờ được đánh dấu và slot kẹt `booked` vô thời hạn, chỉ in một dòng log. **Kiểm chứng: chạy thử P4** (chỉ chạy T1: đề xuất `expired`, slot `booked`, lần trống `open`); nhánh worker tắt: đọc code | Ghi rõ trong tài liệu vận hành rằng phải có ít nhất một tiến trình bật worker; cân nhắc cảnh báo ở `/health` khi có đề xuất quá hạn > 1 phút. Có thể cho T1 gọi luôn `processVacancy` cho lần trống vừa hết hạn | TECH DEBT: trong cấu hình mặc định khoảng hở ≤ 1 chu kỳ, đáp ứng BR-23 | Defer: TECH DEBT (worker mặc định bật; ghi vào development-handoff) | Open |
| CR-07 | Minor | Business Rule / Performance | `src/repositories/vacancyRepository.js:26-43`; `src/services/offerService.js:131-136` | BR-20 "nhiều slot cùng trống thì xử lý slot bắt đầu sớm hơn trước" chỉ đúng trong lô: lô lấy `limit 20` theo `created_at`, sắp theo giờ slot ở JavaScript. Khi > 20 lần trống chưa xét, slot sớm nhưng tạo sau có thể bị xét sau slot muộn, và có thể qua mốc 3 giờ (BR-21) trước khi được xét. **Kiểm chứng: đọc code** (đã được ghi là CX-02) | Sắp ngay trong SQL theo `s.date, s.start_time, v.id` rồi mới `limit`; bỏ bước sort JS | TECH DEBT: CX-02 đang chờ xác nhận, tải demo nhỏ | Defer: TECH DEBT | Open |
| CR-08 | Minor | Maintainability / Reliability | `src/services/offerService.js:18-35`; `src/services/slotService.js:22-35` | Hai helper giao dịch gần giống nhau (`withTransaction`, `inTransaction`) cộng mẫu inline trong `appointmentService`. Giao dịch của `slotService` (giữ khóa slot, khóa đề xuất) không đặt `statement_timeout` như D-6 yêu cầu cho giao dịch của chức năng mới. Cả hai helper: nếu `rollback` lỗi (mất kết nối) thì lỗi gốc bị che và `client.release()` trả kết nối hỏng về pool. **Kiểm chứng: đọc code** | Gom một helper `withTransaction(work, { statementTimeoutMs })` trong `src/db/` và dùng chung; `release(err)` khi rollback thất bại | TECH DEBT: không gây lỗi chức năng hiện tại | Defer: TECH DEBT (refactor sau) | Open |
| CR-09 | Minor | Reliability | `src/services/appointmentService.js:70-74` | `cancelAppointment` khóa lịch (`findForUpdate`) rồi `update slots` mà không `select ... for update` slot trước, trái câu chữ nguyên tắc V ("khóa dòng trước khi đọc và ghi"). Về thực tế `UPDATE` tự lấy khóa dòng, thứ tự lịch -> slot -> lần trống khớp D-9; reviewer không tìm ra kịch bản deadlock với `acceptOffer` (accept chỉ chèn lịch khi đọc thấy 0 lịch hoạt động, nên không chờ khóa chỉ mục của lịch đang hủy) hay `processVacancy` (dùng `skip locked`). **Kiểm chứng: đọc code, chưa chạy thử tải đồng thời** | Ghi nhận trong review; nếu sửa thì thêm `slotRepository.findForUpdate(client, slot_id)` ngay sau khóa lịch (không đổi phản hồi) | TECH DEBT: mã cũ, không có lỗi quan sát được | Defer: TECH DEBT (đã có khóa lịch và unique index; chưa thấy deadlock) | Open |
| CR-10 | Minor | Correctness | `src/services/offerService.js:295` | `GET /api/staff/offers?date=2026-13-45` qua được regex định dạng, PostgreSQL báo 22008, `featureErrorHandler` trả 500 "Lỗi hệ thống, vui lòng thử lại" thay vì 400. Không lộ SQL (đạt BR-41) nhưng mã lỗi sai. **Kiểm chứng: chạy thử** (`listOffersForStaff` ném lỗi `code=22008`, không có `statusCode`) | Kiểm ngày hợp lệ (ví dụ so `new Date(date).toISOString().slice(0, 10) === date`) hoặc map 22007 / 22008 sang 400 trong `featureErrorHandler` | FIX NOW: sửa 1 dòng, endpoint mới nên trả đúng 400 ngay từ đầu | Accept (AI đề xuất, chờ nhóm xác nhận) | Fixed: kiểm ngày có thật bằng isValidIsoDate; test 400 |
| CR-11 | Minor | Maintainability / Security | `src/repositories/waitlistRepository.js:3, 24, 30, 84, 134`; `src/repositories/slotRepository.js:105, 109`; `src/config/waitlist.js:44` | Múi giờ khai báo ở 3 nơi (hằng `TZ`, chuỗi cứng trong `slotRepository`, `config.timeZone` không ai dùng). `TZ` và `for update${skipLocked ? " skip locked" : ""}` được nội suy vào SQL: an toàn vì là hằng số / literal chọn bằng boolean, không có dữ liệu người dùng, nhưng lệch câu chữ nguyên tắc IV và dễ bị sao chép sai về sau. **Kiểm chứng: đọc code, grep** | Truyền múi giờ bằng tham số (`at time zone $n`) lấy từ `config.timeZone`, hoặc giữ một hằng số duy nhất có chú thích "hằng số, không nhận input" | TECH DEBT: không có lỗ hổng thực | Defer: TECH DEBT | Open |
| CR-12 | Minor | Maintainability (UI) | `public/js/views/patient.js:156-157, 206-207`; `public/js/main.js:141` | Đồng hồ đếm ngược dùng `Date.now()` của máy khách so với `expiresAt` của máy chủ: lệch đồng hồ làm bệnh nhân thấy "còn thời gian" trong khi server đã báo hết hạn (hoặc ngược lại). `setInterval` chỉ được xóa khi `loadMyOffers` chạy lại, không xóa khi đăng xuất (`showLogin`), nên timer tiếp tục chạy sau khi đổi người dùng (rò rỉ nhỏ, vô hại về dữ liệu). **Kiểm chứng: đọc code, chưa mở trình duyệt** | Trả thêm `secondsLeft` từ server hoặc tính độ lệch đồng hồ một lần; xóa `loadMyOffers.timer` trong `showLogin` | TECH DEBT: chỉ ảnh hưởng hiển thị, server vẫn là nguồn quyết định | Defer: TECH DEBT | Open |

## 4. Phát hiện theo nhóm

### 4.1 Security Findings

| Câu hỏi | Kết luận | Bằng chứng |
|---|---|---|
| Có SQL injection không? | Không phát hiện. Mọi giá trị đầu vào đi qua `$n`. Các chỗ nội suy chuỗi chỉ là hằng số / mệnh đề do code dựng: `TZ` (hằng), `for update${skipLocked ? " skip locked" : ""}` (literal chọn bằng boolean), `patientSelect(where)`, `listForStaff` (chỉ ghép tên tham số `$n`). Xem CR-11 về độ sạch | `waitlistRepository.js:3`, `slotRepository.js:109`, `offerRepository.js:126-179` |
| Bệnh nhân A chấp nhận được đề xuất của B không? | Không. `loadOwnedOffer` kiểm 404 rồi 403 bằng `patient_id` lấy từ `req.user.patientId` ở tầng service; route yêu cầu role `patient`. Có test 403 cho accept (thiếu cho decline, CR-04). Lộ tồn tại mã đề xuất qua 404/403 là chủ ý theo BR-37 | `offerService.js:158-164`, `offers.routes.js:38-76`, `tests/waitlist.test.js:235-237` |
| Nhiều bệnh nhân nhận cùng một slot không? | Không. Ba lớp: khóa dòng slot trong mọi giao dịch đổi trạng thái; chỉ mục `one_pending_offer_per_slot`, `one_pending_offer_per_patient`; chỉ mục cũ `one_active_appointment_per_slot`. Test đồng thời accept + accept và accept + đặt thường pass | `migrate.js:53-55, 158-162`, `tests/waitlist.test.js:365-397` |
| Các lần tick có chồng chéo không (nhiều tiến trình)? | Trong một tiến trình: cờ `running` chặn. Nhiều tiến trình: cờ không có tác dụng, an toàn dựa vào CSDL: `processVacancy` khóa slot `skip locked`, `findBestCandidate` `for update of w skip locked`, T1 khóa slot rồi kiểm lại `status = 'pending'`, mọi chuyển trạng thái `where status = ...`. Lỗi 23505 do hai tiến trình chọn cùng bệnh nhân ở hai slot được bắt và để tick sau xét lại. Kết luận an toàn về dữ liệu; test AC-06.10 và `processOpenVacancies` song song xác nhận, nhưng test `tick()` song song không có giá trị (CR-04) | `worker.js:12`, `offerService.js:61, 139-152, 268-271` |
| XSS ở UI | Không phát hiện. Mọi dữ liệu từ API trong `waitlist.js`, `patient.js`, `staff.js` đều qua `escapeHtml` (escape cả `"` và `'`, an toàn trong thuộc tính); chuỗi không escape chỉ là nhãn hằng (`offerChip`, `slotChip`) | `api.js:12-19`, `waitlist.js:23-116`, `patient.js:180-200` |
| Lộ thông tin | DTO bệnh nhân không có ưu tiên / cờ / ghi chú / người tạo, `reason` chỉ hiện khi `conflict` (BR-30); lỗi 500 của endpoint mới là thông báo tiếng Việt chung (BR-41). `vacancyRepository.openVacancy` đổi lỗi CSDL thành 500 tiếng Việt nên endpoint cũ không lộ tên bảng mới | `offerRepository.js:126-150`, `featureErrorHandler.js:9-22`, `vacancyRepository.js:11-23` |

### 4.2 Maintainability Issues

- Helper giao dịch trùng lặp và không đồng nhất `statement_timeout` (CR-08).
- Nguồn múi giờ phân tán, `config.timeZone` thừa (CR-11).
- `isHeldForVacancy` suy ra "đang giữ" từ ba điều kiện gián tiếp (`booked`, 0 lịch, đã có lượt mời). Đây là trạng thái ngầm, là nguyên nhân gốc của CR-01 / CR-02; nên có một định nghĩa duy nhất dùng chung cho `offerService`, `slotService` và UI.
- `offerService.js` 311 dòng gánh cả Offer Engine, phản hồi bệnh nhân và truy vấn danh sách; chấp nhận được ở quy mô hiện tại.
- Điểm tốt: chú thích mã BR / D ở từng nhánh, tên hàm repository diễn tả đúng chuyển trạng thái (`backToWaitingKeepStreak`, `backToWaitingResetStreak`), giữ CRLF cho file cũ nên diff gọn.

### 4.3 Refactoring Suggestions

1. Gom `withTransaction` vào `src/db/transaction.js`, nhận tùy chọn timeout; dùng cho `offerService`, `slotService`.
2. Tách hàm repository `findHeldState(client, slotId)` trả `{ held, vacancyId, pendingOfferId }` để `updateSlot`, `processVacancy`, `handleVacancyFailure` dùng chung (giải quyết CR-01, CR-02 cùng lúc).
3. `listUnconsidered` sắp theo giờ slot trong SQL (CR-07).
4. Trả lỗi sau commit bằng một kiểu kết quả chung (`{ error, after }`) thay vì cờ `conflict` riêng, để dùng lại cho nhánh thu hồi ở CR-03 (b).

### 4.4 Recommended Actions

| Thứ tự | Việc | Issue |
|---|---|---|
| 1 | Human quyết thông báo lỗi khi chấp nhận đề xuất đã thu hồi (AC-11.6 / AC-11.11 so với BR-37 / Q42), cập nhật tài liệu | CR-03 |
| 2 | Sửa `updateSlot` cho slot đang giữ: đổi giờ trả slot về `available`, chặn giờ thì thu hồi và giữ `booked` | CR-01, CR-02 |
| 3 | Thêm test AC-11.11 (b) và chặn giờ slot đang giữ; sửa test AC-11.11 (a) theo quyết định ở bước 1 | CR-04 |
| 4 | Kiểm ngày hợp lệ ở N-06 | CR-10 |
| 5 | Đưa CR-05..CR-09, CR-11, CR-12 vào backlog TECH DEBT, ghi vào `coding-log.md` | |

## 5. Đối chiếu nguyên tắc I..VIII

| Nguyên tắc | Kết quả | Bằng chứng |
|---|---|---|
| I. Không phá hợp đồng | Một phần | 14 test cũ xanh; `createSlot`, `updateSlot`, `cancelAppointment` giữ request / response / thứ tự lỗi 400 -> 409 -> 404 (so `main:slotService.js`); `id` body ghi đè vẫn giữ (HT-GAP-07). Tuy nhiên `PUT status=booked` trên slot đang giữ trả 200 nhưng không có hiệu lực bền (CR-02) |
| II. Không thêm dependency | Đạt | `package.json` chỉ đổi script test (`--test-concurrency=1`, đã ghi `[CẦN XÁC NHẬN]`), không thêm thư viện |
| III. Phân lớp | Đạt | Route chỉ gọi service; `slotService` thu hồi đề xuất qua repository, không gọi `offerService`; `worker.js` là entry point. Một điểm nhỏ: `vacancyRepository.openVacancy` quyết định mã HTTP 500 (`httpError`), lệch "repository không quyết mã HTTP" nhưng có lý do D-7 b |
| IV. SQL tham số hóa | Đạt (có lưu ý) | Mọi giá trị qua `$n`; nội suy chỉ là hằng số / literal (CR-11) |
| V. Đồng thời an toàn | Một phần | Mọi đường mới đổi `slots.status` nằm trong giao dịch có khóa dòng; chuyển trạng thái có điều kiện; 4 chỉ mục duy nhất BR-40 có mặt. Chưa đạt: `cancelAppointment` đổi slot không khóa trước (CR-09), khe trùng giờ khi chấp nhận (CR-05) |
| VI. Rule có mã | Một phần | Gần như mọi nhánh có chú thích BR / D. Thiếu: lựa chọn thông báo lỗi AC-11.11 và trạng thái slot sau đổi giờ không được gắn `[CẦN XÁC NHẬN]` (CR-01, CR-03) |
| VII. Tài liệu trước | Một phần | Có `coding-log.md` và mục cần xác nhận cho từng batch; nhưng mâu thuẫn AC-11.6 / AC-11.11 với BR-37 được giải quyết ngầm trong code (CR-03) |
| VIII. Test từ AC | Một phần | Mỗi test có chú thích AC, có test đồng thời cho các chỉ mục duy nhất. Test AC-11.11 khẳng định thông báo của code thay vì của AC; thiếu AC-11.11 (b); test `tick()` song song không kiểm được đồng thời (CR-03, CR-04) |

## 6. Nội dung chưa chắc chắn hoặc không thể xác minh

- Test và script thử chạy bằng shim `express` / `pg`, không phải thư viện thật; hành vi của `pg` thật (ví dụ kiểu trả về của `count`, `extract`, `to_char`) chưa được xác minh trên máy thật. Cần `npm ci && npm test` trên máy nhóm.
- Coverage 88,95% là số liệu do tác giả cung cấp tại `99fb581`; reviewer không đo lại tại HEAD.
- Không mở trình duyệt; nhận định về UI (XSS, timer, nút "Chặn giờ" còn hiện khi dữ liệu cũ) dựa trên đọc code.
- Deadlock: chỉ phân tích thứ tự khóa bằng đọc code, chưa chạy thử tải đồng thời nhiều tiến trình thật (chỉ có `Promise.all` trong một tiến trình).
- BR-34 không quy định trạng thái slot sau khi staff đổi giờ slot đang giữ; đề xuất "trả về `available`" ở CR-01 suy từ Q51, cần Human xác nhận.
- Hành vi khi CSDL có múi giờ khác UTC: các phép so sánh dùng `at time zone 'Asia/Ho_Chi_Minh'` nên về lý thuyết độc lập múi giờ phiên, nhưng `bookedSlot` trong test dùng `current_date` (theo múi giờ phiên); chưa thử với `TimeZone` khác.
- Nhánh đã chọn khi phát hiện commit mới `12c9fd0` trong lúc review: báo cáo phản ánh HEAD, có thể khác diff đã xuất ở phần test.

## 7. Human Decision

| ID | Decision (Accept / Reject / Defer) | Người quyết | Ngày | Ghi chú |
|---|---|---|---|---|
| CR-01 | Accept (AI đề xuất, chờ nhóm xác nhận) | [CẦN XÁC NHẬN] | 2026-12-02 | Fixed: slotService.updateSlot trả slot về available khi chỉ đổi giờ slot đang giữ; test AC-11.11 (b) |
| CR-02 | Accept (AI đề xuất, chờ nhóm xác nhận) | [CẦN XÁC NHẬN] | 2026-12-02 | Fixed: "Chặn giờ" slot đang giữ thu hồi đề xuất, đóng lần trống; test BR-34 chặn giờ |
| CR-03 | Defer: giữ thông báo theo BR-37 / Q42 (rule cụ thể hơn); mâu thuẫn tài liệu AC-11.6 / AC-11.11 chuyển nhóm quyết [CẦN XÁC NHẬN]; phần (b) TECH DEBT | [CẦN XÁC NHẬN] | 2026-12-02 | Open (tài liệu) |
| CR-04 | Accept (1) FIX NOW; (2) sửa mô tả test; (3) TECH DEBT | [CẦN XÁC NHẬN] | 2026-12-02 | Fixed (1), (2); thêm test 403 decline; (3) còn lại |
| CR-05 | Defer: TECH DEBT (R-12 chấp nhận rủi ro v1, không sửa HT-API-12 theo nguyên tắc I) | [CẦN XÁC NHẬN] | 2026-12-02 | Open |
| CR-06 | Defer: TECH DEBT (worker mặc định bật; ghi vào development-handoff) | [CẦN XÁC NHẬN] | 2026-12-02 | Open |
| CR-07 | Defer: TECH DEBT | [CẦN XÁC NHẬN] | 2026-12-02 | Open |
| CR-08 | Defer: TECH DEBT (refactor sau) | [CẦN XÁC NHẬN] | 2026-12-02 | Open |
| CR-09 | Defer: TECH DEBT (đã có khóa lịch và unique index; chưa thấy deadlock) | [CẦN XÁC NHẬN] | 2026-12-02 | Open |
| CR-10 | Accept (AI đề xuất, chờ nhóm xác nhận) | [CẦN XÁC NHẬN] | 2026-12-02 | Fixed: kiểm ngày có thật bằng isValidIsoDate; test 400 |
| CR-11 | Defer: TECH DEBT | [CẦN XÁC NHẬN] | 2026-12-02 | Open |
| CR-12 | Defer: TECH DEBT | [CẦN XÁC NHẬN] | 2026-12-02 | Open |

Kết luận review của Human: 


## 8. Cải thiện mã nguồn: xử lý các issue đã Accept

Theo yêu cầu làm nhanh của người làm bài, quyết định Accept / Defer ở trên do AI đề xuất và áp dụng; **nhóm cần xác nhận lại** trước khi nộp.

| Issue | Thay đổi | Test chứng minh |
|---|---|---|
| CR-01 | `src/services/slotService.js` `updateSlot`: nếu slot đang giữ (booked, không lịch hoạt động, có lần trống mở) chỉ bị đổi giờ thì sau khi thu hồi đề xuất, slot về `available`, không mở lần trống mới (Q51, BR-34) | "AC-11.11 (b) staff đổi giờ slot đang giữ ..." |
| CR-02 | `updateSlot`: `status = booked` trên slot có lần trống mở cũng thu hồi đề xuất và đóng lần trống; `available` trên slot vốn `available` không đụng lần trống | "BR-34 staff chặn giờ slot đang giữ ..." |
| CR-04 | Thêm 3 test (AC-11.11 b, chặn giờ, 403 decline); sửa mô tả test AC-05.12 cho đúng phạm vi | 3 test mới |
| CR-10 | `src/utils/statusFilter.js` `isValidIsoDate`, dùng ở `listOffersForStaff` | Bổ sung assert 400 trong test AC-05.1 |

Kết quả chạy lại sau khi sửa: `npm test` **40/40 pass** (14 cũ + 26 mới), không có regression ở 14 test cũ.

## 9. Rủi ro còn lại

- Các issue Defer (CR-03, CR-05..CR-09, CR-11, CR-12) vẫn mở; tác động và cách kiểm cho QA nêu ở `development-handoff.md`.
- Kết quả test và review dựa trên môi trường sandbox dùng shim `express` / `pg`; cần chạy lại với thư viện thật.
- Lint chưa chạy được trong sandbox.
