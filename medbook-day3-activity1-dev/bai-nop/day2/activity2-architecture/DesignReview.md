# Bước 5: Architecture Design Review

Chức năng: **Dynamic Appointment Rescheduling & Waiting List Management** (MedBook). Vai trò: **Software Architecture Reviewer** (AI).

Đối tượng review: phương án **C' rút gọn** (`ArchitectureDecision.md` mục 6: D-1..D-12, ADR-008..ADR-011, GA-1..GA-10, R-D1..R-D8) và `ArchitectureBlueprint.md` (Structural / Interaction / Data & State View, API & Event Catalogue N-01..N-13, EV-01..EV-04, chỉ mục U-0..U-4, idempotency I-1..I-7, CX-01..CX-24). Requirement Context: Activity 1 (BR-13..BR-44, US-01..US-19, AC-05.x, AC-06.x, AC-09.x, AC-11.x, backlog 13 Must).

Nguyên tắc review: không thay đổi Business Rule; chỗ thiếu thông tin ghi **Open Question** (mã OQ-R-xx). Viết tắt: MC mục chờ, ĐX đề xuất, LT lần trống.

---

## 5.1 Security and Reliability Review

### 5.1.1 Ba tình huống bắt buộc

**TH-1. Hai bệnh nhân chấp nhận cùng một slot gần như đồng thời**

| Mục | Nội dung |
|---|---|
| Thiết kế hiện có | Hai bệnh nhân **không thể cùng có ĐX `pending`** cho một slot: chỉ mục U-1 `one_pending_offer_per_slot` (BR-20, BR-40), T3 tạo ĐX tuần tự. Các biến thể thật sự có thể xảy ra: (a) P1 có ĐX vừa bị T1 đánh dấu `expired`, T3 đã mời P3, P1 bấm chấp nhận muộn trong khi P3 cũng chấp nhận; (b) P1 chấp nhận đúng lúc bệnh nhân khác đặt thường slot S qua HT-API-12; (c) P1 bấm chấp nhận hai lần (AC-11.8); (d) P1 chấp nhận đúng lúc staff thu hồi (AC-11.12). |
| Vì sao an toàn | Mọi luồng đổi slot khóa **slot trước** (`slotRepository.findForUpdate` trong HT-API-12; `findForUpdateDetailed` trong N-10, N-07, T1, T3), nên các yêu cầu được tuần tự hóa trên dòng slot. Sau khi có khóa, N-10 kiểm `status = 'pending'`, `expires_at`, "giữ cho đúng đề xuất" (BR-34: slot `booked`, không lịch hoạt động, ảnh chụp giờ khớp). (a) P1 nhận 409 "Đề xuất đã hết hạn" (E2.4), P3 thành công; (b) HT-API-12 nhận 409 "Khung giờ đã được đặt" vì slot đang `booked` (BR-22, Q14); (c) lần hai nhận 409 "Đề xuất không còn chờ phản hồi" (I-5), U-0 `one_active_appointment_per_slot` là lớp chặn cuối, `featureErrorHandler` đổi `23505` thành 409, không 500; (d) bên sau nhận 409 (E5.2). |
| Rủi ro còn lại | **R-01 (Medium)**: BR-24 "không có lịch trùng giờ" kiểm bằng `appointmentRepository.hasOverlappingActive` **không khóa**; HT-API-12 hiện tại không kiểm trùng giờ theo bệnh nhân và chỉ khóa slot của nó. P1 chấp nhận S trong khi đồng thời tự đặt S3 giao giờ (khác slot) thì cả hai có thể commit, vi phạm BR-24. **R-02 (Low)**: chưa có bằng chứng chạy; 4 test đồng thời (AC-05.12, AC-11.8, AC-11.12, AC-06.10) phụ thuộc cách chạy test (CX-10). |
| Mitigation | Giữ nguyên thiết kế khóa slot trước + update có điều kiện + U-0/U-1/U-2. Cho R-01: thêm `pg_advisory_xact_lock(patient_id)` trong `acceptOffer` và trong `bookAppointment` (chỉ sửa bên trong, hợp đồng HT-API-12 không đổi, nguyên tắc I), hoặc chấp nhận rủi ro ở quy mô demo. Cho R-02: chốt CX-10 trước khi viết test. |
| Human cần quyết định? | **Có** cho R-01 (sửa bên trong HT-API-12 hay chấp nhận rủi ro). |

**TH-2. Notification gửi thất bại nhưng offer vẫn đang đếm thời gian**

