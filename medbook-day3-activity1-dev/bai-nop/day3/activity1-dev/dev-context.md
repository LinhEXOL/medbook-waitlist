# Development Context: Selected Task "Luồng P1 đầu cuối của Waiting List"

Bước 2 của Activity 1 (Session 3), tương ứng Bước 1 "Xây dựng Development Context" trong WB-3. Chỉ chứa thông tin liên quan trực tiếp tới Selected Task T01..T18 trong `task-plan.md`. Mỗi mục có nguồn. Nội dung chưa đủ căn cứ ghi `[CẦN XÁC NHẬN]`.

Nguồn viết tắt: **RQ** = `bai-nop/day2/activity1-requirement/`, **AB** = `bai-nop/day2/activity2-architecture/ArchitectureBlueprint.md`, **AD** = `.../ArchitectureDecision.md`, **CTX** = `context/boi-canh-chung/`.

## 1. Mục tiêu và phạm vi

| Nội dung | Chi tiết | Nguồn |
|---|---|---|
| Mục tiêu | Khi một slot trở nên trống (hủy lịch, mở lại slot đang chặn, thêm slot mới), hệ thống tự chọn bệnh nhân phù hợp nhất trong danh sách chờ, giữ chỗ và gửi đề xuất trong ứng dụng; bệnh nhân chấp nhận / từ chối trong 30 phút; hết hạn thì mời người kế tiếp | RQ BusinessProblem, BR-17..BR-26; AB 2.1 |
| Trong phạm vi | T01..T18: migration, 3 repository, `offerService`, `waitlistService` (tạo, liệt kê), hook ở `cancelAppointment` / `createSlot` / `updateSlot`, `worker.tick()` (T1 hết hạn đề xuất, T3 xét lần trống), endpoint N-01, N-02, N-06, N-09, N-10, N-11, UI tối thiểu, test | `task-plan.md` mục 6 |
| Ngoài phạm vi | N-03, N-04, N-05, N-07, N-08, N-12, N-13; pha T2 (hết hạn mục chờ, BR-28); ADR file; tài liệu `doc/` | `task-plan.md` T19..T24 |
| User Story | US-01, 02, 05, 06, 07, 10, 11, 12, 18 (một phần) | RQ UserStories |
| AC chính | AC-05.1..05.7, AC-05.9, AC-05.10, AC-06.1, 06.4, 06.5, AC-11.1..11.9, AC-11.11, AC-11.12 | RQ AcceptanceCriteria |

## 2. Business Rules cần hiện thực

### 2.1 BR mới

