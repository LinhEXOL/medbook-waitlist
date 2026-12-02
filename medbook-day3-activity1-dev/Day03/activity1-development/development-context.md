# Development Context (Task Context): CT-02 "Tự động đề xuất khi slot trống"

WB-3, Activity 1, Bước 1. Vai trò AI: Senior Full-Stack Software Engineer. Không sinh mã nguồn và không lập kế hoạch coding ở bước này. Chỉ chứa thông tin liên quan trực tiếp tới coding task đã chọn; mỗi nội dung nêu thành phần, mối liên hệ với task, cách dùng / thay đổi và căn cứ. Nội dung chưa đủ căn cứ được đánh dấu để nhóm xác nhận (kết quả xác nhận ở mục Human Review).

**Coding task**
- Task ID: CT-02 (kèm phần tối thiểu của CT-01, CT-03, CT-04, CT-05 theo `task-plan.md` mục 3)
- Task name: Tự động đề xuất khi slot trống
- Task objective: khi slot trống, hệ thống chọn bệnh nhân phù hợp nhất trong danh sách chờ, giữ chỗ và gửi đề xuất; bệnh nhân chấp nhận / từ chối; hết hạn thì mời người kế tiếp
- Related User Story: US-05 (chính); US-01, 02, 06, 07, 10, 11, 12, 18

Nguồn viết tắt: **RQ** = `bai-nop/day2/activity1-requirement/`, **AB** = `bai-nop/day2/activity2-architecture/ArchitectureBlueprint.md`, **AD** = `.../ArchitectureDecision.md`, **CTX** = `context/boi-canh-chung/`.

## 1. Requirement, User Story và Acceptance Criteria liên quan

| Nội dung | Chi tiết | Nguồn |
|---|---|---|
| Mục tiêu | Khi một slot trở nên trống (hủy lịch, mở lại slot đang chặn, thêm slot mới), hệ thống tự chọn bệnh nhân phù hợp nhất trong danh sách chờ, giữ chỗ và gửi đề xuất trong ứng dụng; bệnh nhân chấp nhận / từ chối trong 30 phút; hết hạn thì mời người kế tiếp | RQ BusinessProblem, BR-17..BR-26; AB 2.1 |
| Trong phạm vi | Migration, 3 repository, `offerService`, `waitlistService` (tạo, liệt kê), hook ở `cancelAppointment` / `createSlot` / `updateSlot`, `worker.tick()` (T1 hết hạn đề xuất, T3 xét lần trống), endpoint N-01, N-02, N-06, N-09, N-10, N-11, UI tối thiểu, test | `task-plan.md` mục 3 |
| Ngoài phạm vi | N-03, N-04, N-05, N-07, N-08, N-12, N-13; pha T2 (hết hạn mục chờ, BR-28); ADR file; tài liệu `doc/` | `task-plan.md` CT-05 (N-07), CT-06, CT-07, CT-08 |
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

## 3. Module, màn hình, UI component; service, API, utility; file mã nguồn cần xem xét

Cột "Liên hệ với task" là mối liên hệ; "Cách dùng" là dự kiến tái sử dụng / thay đổi; "Nguồn" là căn cứ.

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

## 4. Data entity, DTO và trạng thái dữ liệu

| Thực thể | Trạng thái | Chuyển trạng thái chính | Nguồn |
|---|---|---|---|
| `waitlist_entries` | `waiting`, `offered`, `scheduled`, `cancelled`, `expired` | waiting → offered (tạo đề xuất); offered → waiting (từ chối / hết hạn / thu hồi); offered → scheduled (chấp nhận); offered → cancelled (`no_response`, lần hết hạn thứ 3) | AB 3.2, 5.1 |
| `slot_vacancies` | `open`, `closed` (+ `outcome`) | open → closed: `filled`, `unfilled_no_candidate`, `unfilled_max_offers`, `unfilled_near_start`, `slot_changed`, `slot_unavailable`, `invalid_slot`, `processing_error` | AB 5.1 |
| `slot_offers` | `pending`, `accepted`, `declined` (`patient` / `conflict`), `expired`, `revoked` (`slot_changed`) | chỉ đổi từ `pending` bằng update có điều kiện | AB 5.1 |
| `slots` | `available`, `booked` (không đổi CHECK) | giữ chỗ: available → booked không lịch; hết ứng viên: booked → available | AB S-2 |