| Mục | Nội dung |
|---|---|
| Bối cảnh v1 | BR-29: thông báo **chỉ trong ứng dụng**; không có kênh push / SMS / email, nên không có "gửi thất bại" theo nghĩa kênh ngoài. Tương đương trong thiết kế: ĐX đã commit (`expires_at = now() + 30 phút`, M6) nhưng bệnh nhân **không thấy**: không mở ứng dụng, frontend lỗi mạng, N-09 trả 500, hoặc giao diện không tự làm mới (chỉ có nút "Tải lại", RK-13). Hệ thống không lưu bệnh nhân đã xem ĐX hay chưa. |
| Tác động | Đồng hồ 30 phút vẫn chạy; T1 đánh dấu `expired`, MC tăng `no_response_streak`; 3 lần liên tiếp thì MC `cancelled` lý do `no_response` (BR-25, E2.3). Bệnh nhân có thể bị loại khỏi danh sách chờ mà **chưa từng thấy** đề xuất, và không có kênh nào báo việc bị hủy (chỉ thấy nếu tự mở US-13 / US-19). Slot bị giữ tối đa 30 phút mỗi lượt, tối đa 5 lượt (BR-21), giảm khả năng lấp slot sát giờ. Đây là **rủi ro nghiệp vụ**, không phải lỗi kỹ thuật: thiết kế đúng BR-23, BR-25. |
| Mitigation (không đổi BR) | (1) Frontend: hiển thị ĐX nổi bật ở màn hình đầu của bệnh nhân (`myOfferMetric`, mục `myOffers`), đếm ngược theo `expiresAt` của server, tự gọi lại N-09 khi mở tab (không thêm dependency). (2) Staff thấy ĐX `pending` sắp hết hạn qua N-06 và có thể liên hệ ngoài hệ thống hoặc thu hồi (US-08). (3) N-09 thuộc `featureErrorHandler`, lỗi 500 có log để phát hiện sự cố hiển thị. (4) Nếu nhóm muốn giảm thiệt hại cho bệnh nhân: các lựa chọn như lưu `viewed_at`, không tính lần hết hạn "chưa xem" vào chuỗi BR-25, hoặc báo cho bệnh nhân khi MC bị hủy `no_response` đều **là thay đổi Business Rule**, ghi Open Question OQ-R-02, không tự áp. |
| Human cần quyết định? | **Có** (OQ-R-02: chấp nhận rủi ro BR-25 khi bệnh nhân không thấy ĐX, hay bổ sung rule). |

**TH-3. Bệnh nhân chấp nhận offer sau khi offer đã hết hạn**

| Mục | Nội dung |
|---|---|
| Thiết kế hiện có | Hạn được quyết định bởi **`expires_at`** (cột `timestamptz`), không phụ thuộc vòng `tick()` đã chạy hay chưa (Q34, D-5). N-10 / N-11 trong giao dịch: khóa slot, khóa ĐX; nếu ĐX `pending` mà `expires_at < now()` thì chạy đúng logic E2.2, E2.3 (`expired`, MC tăng chuỗi), commit rồi trả 409 "Đề xuất đã hết hạn" (E2.4, AC-11.5, AC-06.9). Nếu T1 đã chạy, ĐX đã `expired` và N-10 trả 409. T1 và N-10 cùng khóa slot trước, update có điều kiện `where status = 'pending' and expires_at < now()` nên chuỗi chỉ tăng một lần (I-4, AC-06.10). Khi tiến trình dừng, chu kỳ đầu sau khởi động xử lý ĐX quá hạn (E8.2). |
| Rủi ro còn lại | **R-03 (Low)**: `now()` của PostgreSQL là **thời điểm bắt đầu giao dịch**. Yêu cầu chấp nhận bắt đầu trước hạn nhưng phải chờ khóa slot (T1 hoặc T3 đang giữ) có thể bị xử lý theo hai cách khác nhau: nếu T1 giành khóa trước thì ĐX đã `expired` và bệnh nhân bấm trước hạn vẫn nhận 409; nếu N-10 giành khóa trước thì được chấp nhận dù commit sau hạn. Chênh lệch tối đa bằng thời gian chờ khóa (giới hạn bởi `statement_timeout` 5 giây của worker). **R-04 (Low)**: frontend `today()` theo giờ máy người dùng (HT-CMP-22), đồng hồ đếm ngược có thể lệch so với server. |
| Mitigation | Ghi rõ trong spec: "thời điểm phản hồi = thời điểm server xử lý trong giao dịch", dùng nhất quán một hàm thời gian (`now()`) cho cả T1 và N-10; frontend đếm ngược theo `expiresAt` server trả về và luôn tin phản hồi 409. Test AC-11.5 bằng cách đặt `expires_at` về quá khứ rồi gọi N-10 **trước** `tick()`. |
| Human cần quyết định? | **Không** cho cơ chế; **Có** nhẹ cho quy ước ranh giới (OQ-R-01). |

### 5.1.2 Rủi ro theo bốn góc nhìn

**A. Security & Privacy**