| BR | Nội dung rút gọn | Hiện thực ở | Nguồn |
|---|---|---|---|
| BR-14 | Chỉ staff thêm mục chờ; bệnh nhân phải có hồ sơ + tài khoản patient | `waitlistService.createEntry`, `userRepository.findPatientAccount` | RQ |
| BR-15 | Mục chờ: chuyên khoa bắt buộc, bác sĩ tùy chọn, từ ngày / đến ngày (≤ 30 ngày sau ngày tạo), hình thức, mức ưu tiên, ghi chú ≤ 200; 1 mục hoạt động / bệnh nhân / chuyên khoa | `waitlistService.createEntry`, chỉ mục `one_active_waitlist_per_patient_specialization` | RQ, AB 5.1 |
| BR-16, BR-36 | 3 mức ưu tiên (1 Khẩn, 2 Cao, 3 Thường mặc định); mỗi lần gán lưu lịch sử với lý do bắt buộc | `waitlistService.createEntry` ghi `waitlist_priority_history` | RQ (Q5 Assumed) |
| BR-17 | Kích hoạt khi slot thành `available` do hủy lịch (kể cả `confirmed`), mở lại slot, thêm slot; và khi đề xuất bị từ chối / hết hạn. Không kích hoạt khi thu hồi | `openVacancy` trong giao dịch gốc; T3 xét lại lần trống còn mở | RQ, AD D-3, D-10 |
| BR-18 | Ứng viên: mục chờ `waiting`; đúng bác sĩ (nếu chỉ định) hoặc chuyên khoa; ngày slot trong khoảng; không lịch trùng giờ; không giữ đề xuất khác; chưa từ chối / bỏ lỡ slot này | `waitlistRepository.findBestCandidate` (SQL AB 5.3) | RQ |
| BR-19 | Thứ tự: mức ưu tiên → cờ bị ảnh hưởng → chỉ định đúng bác sĩ → vào danh sách sớm hơn → id nhỏ hơn | `order by` trong `findBestCandidate` | RQ (Q4 Assumed) |
| BR-20, BR-40 | 1 đề xuất chờ / slot; 1 đề xuất chờ / bệnh nhân; nhiều lần trống thì slot sớm hơn trước | chỉ mục duy nhất từng phần; `processOpenVacancies` sắp theo giờ bắt đầu | RQ, AB 3.4 |
| BR-21 | Chỉ tạo đề xuất khi còn ≥ 3 giờ; tối đa 5 lượt / lần trống; tham số từ env | `offerService.processVacancy`, `config/waitlist.js` | RQ (Q15 Assumed) |
| BR-22 | Giữ chỗ: slot `booked` không lịch hẹn, trong giao dịch có khóa dòng; đặt thường nhận 409 | `processVacancy` | RQ |
| BR-23 | Hạn 30 phút; phản hồi sau hạn: "Đề xuất đã hết hạn"; quá hạn được xử lý ≤ 1 phút | `expires_at`; `acceptOffer` / `declineOffer` so `now()`; T1 mỗi 10 giây | RQ (Q13 Assumed), AD D-5 |
| BR-24 | Chấp nhận trong giao dịch: slot vẫn giữ đúng đề xuất, không trùng giờ; tạo lịch `booked`; đề xuất `accepted`; mục chờ `scheduled`; lỗi "Khung giờ không còn khả dụng" | `offerService.acceptOffer` | RQ |
| BR-25 | Từ chối / hết hạn: giữ vị trí, không mời lại slot đó; 3 lần hết hạn liên tiếp → mục chờ `cancelled` (`no_response`) | `declineOffer`, `expireDueOffers`, `no_response_streak` | RQ |
| BR-26 | Hết ứng viên / 5 lượt / sát giờ: slot về `available`, lần trống đóng kèm kết quả | `processVacancy` | RQ |
| BR-29, BR-30, BR-31 | Thông báo chỉ trong app; DTO bệnh nhân không có ưu tiên / cờ / ghi chú / người tạo; kiểm sở hữu ở service | `offerRepository.listForPatient`, `acceptOffer` / `declineOffer` kiểm `patient_id` | RQ |
| BR-32 | So sánh thời gian theo `Asia/Ho_Chi_Minh` | SQL: `(s.date + s.start_time) at time zone 'Asia/Ho_Chi_Minh'`; `(now() at time zone 'Asia/Ho_Chi_Minh')::date` | RQ, CTX 08 HT-GAP-23 |
| BR-34 | Slot đang giữ bị mở lại / đổi giờ qua `PUT /api/slots/:id`: đề xuất chờ → `revoked` (`slot_changed`), lần trống cũ đóng; chấp nhận kiểm ảnh chụp ngày giờ | `slotService.updateSlot`, `acceptOffer` | RQ |
| BR-35 | 16 endpoint giữ hợp đồng; lần trống ghi trong giao dịch gốc; tạo đề xuất là giao dịch tách | hook chỉ INSERT lần trống; T3 tạo đề xuất | RQ, AD D-3 |
| BR-37 | Không gửi hình thức → dùng của mục chờ; trùng giờ khi chấp nhận → `declined` (`conflict`) và mời tiếp; 404 / 400 / 409 theo thông báo cố định | `acceptOffer` | RQ |
| BR-39 | Seed không ghi đè dữ liệu mới, không mở lại slot đang giữ; lần trống chưa xét được xét lại sau khởi động lại | `seed.js`, `vacancyRepository.listUnconsidered` | RQ, AD D-4 |
| BR-41 | Lỗi endpoint mới bằng tiếng Việt, không lộ SQL | `featureErrorHandler` | RQ, AD D-7 |
| BR-42 | Không đề xuất cho slot đã qua giờ bắt đầu hoặc giờ kết thúc ≤ giờ bắt đầu | `processVacancy` | RQ |
| BR-44 | Lưu mốc: `slot_vacancies.created_at / closed_at / outcome`, `slot_offers.created_at / responded_at / resolved_at` | migration | RQ |