DTO bệnh nhân (N-09): `id, status, reason (chỉ khi conflict), doctorName, specialization, room, date, startTime, endTime, expiresAt, defaultType, createdAt, respondedAt` (BR-30). DTO staff (N-06): thêm `patientName, waitlistEntryId, slotId, reason, resolvedAt`.

DDL: dùng nguyên khối SQL ở AB 5.1. Truy vấn chọn ứng viên: AB 5.3.

## 5. Coding conventions và technical constraints

### 5.1 Ràng buộc (8 nguyên tắc, CTX 10) áp dụng cho task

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

### 5.2 Quy ước lập trình (rút từ code hiện có)

- CommonJS, `async/await`, dấu chấm phẩy, nháy kép, 2 khoảng trắng.
- Route: `try { res.json({ data }) } catch (error) { next(error) }`; tạo mới trả `201`.
- Lỗi: `throw httpError(status, "Thông báo tiếng Việt")`; phản hồi `{ error }`.
- Repository: SQL nhiều dòng trong template string, đổi tên cột sang camelCase bằng `as "camelCase"`, ngày `to_char(..., 'YYYY-MM-DD')`, giờ `to_char(..., 'HH24:MI')`.
- Hàm repository dùng trong giao dịch nhận `client` làm tham số đầu.

## 6. Dependencies và technical risks

| Mã | Nội dung | Ứng phó |
|---|---|---|
| D-1 | `node --test tests/*.test.js` chạy 2 file song song trên 1 CSDL (cả hai `truncate`) | Script test thêm `--test-concurrency=1` (nhóm xác nhận: chỉ đổi script, không thêm dependency) |
| R-1 | HT-API-12 không kiểm trùng giờ: bệnh nhân có thể đặt thường một lịch trùng giờ đúng lúc đang chấp nhận đề xuất | Ngoài phạm vi (R-12 chấp nhận rủi ro v1); `acceptOffer` kiểm trùng giờ trong giao dịch nhưng không khóa được lịch chưa tồn tại. Ghi vào review |
| R-2 | Múi giờ | Luôn so sánh trong SQL với `at time zone 'Asia/Ho_Chi_Minh'` |
| R-3 | Sandbox không có `express` / `pg` từ npm | Test bằng shim chỉ trong sandbox; nhóm chạy lại trên máy thật |

## 7. Assumptions, thông tin còn thiếu, câu hỏi cần Human xác nhận

| Mã | Nội dung | Trạng thái |
|---|---|---|
| CX-02 | Lô lần trống lấy theo `created_at` rồi xử lý theo giờ bắt đầu slot (AB) | Theo AB, nhóm xác nhận |
| CX-04 | "Đề xuất đã hết hạn" trả HTTP 409 | Theo AB, nhóm xác nhận |
| CX-14 | Ngưỡng 3 lần không phản hồi là hằng số, không env | Theo AB, nhóm xác nhận |
| A-1 | 30 phút / 3 giờ / 5 lượt (Q13, Q15, Q43 Assumed) | Dùng mặc định, cấu hình bằng env |

## Human Review (Human điền)

Nhóm đã review ngày 2026-12-02. Kết quả: Development Context đủ và đúng để chuyển sang Bước 2.


- [x] Task Context có bám đúng coding task đã lựa chọn không?
- [x] Có thông tin nào không liên quan hoặc làm context trở nên quá rộng không? Không. Context chỉ gồm US, AC, BR và file liên quan tới CT-02.
- [x] User Story, Acceptance Criteria và Business Rules liên quan đã được xác định đầy đủ chưa?
- [x] AI có xác định đúng module, UI component, service và API liên quan không?
- [x] Các thành phần hiện có có được ưu tiên tái sử dụng hợp lý không?
- [x] Data entity, DTO và trạng thái dữ liệu có nhất quán với Business Rules và API Contract không?
- [x] AI có đề xuất thay đổi nào vượt ngoài phạm vi coding task không? Không, ngoài việc đổi script test (D-1) đã được nhóm chấp nhận.
- [x] Coding conventions và technical constraints có phù hợp với source code hiện tại không?
- [x] Dependencies và technical risks quan trọng đã được nhận diện chưa?
- [x] Có assumption nào do AI tự tạo ra mà chưa được Human xác nhận không? Không còn. Các giả định D-1, CX-02, CX-04, CX-14 đã được nhóm xác nhận.
- [x] Các thông tin còn thiếu hoặc câu hỏi mở đã được đánh dấu rõ chưa?
- [x] Task Context đã đủ và đúng để chuyển sang AI-Assisted Coding chưa?