| Mã | Rủi ro | Thành phần / luồng | Mức | Mitigation | Human? |
|---|---|---|---|---|---|
| R-05 | Xác thực demo bằng header `X-Demo-User-Id` giả mạo được (HT-GAP-11, 12): ai cũng có thể đóng vai staff, đọc mức ưu tiên, lý do, ghi chú của MC (dữ liệu nhạy cảm Q25) qua N-02, N-06 | `demoAuth`, N-01..N-08 | High (nếu dùng dữ liệu thật), Low (demo) | Giữ chấp nhận R-08 cho demo; BR-43: không dùng dữ liệu thật; ghi rõ điều kiện "phải thay xác thực thật trước khi dùng dữ liệu thật" trong spec | Có (xác nhận lại R-08) |
| R-06 | Rò trường nhạy cảm sang bệnh nhân nếu hàm repository dùng chung câu SELECT cho staff và patient | N-09, N-12, `offerRepository`, `waitlistRepository` | Medium | DTO riêng cho patient (BR-30); test khẳng định **vắng mặt** `priority`, `affected`, `note`, vị trí, người tạo trong N-09, N-12 | Không |
| R-07 | Kiểm sở hữu (BR-31): thứ tự 404 rồi 403 ở N-10, N-11, N-13 cho phép dò mã ĐX / MC tồn tại | `offerService`, `waitlistService` | Low | Chấp nhận ở demo (mã tuần tự vốn đã đoán được); nếu cần, trả 404 cho cả "không phải của bạn" | Không |
| R-08 | `last_error` của LT và `console.error` có thể chứa tham số SQL (mã bệnh nhân, ghi chú) | `vacancyRepository.recordFailure`, `featureErrorHandler`, `worker.js` | Low | Chỉ lưu `error.code` + thông điệp đã lọc, cắt 500 ký tự (E7.2); không log tham số truy vấn | Không |
| R-09 | Lỗi DB sẵn có của 16 endpoint cũ vẫn trả `error.message` (HT-GAP-06); chỉ câu INSERT LT mới được bọc (D-7 b) | `server.js` bộ xử lý lỗi toàn cục | Medium | Đã chấp nhận ở trade-off 5 (OQ-03); ghi là rủi ro có từ trước | Có (đã quyết, cần ghi nhận) |

**B. Concurrency & Data Consistency**

| Mã | Rủi ro | Thành phần / luồng | Mức | Mitigation | Human? |
|---|---|---|---|---|---|
| R-01 | Trùng giờ BR-24 giữa N-10 và HT-API-12 (xem TH-1) | `acceptOffer`, `bookAppointment` | Medium | Advisory lock theo bệnh nhân hoặc chấp nhận | Có |
| R-10 | **Deadlock (CX-21)**: T3 khóa LT trước MC, ngược thứ tự chữ của D-9. Kết quả kiểm: mọi luồng khóa cả LT và MC (T3, N-10, N-07, HT-API-11) đều **khóa cùng slot trước**, nên với cùng LT chúng đã tuần tự; T3 khóa MC bằng `skip locked` nên không chờ; N-04 / N-13 nhánh `waiting` chỉ khóa MC. Không tìm thấy chu trình chờ. Điểm duy nhất có thể chờ: INSERT ĐX vào U-2 khi một giao dịch khác (tiến trình thứ hai) đang chèn ĐX cho cùng bệnh nhân; hai bên không giữ khóa của nhau theo chiều ngược nên chỉ chờ rồi `23505` | T3, U-2 | Low | Chấp nhận thứ tự hiện tại; ghi ngoại lệ có lý do trong ADR-008/009; test AC-05.12 chạy hai `tick()` song song | Không (đề xuất đóng CX-21) |
| R-11 | Thứ tự xét LT (CX-02): lô N theo `created_at`, chỉ sắp theo giờ bắt đầu **trong lô**. Khi tồn đọng > 20 LT (sau khởi động lại, E8.2), slot sớm ở lô sau bị xét chậm và có thể vượt ngưỡng 3 giờ (BR-21), trái tinh thần BR-20 | `vacancyRepository.listUnconsidered`, T3 | Low (demo), Medium (tồn đọng) | Chọn lô theo **giờ bắt đầu slot tăng dần** (join `slots`), `created_at` làm khóa phụ; đáp ứng trực tiếp BR-20, không đổi kiến trúc | Có (chốt CX-02) |
| R-12 | Đưa `createSlot`, `updateSlot` vào giao dịch có thể đổi thứ tự lỗi 400 / 409 / 404 của HT-API-10, 11 và làm đỏ 14 test (GA-4) | `slotService` | Medium | Chạy `npm test` sau từng thay đổi service cũ, trước khi viết code mới (nguyên tắc I) | Không |
| R-13 | Seed upsert ghi đè slot đang giữ về `available` (HT-GAP-01, BR-39) nếu điều kiện bỏ qua viết sai | `seed.js` | Medium | Điều kiện bỏ qua slot có LT `open` (I-7); lớp phòng thủ E6.5 ở N-10 thu hồi ĐX nếu slot không còn "giữ đúng"; test khởi động lại | Không |
| R-14 | Test và server dev dùng chung CSDL (HT-GAP-14, R-D4): vòng xử lý của server dev tạo ĐX xen vào test | `worker.js`, `tests/*` | Medium | D-11: `WAITLIST_WORKER_ENABLED=false` khi chạy test; test gọi `tick()` trực tiếp; `node --test` chạy tuần tự (CX-10, xem OQ) | Có (CX-10) |

**C. Failure Handling & Recovery**