### 2.2 Quy tắc hiện có không được làm sai lệch (HT-BR, CTX 02)

| HT-BR | Nội dung | Ảnh hưởng |
|---|---|---|
| HT-BR-05, 06 | Chỉ đặt slot `available`; đặt thành công → lịch + slot `booked` | Slot giữ chỗ là `booked` nên tự trả 409 ở luồng đặt thường (không sửa `bookAppointment`) |
| HT-BR-07, 08 | 1 lịch hoạt động / slot (unique index), đặt đồng thời chỉ 1 thành công | Lịch tạo từ đề xuất dùng lại `appointmentRepository.create`; chỉ mục cũ vẫn là lớp chặn cuối |
| HT-BR-09 | Hủy lịch: lịch `cancelled`, slot `available`; bệnh nhân chỉ hủy lịch của mình | Thêm 1 INSERT lần trống trong cùng giao dịch, không đổi phản hồi |
| HT-BR-10 | Chỉ staff xác nhận `booked → confirmed` | Lịch từ đề xuất xác nhận như lịch thường |
| HT-BR-14, 15, 16 | Staff thêm slot, sửa slot (không mở lại slot có lịch hoạt động → 409), chặn giờ | Giữ thứ tự lỗi 400 / 409 / 404, giữ cả hành vi `id` trong body ghi đè (HT-GAP-07, không sửa) |

## 3. Module, file, hàm liên quan

| Thành phần | Liên hệ với task | Cách dùng | Nguồn |
|---|---|---|---|
| `src/db/pool.js` `getClient()`, `query()` | Giao dịch, truy vấn | Reuse | Code |
| `src/errors.js` `httpError(status, message)` | Lỗi nghiệp vụ | Reuse | Code |
| `src/utils/validate.js` `toInt`, `required` | Kiểm đầu vào | Reuse (giữ hạn chế `parseInt`, HT-GAP-11) | Code |
| `src/middleware/demoAuth.js`, `requireRole.js` | `req.user = { id, role, patientId }`; 403 "Không đủ quyền" | Reuse cho route mới | Code |
| `appointmentService.cancelAppointment` (dòng 58..83) | Điểm kích hoạt chính | Extend: sau `slotRepository.updateStatus(client, slot, 'available')` gọi `vacancyRepository.openVacancy(client, slotId, 'appointment_cancelled')` | Code, AB 1.1 |
| `appointmentService.bookAppointment` | Mẫu giao dịch: `begin` → `findForUpdate` → kiểm → ghi → `commit`, `rollback` trong `catch`, `release` trong `finally` | Mẫu cho service mới; không sửa | Code, `doc/backend-flows.md` |
| `slotService.createSlot`, `updateSlot` | Kích hoạt `slot_created`, `slot_reopened`; BR-34 | Extend: đưa vào giao dịch có khóa dòng; giữ thứ tự lỗi | Code, AB 1.1 |
| `slotRepository.findForUpdate` (chỉ trả `id, status`) | Thiếu dữ liệu cho BR-34, BR-42 | Thêm `findForUpdateDetailed(client, id)`; thêm `insertSlot(client, ...)`, `updateSlotTx(client, ...)` | Code, ImpactAnalysis |
| `appointmentRepository.create`, `findDetailedById`, `countActiveBySlot` | Tạo lịch từ đề xuất | Reuse; `countActiveBySlot` thêm tham số `client` tùy chọn; thêm `hasOverlappingActive(client, ...)` | Code |
| `userRepository` | BR-14 | Thêm `findPatientAccount(patientId)` | Code |
| `server.js` | Mount router mới trước handler 404 `/api`; `worker.start()` trong `start()` sau `listen` | Extend; không sửa bộ xử lý lỗi toàn cục | Code, AD D-6, D-7 |
| `src/db/seed.js` `resetData()` | Test truncate | Thêm 4 bảng mới; upsert slot mẫu bỏ qua slot có lần trống mở | Code, AB 5.4 |
| `public/js/api.js` `api()`, `escapeHtml`, `toast` | UI gọi API | Reuse | Code |
| `public/js/views/staff.js` `loadManageSlots` | Nhãn slot đang giữ | Extend | Code |
| `public/js/views/patient.js` | Thẻ đề xuất | Extend | Code |
| `public/js/views/login.js` `state.users` | Chọn bệnh nhân khi thêm mục chờ | Reuse (lọc `role = patient`) | Code, AB 1.2 |