| Mã | Rủi ro | Thành phần / luồng | Mức | Mitigation | Human? |
|---|---|---|---|---|---|
| R-15 | INSERT LT lỗi làm **hoàn tác thao tác hủy lịch / thêm / mở slot** của endpoint cũ, người dùng nhận 500 (R-D1, D-3) | HT-API-10, 11, 16, `vacancyRepository.openVacancy` | Medium | INSERT không ràng buộc nghiệp vụ, `on conflict do nothing` (U-4), thông báo tiếng Việt (D-7 b); dự phòng ADR-008 nếu D-3 bị bác | **Có** (GA-1: Business Owner / IT chấp nhận D-3) |
| R-16 | Vòng xử lý treo âm thầm (một `await` không xong) trong khi web vẫn chạy: không tạo ĐX, không đánh dấu hết hạn; không có tín hiệu sống ngoài log (R-D2) | `worker.js` | Medium | `SET LOCAL statement_timeout` 5000 ms mỗi giao dịch, cờ `running` giải phóng trong `finally`; N-10 vẫn từ chối đúng theo `expires_at`; log một dòng mỗi chu kỳ lỗi. Đề xuất thêm: N-08 cho staff thấy LT `open` lâu bất thường | Có (chấp nhận "chỉ log", không sửa HT-API-01) |
| R-17 | Lỗi không bắt được trong vòng lặp làm dừng cả tiến trình web; compose không có `restart` (R-D3) | `worker.js`, `server.js` | Medium | `tick()` bọc `try/catch` toàn bộ; `setInterval` gọi hàm có `.catch`; ca kiểm thử khói (D-6, RB-9) | Không |
| R-18 | Tiến trình dừng lâu: ĐX quá hạn vẫn `pending`, slot giữ `booked` không đặt thường được; BR-23 "chậm nhất 1 phút" không được bảo đảm (R-D7) | T1, E8 | Low | D-5 (đã ghi vào BR-23 phạm vi khi hệ thống chạy); chu kỳ đầu khi khởi động xử lý tồn đọng; LT sát giờ đóng, không mời dồn | Không (đã quyết D-5) |
| R-19 | LT lỗi lặp lại: `23505` trong worker **không tăng `attempts`** (E5.3), nên một lỗi chỉ mục lặp vĩnh viễn (do bug) làm LT kẹt `open` mãi, không bao giờ đóng `processing_error` | `offerService.processVacancy`, D-8 | Low | Đếm riêng số lần `23505` liên tiếp hoặc tăng `attempts` sau K lần; log cảnh báo | Không |
| R-20 | Tranh chấp `pg.Pool` 10 client giữa vòng xử lý và request (R-D8) | `pool.js`, `worker.js` | Low | Worker tuần tự, một client mỗi lúc; giới hạn 20 LT / 50 ĐX mỗi chu kỳ; đo ở GA-6 | Không |

**D. Business Risks**

| Mã | Rủi ro | Thành phần / luồng | Mức | Mitigation | Human? |
|---|---|---|---|---|---|
| R-21 | Bệnh nhân bị hủy MC do 3 lần không phản hồi mà không thấy ĐX (TH-2) | BR-25, N-09, T1 | High | Xem TH-2; OQ-R-02 | Có |
| R-22 | Slot giữ tối đa 5 x 30 phút = 2,5 giờ chờ phản hồi; cộng ngưỡng 3 giờ, slot trống gần giờ khám thường kết thúc "không lấp được" và mất cơ hội đặt thường (giảm mục tiêu tỷ lệ sử dụng) | BR-21, BR-23, T3 | Medium | Tham số qua env (Q37, GA-9); đo bằng mốc BR-44; nhóm theo dõi khi demo | Có (Q13, Q15 còn Assumed, CX-23) |
| R-23 | Thứ tự ưu tiên BR-19 (Q4) còn Assumed: nếu hội đồng chuyên môn đổi tiêu chí, bệnh nhân bị xếp sai | `waitlistRepository.findBestCandidate` | Medium | Câu SQL sắp xếp gom một nơi, có mã BR-19 (nguyên tắc VI) | Có (CX-23) |
| R-24 | Staff nhầm slot đang giữ với slot chặn giờ trong khoảng giữa hai lượt mời (tối đa một chu kỳ, CX-20) hoặc gọi thẳng API sửa slot đang giữ | `views/staff.js`, HT-API-11 | Low | Ẩn nút theo N-06; E6.3, E6.4 thu hồi an toàn; tùy chọn dùng N-08 (LT `open` có lượt trước) để giữ nhãn | Không |
| R-25 | Q51 / D-1 (slot về `available` sau thu hồi) do agent trả lời thay Medical Staff (R-D5) | `offerService.revokeOffer` | Low | Tác động khi đổi chỉ ở một hàm thu hồi | Có (GA-2) |

### 5.1.3 Top Risk Review

| Tình huống rủi ro | Tác động | Mitigation đề xuất | Human cần quyết định? |
|---|---|---|---|
| TH-1: Hai bệnh nhân chấp nhận cùng một slot gần như đồng thời (gồm chấp nhận muộn sau khi ĐX mới đã gửi người khác, đặt thường chen ngang, bấm hai lần, chấp nhận khi staff thu hồi) | Có thể tạo 2 lịch cho 1 slot hoặc lỗi 500; vi phạm BR-20, BR-40, AC-11.8, AC-11.12 | Đã xử lý trong thiết kế: khóa slot trước ở mọi luồng, update có điều kiện `where status = 'pending'`, U-0/U-1/U-2, `23505` thành 409; bổ sung 4 test đồng thời. Còn R-01: trùng giờ với HT-API-12 ở slot khác, đề xuất advisory lock theo bệnh nhân | Có (R-01: sửa bên trong HT-API-12 hay chấp nhận) |
| TH-2: "Notification" thất bại (v1 chỉ trong ứng dụng, BR-29: bệnh nhân không thấy ĐX) nhưng ĐX vẫn đếm 30 phút | Bệnh nhân mất slot, chuỗi BR-25 tăng; 3 lần thì MC bị hủy `no_response` mà không được báo; slot giữ vô ích tới 30 phút mỗi lượt | Hiển thị ĐX nổi bật, đếm ngược theo `expiresAt` server, tự tải lại N-09; staff theo dõi ĐX `pending` qua N-06 và thu hồi / liên hệ; mọi thay đổi cách tính chuỗi là đổi BR, ghi OQ-R-02 | **Có** (OQ-R-02) |
| TH-3: Bệnh nhân chấp nhận sau khi ĐX hết hạn | Nếu chấp nhận được: tạo lịch trên slot đã mời người khác, vi phạm BR-23, AC-11.5 | Đã xử lý: N-10 kiểm `expires_at` trong giao dịch dù T1 chưa chạy, đánh dấu `expired` + chuỗi đúng một lần (I-4), trả 409 "Đề xuất đã hết hạn". Ghi quy ước ranh giới `now()` (R-03) | Không (cơ chế); Có nhẹ cho quy ước ranh giới (OQ-R-01) |
| INSERT LT lỗi làm hoàn tác hủy lịch / thêm / mở slot (R-15, R-D1) | Bệnh nhân không hủy được lịch, nhận 500 | `on conflict do nothing`, thông báo tiếng Việt (D-7 b); dự phòng ADR-008 ghi LT sau commit | **Có** (GA-1, D-3: Business Owner / IT) |
| Vòng xử lý treo âm thầm hoặc làm dừng tiến trình web (R-16, R-17) | Không tạo ĐX mới, BR-41 vế 1 không đạt; hoặc toàn bộ 16 endpoint ngừng | `try/catch`, cờ `running` trong `finally`, `statement_timeout`, `unref()`, ca kiểm thử khói; công tắc env để tắt | Có (chấp nhận "chỉ log, không health riêng") |
| Trùng giờ BR-24 giữa chấp nhận ĐX và đặt thường slot khác (R-01) | Bệnh nhân có 2 lịch giao giờ | Advisory lock theo `patient_id` trong `acceptOffer` và `bookAppointment` (hợp đồng không đổi) | Có |
| Tồn đọng LT xét theo `created_at` thay vì giờ bắt đầu (R-11, CX-02) | Slot sớm bị xét chậm, vượt ngưỡng 3 giờ, trái BR-20 | Chọn lô theo giờ bắt đầu slot tăng dần | Có (CX-02) |
| Test chập chờn do dùng chung CSDL với server dev và chạy file test song song (R-14, CX-10) | 14 test cũ đỏ giả, mất niềm tin vào nguyên tắc I | `WAITLIST_WORKER_ENABLED=false` khi test; chạy test tuần tự; kiểm phiên bản Node trước khi dùng `--test-concurrency` | Có (CX-10) |
| Đưa `createSlot`, `updateSlot` vào giao dịch đổi hành vi HT-API-10, 11 (R-12) | Phá hợp đồng 16 endpoint / 14 test | Giữ thứ tự lỗi; `npm test` sau từng bước (GA-4) | Không |
| Xác thực demo giả mạo được, lộ mức ưu tiên / ghi chú (R-05) | Lộ dữ liệu nhạy cảm nếu dùng dữ liệu thật | Chấp nhận cho demo (R-08); BR-43 cấm dữ liệu thật; ghi điều kiện trước go-live | Có (xác nhận lại R-08) |
| Slot giữ tới 2,5 giờ, tham số Q13, Q15 Assumed (R-22) | Giảm tỷ lệ lấp slot sát giờ | Tham số env, đo bằng mốc BR-44 | Có (CX-23) |

---

## 5.2 Requirement Traceability Review

Vai trò: **Software Architecture Reviewer**. Cột Component nêu thành phần chịu trách nhiệm chính (endpoint N-xx, pha T1..T3 của `worker.tick()`).

### Requirement Traceability Matrix

**User Story** (13 Must, US-03 Should, US-13, US-14, US-19 Could; US-15, US-16 [BỎ] không xét)