## 4. Dữ liệu, DTO, trạng thái

| Thực thể | Trạng thái | Chuyển trạng thái chính | Nguồn |
|---|---|---|---|
| `waitlist_entries` | `waiting`, `offered`, `scheduled`, `cancelled`, `expired` | waiting → offered (tạo đề xuất); offered → waiting (từ chối / hết hạn / thu hồi); offered → scheduled (chấp nhận); offered → cancelled (`no_response`, lần hết hạn thứ 3) | AB 3.2, 5.1 |
| `slot_vacancies` | `open`, `closed` (+ `outcome`) | open → closed: `filled`, `unfilled_no_candidate`, `unfilled_max_offers`, `unfilled_near_start`, `slot_changed`, `slot_unavailable`, `invalid_slot`, `processing_error` | AB 5.1 |
| `slot_offers` | `pending`, `accepted`, `declined` (`patient` / `conflict`), `expired`, `revoked` (`slot_changed`) | chỉ đổi từ `pending` bằng update có điều kiện | AB 5.1 |
| `slots` | `available`, `booked` (không đổi CHECK) | giữ chỗ: available → booked không lịch; hết ứng viên: booked → available | AB S-2 |

DTO bệnh nhân (N-09): `id, status, reason (chỉ khi conflict), doctorName, specialization, room, date, startTime, endTime, expiresAt, defaultType, createdAt, respondedAt` (BR-30). DTO staff (N-06): thêm `patientName, waitlistEntryId, slotId, reason, resolvedAt`.

DDL: dùng nguyên khối SQL ở AB 5.1. Truy vấn chọn ứng viên: AB 5.3.

## 5. Chiến lược lập trình

| Câu hỏi | Quyết định | Nguồn |
|---|---|---|
| Offer Engine được gọi ở đâu? | Không gọi đồng bộ từ service cũ. Service cũ chỉ ghi "lần trống" (outbox) trong giao dịch gốc; `worker.tick()` (mỗi 10 giây, trong tiến trình web) gọi `offerService.processOpenVacancies()`. Từ chối gọi lại `processVacancy` ngay sau commit để mời người kế tiếp không phải chờ chu kỳ | AD ADR-008, ADR-009, D-3 |
| Giao dịch và khóa | Mỗi lần trống xử lý trong một giao dịch; thứ tự khóa: lịch → slot → đề xuất → mục chờ → lần trống; slot khóa `for update skip locked` trong vòng xử lý; mục chờ chọn `for update of w skip locked`; mọi chuyển trạng thái `update ... where status = '...' returning` | AD D-9, AB 3.4, nguyên tắc V |
| Sweeper | `tick()` = T1 (`expireDueOffers`, mỗi đề xuất một giao dịch) + T3 (`processOpenVacancies`). Cờ chống chạy chồng, `try/catch`, `setInterval(...).unref()`. Chu kỳ `WAITLIST_TICK_SECONDS` (1..59, mặc định 10). Test gọi `tick()` trực tiếp, không qua `start()` | AD D-5, D-6, D-11 |
| Lỗi | Router mới có `featureErrorHandler`: lỗi có `statusCode` giữ nguyên; `23505` → 409 "Dữ liệu vừa được thay đổi bởi thao tác khác, vui lòng thử lại"; còn lại → 500 "Lỗi hệ thống, vui lòng thử lại" | AD D-7 |
| Hết hạn khi có phản hồi trước khi T1 chạy | Chấp nhận / từ chối so `expires_at < now()` và trả 409 "Đề xuất đã hết hạn"; không tự xử lý hết hạn trong request (để T1 làm) | RQ BR-23, Q34 |

## 6. Ràng buộc (8 nguyên tắc, CTX 10) áp dụng cho task