| Requirement | Component | Status | Notes |
|---|---|---|---|
| US-01 Staff thêm MC | N-01, `waitlistService`, `waitlistRepository`, `userRepository.findPatientAccount`, HT-API-02, `views/waitlist.js` | Có | Chưa có AC riêng (CX-22); CX-06, CX-07 |
| US-02 Staff xem danh sách chờ | N-02, `views/waitlist.js` | Có | Cảnh báo BR-38 có; chưa có AC riêng |
| US-03 Sửa mức ưu tiên (Should) | N-03, `waitlist_priority_history` | Có | Chưa có AC riêng ngoài AC-09.5 |
| US-04 Staff hủy MC | N-04, `waitlistService.cancelEntry` | Có | Nhánh MC `offered` theo E10; chưa có AC riêng |
| US-05 Tự chọn bệnh nhân, gửi ĐX | T3, `offerService.processVacancy`, `findBestCandidate`, 3 điểm ghi LT | Có | CX-02 thứ tự lô (R-11) |
| US-06 Mời người kế tiếp khi từ chối / hết hạn | T1, T3, EV-03 | Có | Độ trễ tối đa một chu kỳ 10 giây (CX-12) |
| US-07 Staff xem ĐX theo trạng thái | N-06, N-08, `views/waitlist.js` | Có | Chưa có AC riêng |
| US-08 Staff thu hồi ĐX | N-07, `offerService.revokeOffer` | Có | Phụ thuộc GA-2 (D-1); CX-05 |
| US-09 Hủy do bác sĩ / bệnh viện | N-05, `waitlistService.cancelByProvider`, `views/staff.js` | Có | CX-11, CX-15 |
| US-10 Bệnh nhân xem ĐX | N-09, `views/patient.js` | Có | Không có cập nhật tự động (BR-29 cho phép); rủi ro TH-2; chưa có AC riêng |
| US-11 Chấp nhận ĐX | N-10, `offerService.acceptOffer`, `appointmentRepository.create` (Reuse) | Một phần | Đủ AC-11.1..AC-11.12 trừ khe hở đồng thời BR-24 với HT-API-12 (R-01) |
| US-12 Từ chối ĐX | N-11, `offerService.declineOffer` | Có | AC dùng chung AC-11.4, AC-06.1, AC-06.8; chưa có AC riêng |
| US-13 Xem MC của tôi (Could) | N-12 | Có | Chưa có AC |
| US-14 Tự hủy MC (Could) | N-13 | Có | Chưa có AC riêng (dùng AC-06.2) |
| US-17 Slot không lấp được về đặt thường | T3 (E3, E4), N-08, `vacancyRepository.close` | Có | Chưa có AC riêng; CX-16, CX-18 |
| US-18 Phân biệt slot giữ / chặn giờ | `ui.js` `slotChip`, `views/staff.js`, N-06 | Một phần | Mất nhãn trong khoảng giữa hai lượt mời (CX-20); chỉ ẩn nút ở UI, API vẫn cho sửa (E6.3, E6.4 xử lý an toàn); chưa có AC riêng |
| US-19 Xem kết quả ĐX (Could) | N-09 (mọi trạng thái) | Có | Chưa có AC; CX-19 |

**Business Rule**

| Requirement | Component | Status | Notes |
|---|---|---|---|
| BR-13 Phạm vi v1 | Toàn bộ thiết kế; N-05 cho vế đổi lịch | Có | |
| BR-14 Chỉ staff thêm; cần hồ sơ + tài khoản | N-01, `requireRole`, `findPatientAccount` | Có | |
| BR-15 Trường MC, 30 ngày, 1 MC/chuyên khoa | N-01, U-3 | Có | CX-07, CX-17 |
| BR-16 Ba mức ưu tiên | N-01, N-03, `config` | Có | CX-06 |
| BR-17 Sự kiện kích hoạt | HT-API-10, 11, 16 (EV-01), EV-03, T3 | Có | Không ghi LT cho BR-33, thu hồi (D-10) |
| BR-18 Điều kiện phù hợp | `findBestCandidate` | Có | CX-08 (loại vĩnh viễn theo bệnh nhân) |
| BR-19 Thứ tự chọn | `findBestCandidate` ORDER BY | Có | Q4 Assumed (CX-23) |
| BR-20 1 ĐX/slot, 1 ĐX/bệnh nhân, slot sớm trước | U-1, U-2, T3 | Một phần | Thứ tự slot sớm chỉ đúng trong lô (CX-02, R-11) |
| BR-21 ≥ 3 giờ, tối đa 5 lượt | T3 (M4), `config` | Có | Q15 Assumed |
| BR-22 Giữ chỗ `booked`, đặt thường 409 | M6, HT-API-12 (Reuse), N-06 nhãn | Có | |
| BR-23 30 phút, từ chối sau hạn, hết hạn ≤ 1 phút | `expires_at`, T1, N-10/N-11 (E2.4) | Một phần | Bảo đảm 1 phút chỉ khi tiến trình chạy (D-5, R-18); CX-04; OQ-R-01 |
| BR-24 Chấp nhận có khóa, kiểm trùng giờ | N-10 | Một phần | Kiểm trùng giờ không khóa (R-01) |
| BR-25 Từ chối / hết hạn, 3 lần không phản hồi | E1, E2.3, `no_response_streak` | Có | CX-14; rủi ro nghiệp vụ TH-2 (OQ-R-02) |
| BR-26 Không lấp được, kết quả cho staff | E3, E4, N-08 | Có | |
| BR-27 Thu hồi, hủy MC | N-07, N-04, N-13 | Có | CX-05; GA-2 |
| BR-28 MC hết hạn | T2, N-02 hiển thị theo ngày | Có | CX-03 (T2 ngoài D-5) |
| BR-29 Thông báo trong ứng dụng | N-06, N-09, `main.js` "Tải lại" | Có | Không tự làm mới (TH-2) |
| BR-30 Ẩn trường nhạy cảm với bệnh nhân | DTO N-09, N-12 | Có | Cần test vắng trường (R-06) |
| BR-31 Phân quyền, sở hữu ở service | `requireRole`, `offerService`, `waitlistService` | Có | Xác thực demo giả mạo được (R-05) |
| BR-32 Múi giờ UTC+7 | SQL `at time zone 'Asia/Ho_Chi_Minh'` | Có | Frontend `today()` theo máy (R-04) |
| BR-33 Hủy do bác sĩ / bệnh viện | N-05, E12 | Có | CX-11 |
| BR-34 Giải phóng slot giữ chỉ qua thu hồi | `views/staff.js`, E6.3..E6.5 | Có | CX-01 |
| BR-35 Hợp đồng 16 endpoint không đổi; tạo ĐX tách giao dịch | D-3, ADR-008, E7 | Một phần | Chờ Business Owner / IT chấp nhận D-3 (GA-1, R-15) |
| BR-36 Cờ và lịch sử ưu tiên | N-03, N-05, `waitlist_priority_history` | Có | |
| BR-37 Hình thức mặc định, chấp nhận thất bại trùng giờ | N-10 (E9) | Có | |
| BR-38 Cảnh báo lịch cùng chuyên khoa | N-02 `appointmentWarning` | Có | |
| BR-39 Bền sau khởi động lại | `slot_vacancies` (outbox), E8, `seed.js` | Có | R-13 seed; cần test khởi động lại (chưa có AC) |
| BR-40 Chỉ mục duy nhất + test đồng thời | U-0..U-3, `tests/waitlist.test.js` | Có | Cách chạy test CX-10 |
| BR-41 ≤ 1 phút, endpoint cũ +≤ 1 giây, lỗi tiếng Việt | Chu kỳ 10 giây, `featureErrorHandler`, D-12 | Một phần | Chưa có phép đo; lỗi DB sẵn có của endpoint cũ vẫn lộ (R-09) |
| BR-42 Không mời slot quá giờ / sai giờ | T3 (E11.2) | Có | |
| BR-43 Không xóa dữ liệu, chỉ demo | Không có chức năng xóa | Có | Điều kiện trước dữ liệu thật (R-05) |
| BR-44 Mốc đo lường | `slot_vacancies.created_at/closed_at/outcome`, `slot_offers` mốc | Có | |

Tổng hợp: 17 story: 15 Có, 2 Một phần (US-11, US-18), 0 Chưa có. 32 BR: 27 Có, 5 Một phần (BR-20, BR-23, BR-24, BR-35, BR-41), 0 Chưa có.

### Missing Requirements

- Không có Requirement chức năng nào chưa có component.
- Thiếu yêu cầu NFR về **quan sát vòng xử lý** (tín hiệu sống, cảnh báo LT `open` lâu): thiết kế chỉ có log (R-16). Cần quyết định có đưa vào phạm vi không.
- Thiếu yêu cầu về **thông báo cho bệnh nhân khi MC bị hủy `no_response` hoặc hết hạn** (TH-2): BR-29 chỉ nói "kết quả" của ĐX.

### Missing Acceptance Criteria

- 8 story Must chưa có AC riêng: US-01, US-02, US-04, US-07, US-10, US-12, US-17, US-18 (CX-22, OQ-12). Thêm US-03, US-13, US-14, US-19 (không phải Must) cũng chưa có AC.
- BR chưa có AC kiểm được: BR-28 (MC hết hạn, T2), BR-30 (vắng trường nhạy cảm), BR-39 (khởi động lại giữ ĐX / giữ chỗ, seed không ghi đè), BR-41 (đo 1 phút và +1 giây), BR-38 (cảnh báo).
- AC cho kịch bản rủi ro: lỗi ghi LT ở endpoint cũ (E7.4), LT đóng `processing_error` (D-8), ranh giới hạn phản hồi (OQ-R-01).

### Missing Business Rules

Không thêm hay sửa BR trong bước này; các điểm sau cần Human / BA bổ sung rule:

- Trạng thái MC sau khi ĐX bị thu hồi (CX-05) và trạng thái slot sau khi đổi giờ slot đang giữ (CX-01).
- Cơ sở loại vĩnh viễn BR-18 (theo bệnh nhân hay MC; `conflict`, `waitlist_cancelled` có tính là "từ chối" không) (CX-08).
- MC `scheduled` có tính "đang hoạt động" cho BR-15 không (CX-17).
- Quy ước thời điểm phản hồi tại ranh giới hạn (OQ-R-01) và cách xử lý ĐX hết hạn khi bệnh nhân chưa xem (OQ-R-02).