| Nguyên tắc | Áp dụng cụ thể |
|---|---|
| I. Không phá hợp đồng | Không sửa request / response / mã lỗi của 16 endpoint; 14 test `tests/api.test.js` không được sửa và phải xanh |
| II. Không thêm dependency | Chỉ `express`, `pg`; bộ hẹn giờ dùng `setInterval` có sẵn |
| III. Phân lớp | Route chỉ gọi service; service không gọi service khác (`slotService` tự thu hồi đề xuất qua repository, không gọi `offerService`); `worker.js` là entry point như route |
| IV. SQL tham số hóa | Mọi giá trị qua `$n`; không nối chuỗi |
| V. Đồng thời | Đổi `slots.status` chỉ trong giao dịch có khóa dòng; chỉ mục duy nhất từng phần là lớp chặn cuối |
| VI. Rule có mã | Mỗi nhánh nghiệp vụ trong code ghi chú mã BR |
| VII. Tài liệu trước | Khi phát hiện tài liệu sai trong lúc code: ghi vào `coding-log.md` và mục "Cần xác nhận", không tự đổi rule |
| VIII. Test từ AC | `tests/waitlist.test.js` viết theo AC, mỗi test có chú thích AC; có test đồng thời |

## 7. Quy ước lập trình (rút từ code hiện có)

- CommonJS, `async/await`, dấu chấm phẩy, nháy kép, 2 khoảng trắng.
- Route: `try { res.json({ data }) } catch (error) { next(error) }`; tạo mới trả `201`.
- Lỗi: `throw httpError(status, "Thông báo tiếng Việt")`; phản hồi `{ error }`.
- Repository: SQL nhiều dòng trong template string, đổi tên cột sang camelCase bằng `as "camelCase"`, ngày `to_char(..., 'YYYY-MM-DD')`, giờ `to_char(..., 'HH24:MI')`.
- Hàm repository dùng trong giao dịch nhận `client` làm tham số đầu.

## 8. Dependency và rủi ro kỹ thuật

| Mã | Nội dung | Ứng phó |
|---|---|---|
| D-1 | `node --test tests/*.test.js` chạy 2 file song song trên 1 CSDL (cả hai `truncate`) | Script test thêm `--test-concurrency=1` [CẦN XÁC NHẬN: đổi `package.json` script là thay đổi cấu hình, không phải dependency] |
| R-1 | HT-API-12 không kiểm trùng giờ: bệnh nhân có thể đặt thường một lịch trùng giờ đúng lúc đang chấp nhận đề xuất | Ngoài phạm vi (R-12 chấp nhận rủi ro v1); `acceptOffer` kiểm trùng giờ trong giao dịch nhưng không khóa được lịch chưa tồn tại. Ghi vào review |
| R-2 | Múi giờ | Luôn so sánh trong SQL với `at time zone 'Asia/Ho_Chi_Minh'` |
| R-3 | Sandbox không có `express` / `pg` từ npm | Test bằng shim chỉ trong sandbox; nhóm chạy lại trên máy thật |

## 9. Giả định và câu hỏi cần Human xác nhận

| Mã | Nội dung | Trạng thái |
|---|---|---|
| CX-02 | Lô lần trống lấy theo `created_at` rồi xử lý theo giờ bắt đầu slot (AB) | Theo AB, [CẦN XÁC NHẬN] |
| CX-04 | "Đề xuất đã hết hạn" trả HTTP 409 | Theo AB, [CẦN XÁC NHẬN] |
| CX-14 | Ngưỡng 3 lần không phản hồi là hằng số, không env | Theo AB, [CẦN XÁC NHẬN] |
| A-1 | 30 phút / 3 giờ / 5 lượt (Q13, Q15, Q43 Assumed) | Dùng mặc định, cấu hình bằng env |
| A-2 | Từ chối kích hoạt mời người kế tiếp ngay (không chờ `tick()`) | Đề xuất của AI để đạt BR-41 "1 phút" khi tắt vòng; [CẦN XÁC NHẬN] |

## Phê duyệt chiến lược lập trình

`[CẦN XÁC NHẬN] Approved - <tên> - <ngày>`