### Unused Components

- Không phát hiện component hoặc endpoint dư thừa: 13 endpoint N-01..N-13, 4 bảng mới, `worker.js`, `config/waitlist.js`, `featureErrorHandler` đều truy vết được tới US / BR / D-xx.
- Phần tử có lý do kỹ thuật, không có BR trực tiếp (giữ, nhưng cần ghi rõ trong spec): `slot_vacancies.attempts`, `last_error` (D-8, ADR-011); chỉ mục U-4 (D-9); chỉ mục hiệu năng trên `slots`, `appointments` (BR-41, CX-13); cột dư thừa có chủ đích `no_response_streak` (AC-06.10); `worker.stop()` (chỉ cho test khói).

### Open Questions

| Mã | Câu hỏi | Đề xuất của reviewer | Ai quyết |
|---|---|---|---|
| CX-02 | Thứ tự xét LT: theo `created_at` (D-5) hay giờ bắt đầu slot (BR-20)? | Chọn lô theo giờ bắt đầu slot tăng dần, `created_at` là khóa phụ (R-11) | Người làm bài, BA |
| CX-03 | Đưa BR-28 vào pha T2 của `tick()` dù D-5 chỉ liệt kê 2 pha? | Đồng ý T2; cập nhật D-5 / ADR-010 cho khớp | Người làm bài |
| CX-21 | T3 khóa LT trước MC có gây deadlock? | Không tìm thấy chu trình chờ (R-10); đóng CX-21, ghi ngoại lệ vào ADR | Người làm bài |
| CX-10 | `node --test` chạy song song; phiên bản Node có hỗ trợ `--test-concurrency`? | `package.json` hiện chạy `node --test tests/*.test.js`, repo không ghi phiên bản Node; kiểm `node --version` trong image trước, nếu không hỗ trợ thì đặt test mới vào `tests/api.test.js` (không sửa 14 test cũ) | IT, QA |
| CX-24 / GA-1, GA-2 | D-3 (BR-35) và D-1 (Q51) do agent trả lời thay | Bắt buộc chốt trước spec | Business Owner, IT, Medical Staff |
| CX-01, CX-05, CX-08 | Trạng thái slot / MC sau thu hồi, cơ sở loại vĩnh viễn | Xem Missing Business Rules | Medical Staff |
| CX-04, CX-12 | Mã HTTP "Đề xuất đã hết hạn" (409); "mời ngay" = chu kỳ kế tiếp | Đồng ý tạm | IT, QA, BA |
| CX-22, CX-23 | 8 story Must thiếu AC; tham số Q4, Q5, Q13, Q15 Assumed, Q27 Open | Bổ sung AC trước lập task | BA, QA, Business Owner |
| OQ-R-01 | Ranh giới hạn: phản hồi bắt đầu trước hạn nhưng được xử lý sau hạn (chờ khóa) có hợp lệ? | Quy ước "thời điểm server xử lý" | Business Owner |
| OQ-R-02 | ĐX hết hạn khi bệnh nhân chưa từng xem có tính vào chuỗi 3 lần (BR-25)? Có báo bệnh nhân khi MC bị hủy `no_response`? | Cần quyết định nghiệp vụ; nếu đổi thì cập nhật BR-25 / BR-29 | Business Owner, Medical Staff |
| OQ-R-03 | Có sửa bên trong `bookAppointment` (advisory lock theo bệnh nhân) để đóng khe hở BR-24 (R-01)? | Khuyến nghị có, hợp đồng HT-API-12 không đổi | IT, người làm bài |

### Improvement Suggestions

1. Chọn lô LT theo giờ bắt đầu slot (đóng CX-02, R-11).
2. Thêm `pg_advisory_xact_lock(patient_id)` ở `acceptOffer` và `bookAppointment` (R-01) nếu nhóm chấp nhận sửa bên trong HT-API-12.
3. Bổ sung AC cho 8 story Must và cho BR-28, BR-30, BR-39, BR-41 trước khi lập spec (nguyên tắc VIII).
4. Test bắt buộc: 4 test đồng thời BR-40, test vắng trường BR-30, test chấp nhận sau hạn trước `tick()` (TH-3), test khởi động lại (BR-39), ca kiểm thử khói `worker.start()`.
5. Ghi ADR-008..011 thành file, bổ sung vào ADR-009 ngoại lệ thứ tự khóa (CX-21) và pha T2 (CX-03).
6. Frontend: đếm ngược theo `expiresAt` server, tự gọi lại N-09 khi mở tab (TH-2, R-04).
7. Đếm số lần `23505` liên tiếp cho mỗi LT để tránh kẹt vĩnh viễn (R-19).
8. Chỉ log mã lỗi và thông điệp đã lọc, không log tham số SQL (R-08).

---

Bỏ qua Human checkpoint theo yêu cầu người làm bài; các mục "Human cần quyết định" cần nhóm chốt trước khi lập spec.
