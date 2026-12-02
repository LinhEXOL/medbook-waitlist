# Bước 4: Architecture Blueprint

Chức năng: **Dynamic Appointment Rescheduling & Waiting List Management** (MedBook). Vai trò: Software Architect (AI), chi tiết hóa Architecture Decision đã được Human phê duyệt có điều kiện ở Bước 3.

## Phạm vi và nguồn

- Input chính: `ArchitectureDecision.md` mục 6 (phương án **C' rút gọn**, quyết định D-1..D-12, ADR-008..ADR-011, giả định GA-1..GA-10, rủi ro R-D1..R-D8); `ImpactAnalysis.md` (Task-specific Context, ma trận dòng 1..35, RK-1..RK-14, OQ-01..OQ-13); `ArchitectureAlternatives.md` (điểm chung bắt buộc 1..14).
- Requirement Context Activity 1 (chỉ đọc): `BusinessRules.md` (BR-13..BR-44, đã cập nhật Q51, BR-23, BR-27, BR-35, BR-39 theo D-1, D-3, D-4, D-5), `AcceptanceCriteria.md` (AC-05.x, AC-06.x, AC-11.x, AC-09.x), `UserStories.md`, `PrioritizedBacklog.md`.
- Current System Context chỉ tra khi cần làm rõ interface: `server.js`, `src/db/migrate.js`, `seed.js`, `pool.js`, `src/services/appointmentService.js`, `slotService.js`, `src/repositories/*.js`, `src/routes/*.js`, `src/middleware/*.js`, `tests/api.test.js`, `public/index.html`, `public/js/main.js`, `state.js`, `ui.js`, `views/staff.js`.
- Story trong phạm vi: 13 Must (US-01, 02, 04, 05, 06, 07, 08, 09, 10, 11, 12, 17, 18), US-03 (Should), US-13, US-14, US-19 (Could). Không thiết kế US-15, US-16 [BỎ].
- Không thêm Requirement / BR. Chỗ thiếu thông tin ghi **Cần xác nhận** và gom ở mục 7 (mã CX-xx). Ràng buộc bất biến I..VIII (file 10) và ADR-001..011 được giữ.

---

## 0. Tóm tắt quyết định và high-level diagram

### 0.1 Tóm tắt

| # | Quyết định thiết kế ở Bước 4 | Căn cứ |
|---|---|---|
| S-1 | **Bốn bảng mới, không bảng nào khác**: `waitlist_entries` (mục chờ), `waitlist_priority_history` (lịch sử ưu tiên), `slot_vacancies` (lần trống, kiêm outbox), `slot_offers` (đề xuất). Đúng nhóm dữ liệu của điểm chung 3; không có bảng `vacancy_events` riêng | ADR-008, RB-8, BR-15, BR-36, BR-44, BR-34, BR-23 |
| S-2 | `slots`, `appointments` **không đổi cột, không đổi CHECK**; giữ chỗ là `slots.status = 'booked'` không lịch hẹn và có đề xuất `pending` | BR-22, ADR-003, điểm chung 1, 3 |
| S-3 | Hai service mới: `offerService` (chủ sở hữu BR-17..BR-27, BR-34, BR-37) và `waitlistService` (BR-14..BR-16, BR-28, BR-33, BR-36, BR-38, hủy mục chờ). Service cũ và service mới chỉ gọi repository; không service nào gọi service khác | D-2, nguyên tắc III, VI |
| S-4 | `src/worker.js` là entry point (như route): `tick()` gồm T1 hết hạn đề xuất, T2 hết hạn mục chờ, T3 xét lần trống mở không có đề xuất chờ; `start()` chỉ gọi trong `server.js` `start()` | D-5, D-6, ADR-009, ADR-010 |
| S-5 | Ba điểm ghi lần trống trong giao dịch gốc: HT-API-16 (`cancelAppointment`), HT-API-11 (`updateSlot` khi slot **chuyển** `booked` sang `available`), HT-API-10 (`createSlot`). `createSlot`, `updateSlot` được đưa vào giao dịch; hợp đồng 3 endpoint không đổi | D-3, D-10, ADR-008, OQ-04 |
| S-6 | 13 endpoint mới dưới `/api` (mục 4.1); 0 endpoint cũ đổi hợp đồng; nhãn "đang giữ cho đề xuất" lấy từ endpoint mới, không thêm trường vào `slotSelect` | Nguyên tắc I, OQ-02, điểm chung 2 |
| S-7 | Đồng thời: 4 chỉ mục duy nhất từng phần (3 của BR-40, 1 kỹ thuật "một lần trống mở mỗi slot"), update có điều kiện cho mọi chuyển trạng thái, khóa dòng theo thứ tự **lịch, slot, đề xuất, mục chờ, lần trống**, `for update skip locked` trong vòng xử lý | D-9, BR-40, nguyên tắc V, RK-1 |
| S-8 | Lỗi endpoint mới qua middleware lỗi riêng của router mới (tiếng Việt, không lộ SQL); lỗi ghi lần trống trong endpoint cũ thành `httpError(500, "Lỗi hệ thống, vui lòng thử lại")`; không sửa bộ xử lý lỗi toàn cục | D-7, ADR-011, OQ-03 |
| S-9 | Frontend: sửa `index.html`, `main.js`, `state.js`, `ui.js`, `views/staff.js`, `views/patient.js`; thêm một view `views/waitlist.js` cho staff; Reuse `api.js`, `login.js` | Điểm chung 11, 14; Impact dòng 28, 31..35; ADR-007 |

### 0.2 High-level diagram

```mermaid
flowchart LR
  subgraph FE["Frontend public/ (vanilla, ADR-007)"]
    PV["views/patient.js (Extend): đề xuất, mục chờ của tôi"]
    SV["views/staff.js (Extend): nhãn giữ chỗ, Hủy do bác sĩ / bệnh viện"]
    WV["views/waitlist.js (New): danh sách chờ, đề xuất, kết quả lần trống"]
    API["js/api.js (Reuse)"]
  end
  PV --> API
  SV --> API
  WV --> API

  subgraph WEB["Tiến trình web duy nhất (server.js)"]
    OR["Route cũ (Reuse): auth, doctors, appointments"]
    NR["Route mới (New): waitlist.routes, offers.routes + featureErrorHandler"]
    MW["demoAuth, requireRole (Reuse)"]
    AS["appointmentService (Extend)"]
    SS["slotService (Extend)"]
    WS["waitlistService (New)"]
    OS["offerService (New)"]
    WK["worker.js (New): start(), tick()"]
    REPO["Repository: slot, appointment, user (Extend); waitlist, offer, vacancy (New)"]
  end

  API -->|"HTTP, X-Demo-User-Id"| MW
  MW --> OR
  MW --> NR
  OR --> AS
  OR --> SS
  NR --> WS
  NR --> OS
  WK -->|"setInterval 10s, unref()"| OS
  WK --> WS
  AS --> REPO
  SS --> REPO
  WS --> REPO
  OS --> REPO
  REPO --> DB[("PostgreSQL: 6 bảng cũ không đổi cột + 4 bảng mới")]
  AS -.->|"cùng giao dịch gốc: ghi lần trống (outbox)"| DB
  SS -.->|"cùng giao dịch gốc: ghi lần trống"| DB
```

Đọc sơ đồ: mũi tên nét đứt là điểm **duy nhất** service cũ chạm chức năng mới (một câu INSERT qua `vacancyRepository`). Vòng xử lý đọc lần trống từ DB, không có kênh trong bộ nhớ (loại B, ADR-008).

---

## 1. Structural View

Thứ tự trình bày: Reuse, Extend, New. Cột cuối "Component liên quan" là yêu cầu của prompt gợi ý, thêm sau 4 cột template.

### 1.1 Backend

| Component | Reuse / New / Extend | Responsibility | Requirement liên quan | Component liên quan |
|---|---|---|---|---|
| `src/db/pool.js` (`getClient`, `query`) | Reuse | Kết nối, mở client cho giao dịch; worker dùng chung pool (không đổi cấu hình 10 client) | Nguyên tắc II, V; GA-8, R-D8 | Mọi repository, `worker.js` |
| `src/errors.js` (`httpError`) | Reuse | Tạo lỗi có `statusCode` cho lỗi nghiệp vụ mới | BR-37, BR-41 | Service mới, `featureErrorHandler` |
| `src/utils/validate.js` (`toInt`, `required`) | Reuse | Kiểm tham số đầu vào endpoint mới (giữ hạn chế `parseInt`, HT-GAP-11) | BR-15, BR-37 | Service mới |
| `src/middleware/demoAuth.js`, `requireRole.js` | Reuse | Gắn `req.user` (`role`, `patientId`), chặn sai vai trò bằng 403 "Không đủ quyền" | BR-31, R-08 (chấp nhận) | Route mới |
| `src/services/authService.js`, `routes/auth.routes.js` | Reuse | HT-API-02 cung cấp danh sách user cho staff chọn bệnh nhân khi thêm mục chờ | US-01, BR-14, điểm chung 14, D-12 | `views/waitlist.js` |
| `appointmentService.bookAppointment`, `confirmAppointment`, `listMyAppointments`, `listAppointmentsForStaff` | Reuse | Đặt thường nhận 409 khi slot đang giữ; lịch tạo từ đề xuất là lịch thường (hiển thị, xác nhận, hủy) | BR-22, Q14, BR-10, Q29, AC-11.10 | `slotRepository`, `appointmentRepository` |
| `doctorRepository`, `slotRepository.listAvailable`, `listAvailableByDoctor`, `listAllUpcoming`, `slotSelect`, `findDetailedById` | Reuse | Slot giữ chỗ là `booked` nên tự biến khỏi danh sách trống; HT-API-09 giữ nguyên phản hồi | BR-22, OQ-02, AC-05.1 | HT-API-06..09 |
| `appointmentService.cancelAppointment` | Extend | Trong giao dịch hiện có, sau khi slot về `available`: gọi `vacancyRepository.openVacancy(client, slotId, 'appointment_cancelled')`. Phản hồi, mã lỗi giữ nguyên | BR-17, BR-35 (D-3), BR-39, BR-44, AC-09.3, AC-05.1 | `vacancyRepository` |
| `slotService.createSlot` | Extend | Mở giao dịch mới: INSERT slot (`slotRepository.insertSlot`) + `openVacancy(..., 'slot_created')`; sau commit đọc `findDetailedById` như hiện nay (`201`, slot `available`) | BR-17, BR-42 (worker tự loại), BR-35, D-10 | `slotRepository`, `vacancyRepository` |
| `slotService.updateSlot` | Extend | Đưa vào giao dịch có khóa dòng; giữ thứ tự lỗi 400 / 409 / 404 và phản hồi. Nếu slot có đề xuất `pending` và (mở lại hoặc đổi giờ): thu hồi lý do `slot_changed`, mục chờ về `waiting`, đóng lần trống `slot_changed`. Chỉ ghi lần trống mới khi slot **chuyển** `booked` sang `available` | BR-34, AC-11.11, BR-17, D-10, G-8, OQ-04, RK-3 | `slotRepository`, `appointmentRepository`, `offerRepository`, `waitlistRepository`, `vacancyRepository` |
| `slotRepository` | Extend | Thêm `findForUpdateDetailed(client, id)` (trả `id, status, doctor_id, date, start_time, end_time`), `insertSlot(client, ...)`, `updateSlotTx(client, ...)`. Hàm cũ giữ nguyên chữ ký | BR-34, BR-22, nguyên tắc V | `slotService`, `offerService` |
| `appointmentRepository` | Extend | `countActiveBySlot(slotId, client?)` (tham số client tùy chọn, tương thích ngược); thêm `hasOverlappingActive(client, {patientId, date, startTime, endTime})`; Reuse `create`, `findForUpdate`, `updateStatus`, `findDetailedById` | BR-18, BR-24, BR-37, BR-33 | `offerService`, `waitlistService`, `slotService` |
| `userRepository` | Extend | Thêm `findPatientAccount(patientId)`: bệnh nhân có hồ sơ và user `role = patient` | BR-14, điểm chung 14 | `waitlistService` |
| `src/db/migrate.js` | Extend | Thêm 4 bảng, 10 chỉ mục (mục 5); chỉ `create ... if not exists`, không ALTER bảng cũ | BR-40, BR-41, HT-GAP-15, ADR-005 | Mọi repository mới |
| `src/db/seed.js` | Extend | `resetData()` liệt kê thêm 4 bảng mới; upsert slot mẫu và lịch mẫu bỏ qua slot có lần trống `open`; không seed dữ liệu mục chờ / đề xuất | BR-39, OQ-07, RK-4, D-11 | 14 test |
| `server.js` | Extend | `require` và `app.use("/api", ...)` hai router mới **trước** handler 404 `/api`; trong `start()` gọi `worker.start()` sau `listen`. Không sửa `/health`, không sửa bộ xử lý lỗi toàn cục | D-6, D-7, ADR-009, nguyên tắc I | `worker.js`, route mới |
| `src/config/waitlist.js` | New | Một nơi đọc biến môi trường và kiểm giá trị: hạn phản hồi, ngưỡng sát giờ, số lượt mời, công tắc vòng, chu kỳ (< 60 giây), số lần trống mỗi chu kỳ, số lần thử, `statement_timeout`. Hằng số BR-25 (3 lần không phản hồi) có mã | BR-21, BR-23, BR-25, Q37, D-5, D-6, D-8, GA-9 | `offerService`, `waitlistService`, `worker.js` |
| `src/middleware/featureErrorHandler.js` | New | Middleware lỗi gắn cuối hai router mới: lỗi có `statusCode` giữ nguyên; `23505` thành 409 tiếng Việt; lỗi khác 500 "Lỗi hệ thống, vui lòng thử lại", chi tiết chỉ `console.error` | BR-41, D-7(a), ADR-011 | Route mới |
| `src/repositories/waitlistRepository.js` | New | SQL tham số hóa cho `waitlist_entries`, `waitlist_priority_history`: tạo, liệt kê (staff / patient), khóa, chuyển trạng thái có điều kiện, chọn ứng viên BR-18 / BR-19 (`for update of w skip locked`), hết hạn BR-28, cảnh báo BR-38 | BR-15, BR-18, BR-19, BR-28, BR-30, BR-36, BR-38, BR-40, nguyên tắc IV | `waitlistService`, `offerService`, `slotService` |
| `src/repositories/offerRepository.js` | New | SQL cho `slot_offers`: tạo (kèm ảnh chụp ngày / giờ, `expires_at`), khóa, chuyển trạng thái có điều kiện `where status = 'pending'`, liệt kê đề xuất quá hạn, đếm lượt theo lần trống, kiểm loại vĩnh viễn theo slot, liệt kê cho staff / patient | BR-18, BR-20, BR-21, BR-23, BR-25, BR-30, BR-34, BR-40, BR-44 | `offerService`, `waitlistService`, `slotService` |
| `src/repositories/vacancyRepository.js` | New | SQL cho `slot_vacancies`: `openVacancy` (`on conflict do nothing`, bắt lỗi DB thành `httpError(500)`), chọn lần trống chưa xét (D-4), khóa, đóng kèm kết quả, ghi số lần thử / lỗi gần nhất | BR-39, BR-44, BR-26, D-4, D-7(b), D-8 | `appointmentService`, `slotService`, `offerService` |
| `src/services/offerService.js` | New | Chủ sở hữu BR-17..BR-27, BR-34 (phía đề xuất), BR-37: `processVacancy`, `processOpenVacancies`, `expireDueOffers`, `acceptOffer`, `declineOffer`, `revokeOffer`, `listMyOffers`, `listOffersForStaff`, `listVacanciesForStaff`. Kiểm sở hữu ở service | US-05, 06, 07, 08, 10, 11, 12, 17, 18, 19; BR-17..27, 29..32, 34, 37, 40..42, 44 | Repository mới, `slotRepository`, `appointmentRepository` |
| `src/services/waitlistService.js` | New | Thêm / xem / sửa ưu tiên / hủy mục chờ (staff, patient), "Hủy do bác sĩ / bệnh viện", hết hạn mục chờ. Hủy mục chờ đang có đề xuất: đề xuất `declined` lý do `waitlist_cancelled` qua `offerRepository` (không gọi `offerService`) | US-01, 02, 03, 04, 09, 13, 14; BR-13..16, 27, 28, 30, 31, 33, 36, 38, 40; điểm chung 4, 13 | `waitlistRepository`, `offerRepository`, `appointmentRepository`, `slotRepository`, `userRepository` |
| `src/routes/waitlist.routes.js` | New | Endpoint N-01..N-05, N-12, N-13 (mục 4.1); chỉ gọi `waitlistService` | Như `waitlistService` | `demoAuth`, `requireRole`, `featureErrorHandler` |
| `src/routes/offers.routes.js` | New | Endpoint N-06..N-11; chỉ gọi `offerService` | Như `offerService` | `demoAuth`, `requireRole`, `featureErrorHandler` |
| `src/worker.js` | New | Entry point: `tick()` (T1 `offerService.expireDueOffers`, T2 `waitlistService.expireOutdatedEntries`, T3 `offerService.processOpenVacancies`), bọc `try/catch`, cờ chống chạy chồng giải phóng trong `finally`; `start()` chạy ngay một chu kỳ rồi `setInterval(...).unref()`; `stop()` cho test khói. Log một dòng khi khởi chạy và mỗi lỗi | BR-23, BR-39, BR-41 vế 1, D-5, D-6, ADR-009, ADR-010, RB-9 | `offerService`, `waitlistService`, `config/waitlist.js` |

Ghi chú ranh giới:

- **Vì sao hai service mới, không một**: BR-33 và vòng đời mục chờ (US-01..04, 13, 14) không cần thuật toán chọn ứng viên; gộp vào `offerService` làm một service ôm BR-13..BR-44, khó truy vết rule (nguyên tắc VI). Tách hai service theo hai thực thể nghiệp vụ, như điểm chung 4, 13 của Bước 2.
- **Vì sao `slotService` tự thu hồi đề xuất khi sửa slot** (thay vì gọi `offerService`): nguyên tắc III cấm gọi service; BR-34 yêu cầu thu hồi **trước** khi xét lần trống mới **trong cùng khóa slot**. Phần thu hồi chỉ là 3 câu update có điều kiện qua repository, không chứa thuật toán chọn ứng viên (D-2).
- **Vì sao `config/waitlist.js` là module mới**: Q37 đòi tham số cấu hình được; `offerService`, `waitlistService`, `worker.js` cùng đọc; đặt một nơi để kiểm giá trị (chu kỳ < 60 giây, D-5) và tránh 3 bản đọc env khác nhau. Không phải service (không có nghiệp vụ, không gọi DB).

### 1.2 Frontend (`public/`)

| Component | Reuse / New / Extend | Responsibility | Requirement liên quan | Component liên quan |
|---|---|---|---|---|
| `js/api.js` (`api`, `escapeHtml`, `toast`, `today`, `updateMetric`) | Reuse | Gọi endpoint mới, hiện thông báo lỗi tiếng Việt từ `payload.error`, thoát HTML | BR-41, Impact dòng 34 | Mọi view |
| `js/views/login.js` | Reuse | Nạp `state.users` từ HT-API-02, dùng để chọn bệnh nhân (lọc `role = patient`) | US-01, BR-14, điểm chung 14 | `views/waitlist.js` |
| `index.html` | Extend | `staffView`: thêm section `waitlistPanel` (form thêm mục chờ, `waitlistList`), `offerPanel` (`staffOffers`, bộ lọc trạng thái, `vacancyResults`), metric `pendingOfferMetric`. `patientView`: thêm section `myOffers`, `myWaitlist` và metric `myOfferMetric` | US-01, 02, 07, 10, 13, 17, 19; BR-29 | `main.js` |
| `js/main.js` | Extend | `NAV` thêm "Danh sách chờ", "Đề xuất" (staff), "Đề xuất của tôi" (patient); `loadAll` gọi thêm loader mới; `bindEvents` gắn form / nút "Tải lại" mới; giữ `medbook:reload` | BR-29, RK-13 | Mọi view |
| `js/state.js` | Extend | Thêm `offerLabels`, `waitlistLabels`, `vacancyOutcomeLabels`, `priorityLabels`, `state.heldSlotIds` (Set). Không đổi `labels` cũ | US-07, US-17, US-18 | `ui.js`, view |
| `js/ui.js` | Extend | `slotChip(status, held)` thêm chip "Đang giữ cho đề xuất" khi `held`; thêm `offerChip`, `waitlistChip`. Gọi cũ `slotChip(status)` cho kết quả như cũ | US-18, AC-11.11, BR-22 | `views/staff.js`, `views/waitlist.js` |
| `js/views/staff.js` | Extend | `loadManageSlots`: gọi N-06 `status=pending` lấy `slotId` đang giữ, hiện chip, **ẩn** nút "Chặn giờ / Mở lại" cho slot đang giữ. `loadStaffAppointments`: thêm nút "Hủy do bác sĩ / bệnh viện" (kiểu khác nút "Hủy", có form khoảng ngày, mức ưu tiên, lý do và hộp xác nhận) gọi N-05 | BR-34, BR-33, US-09, US-18, RK-14, R-01 | `ui.js`, `views/waitlist.js` |
| `js/views/patient.js` | Extend | Thêm `loadMyOffers` (N-09), `acceptOffer` (chọn sẵn hình thức mặc định của mục chờ, N-10), `declineOffer` (N-11), `loadMyWaitlist` (N-12), `cancelMyWaitlist` (N-13). Không hiển thị trường nhạy cảm (API đã loại) | US-10, 11, 12, 13, 14, 19; BR-29, BR-30, AC-11.2 | `main.js` |
| `js/views/waitlist.js` | New | View staff: form thêm mục chờ (chọn bệnh nhân từ `state.users`, chuyên khoa, bác sĩ, khoảng ngày, hình thức, mức ưu tiên, lý do, ghi chú), danh sách chờ có cảnh báo BR-38, sửa ưu tiên (US-03), hủy; danh sách đề xuất theo trạng thái kèm nút "Thu hồi"; kết quả lần trống | US-01, 02, 03, 04, 07, 08, 17; BR-14, 15, 16, 26, 36, 38, 44 | `api.js`, `ui.js`, `state.js` |

### 1.3 Kiểm thử và tài liệu

| Component | Reuse / New / Extend | Responsibility | Requirement liên quan | Component liên quan |
|---|---|---|---|---|
| `tests/api.test.js` (14 test) | Reuse | Không sửa; phải xanh sau mỗi bước sửa service cũ | Nguyên tắc I, GA-4 | `server.js` `app` (không qua `start()`) |
| `tests/waitlist.test.js` | New | Test từ AC (AC-05.x, AC-06.x, AC-11.x, AC-09.x), gọi `worker.tick()` trực tiếp; 4 test đồng thời BR-40 (AC-05.12, AC-11.8, AC-11.12, AC-06.10); 1 ca kiểm thử khói `worker.start()` với chu kỳ ngắn rồi `stop()` | Nguyên tắc VIII, BR-40, D-6, D-11, RB-9 | `worker.js`, `pool` |
| `doc/adr/008..011-*.md` | New | Ghi ADR-008..011 thành file trước khi viết code | Nguyên tắc VII | |
| `doc/data-model.md`, `doc/backend-flows.md`, `README.md` | Extend | Bảng mới, luồng mới, biến môi trường, hướng dẫn chạy test (dừng server dev hoặc tắt vòng) | Nguyên tắc VII, D-11, HT-GAP-14 | |

Không thay đổi: `docker-compose.yml` (D-6), HT-API-01 `/health`, bộ xử lý lỗi toàn cục `server.js`, `package.json` dependencies (nguyên tắc II), `routes/doctors.routes.js`, `routes/appointments.routes.js`, `routes/auth.routes.js`.

---

## 2. Interaction View

Critical flow: **"Khi một appointment slot trở nên khả dụng, hệ thống lựa chọn bệnh nhân phù hợp, gửi offer và xử lý phản hồi."**

Quy ước: HT-API-xx là endpoint cũ (giữ hợp đồng); N-xx là endpoint mới (mục 4.1); EV-xx là sự kiện nội bộ dưới dạng dữ liệu (mục 4.3), không có bus trong bộ nhớ; T1..T3 là pha của `worker.tick()`. "Mục chờ" viết tắt MC, "đề xuất" ĐX, "lần trống" LT.

### 2.1 Main Flow (bệnh nhân P0 hủy lịch, P1 nhận và chấp nhận đề xuất)

| Step | Actor/Comp. | Action | API/Event | Input / Output chính | State tạo / đổi |
|---|---|---|---|---|---|
| M1 | Bệnh nhân P0 (`views/patient.js`) | Hủy lịch của mình ở slot S | HT-API-16 `POST /api/appointments/:id/cancel` (Reuse hợp đồng) | In: `id`, `X-Demo-User-Id`. Out: `200 { data: lịch cancelled }` như hiện nay | (xem M2) |
| M2 | `appointmentService.cancelAppointment` (Extend) | Một giao dịch: khóa lịch (`findForUpdate`), lịch `cancelled`, slot `available`, ghi LT | `appointmentRepository.findForUpdate`, `updateStatus`; `slotRepository.updateStatus`; `vacancyRepository.openVacancy`; **EV-01 "LT mở"** (cause `appointment_cancelled`) | In: `slotId`. Out: không đổi phản hồi; LT có `created_at` (mốc BR-44) | `appointments` booked/confirmed -> cancelled; `slots` booked -> available; `slot_vacancies` [*] -> open |
| M3 | `worker.tick()` (New), chu kỳ 10 giây | T1: đánh dấu ĐX quá hạn; T2: MC quá "đến ngày"; T3: lấy tối đa N LT `open` không có ĐX `pending`, theo `created_at` tăng dần, rồi xử lý trong lô theo giờ bắt đầu slot tăng dần | Nội bộ `tick()`; `vacancyRepository.listUnconsidered(N)` | Out: danh sách `vacancyId` (D-4) | Không |
| M4 | `offerService.processVacancy` (New) | Giao dịch riêng cho LT: `SET LOCAL statement_timeout`; khóa slot `for update skip locked` (bỏ qua nếu đang bị khóa); khóa LT, kiểm lại: LT còn `open` và không có ĐX chờ; slot còn thuộc LT (`available`, chưa có lượt nào); BR-42; còn ≥ 3 giờ (BR-21); số lượt < 5 | `slotRepository.findForUpdateDetailed`; `vacancyRepository.lockOpen`; `offerRepository.countByVacancy`; `appointmentRepository.countActiveBySlot(id, client)` | In: `vacancyId`. Out: tiếp M5 hoặc đóng LT (E3, E4, E11) | Không (nếu qua kiểm) |
| M5 | `offerService` + `waitlistRepository.findBestCandidate` | Chọn ứng viên: MC `waiting`, đúng bác sĩ hoặc chuyên khoa, ngày slot trong khoảng, không lịch trùng giờ, không giữ ĐX khác, chưa từ chối / bỏ lỡ slot này; sắp theo BR-19; khóa MC được chọn `for update of w skip locked` | SQL mục 5.3 | Out: MC của P1 (`id`, `patient_id`, `preferred_type`) | MC P1 bị khóa dòng |
| M6 | `offerService.processVacancy` | Tạo ĐX + giữ chỗ trong cùng giao dịch, rồi commit | `offerRepository.create` (ảnh chụp `slot_date`, `slot_start_time`, `slot_end_time`; `expires_at = now() + 30 phút`); `waitlistRepository.markOffered` (`where status = 'waiting'`); `slotRepository.updateStatus(client, S, 'booked')`; **EV-02 "ĐX được tạo"** | Out: `offerId`, `expiresAt` | `slot_offers` [*] -> pending; MC waiting -> offered; `slots` available -> booked (giữ chỗ, không lịch); LT open (có ĐX chờ) |
| M7 | Staff (`views/staff.js`, `views/waitlist.js`) | Xem slot S có nhãn "Đang giữ cho đề xuất", không có nút "Chặn giờ / Mở lại"; xem ĐX chờ | HT-API-09 `GET /api/slots` (Reuse) + N-06 `GET /api/staff/offers?status=pending` | Out: slot S `booked`; danh sách ĐX có `slotId` | Không |
| M8 | Bệnh nhân P1 (`views/patient.js`) | Mở ứng dụng hoặc bấm "Tải lại", thấy ĐX: bác sĩ, chuyên khoa, phòng, ngày giờ, hạn, hình thức mặc định | N-09 `GET /api/my-offers` | Out: DTO theo BR-30 (không mức ưu tiên, cờ, vị trí, ghi chú) | Không |
| M9 | Bệnh nhân P1 | Chấp nhận, chọn hình thức (hoặc giữ mặc định) | N-10 `POST /api/my-offers/:id/accept` | In: `{ type? }`. Out: M10 | (xem M10) |
| M10 | `offerService.acceptOffer` | Đọc ĐX (404 / 403 / 400 hình thức); giao dịch: khóa slot, khóa ĐX; kiểm `pending`, chưa quá `expires_at`, BR-34 "giữ cho đúng đề xuất", không trùng giờ (BR-24); tạo lịch `booked`; ĐX `accepted`; MC `scheduled`; đóng LT `filled` | `slotRepository.findForUpdateDetailed`; `offerRepository.lockById`, `markAccepted`; `appointmentRepository.hasOverlappingActive`, `countActiveBySlot`, `create` (Reuse); `waitlistRepository.markScheduled`; `vacancyRepository.close`; **EV-03 "ĐX kết thúc"** | Out: `200 { data: { offer, appointment } }` (appointment theo `findDetailedById`, Reuse) | `appointments` [*] -> booked; ĐX pending -> accepted (`responded_at`, `resolved_at`, `appointment_id`); MC offered -> scheduled, chuỗi = 0; LT open -> closed (`filled`); `slots` giữ `booked` (từ giữ chỗ thành có lịch) |
| M11 | Bệnh nhân P1, staff | Xem lịch mới; staff xác nhận như lịch thường | HT-API-13, HT-API-14, HT-API-15 (Reuse) | Out: lịch `booked` / `confirmed` | `appointments` booked -> confirmed (AC-11.10) |

Truy vết main flow: US-05, US-10, US-11, US-18; AC-05.1, AC-05.2, AC-05.6, AC-05.7, AC-05.9, AC-05.10, AC-11.1, AC-11.2, AC-11.10, AC-09.3; BR-17, BR-18, BR-19, BR-20, BR-21, BR-22, BR-23, BR-24, BR-29, BR-30, BR-31, BR-32, BR-34, BR-35, BR-41, BR-44.

**Biến thể kích hoạt** (thay M1, M2; từ M3 giống main flow):

| Step | Actor/Comp. | Action | API/Event | Input / Output chính | State tạo / đổi |
|---|---|---|---|---|---|
| A1 | Staff, `slotService.createSlot` (Extend) | Thêm slot `available`; giao dịch mới INSERT slot + ghi LT | HT-API-10 `POST /api/slots` (Reuse hợp đồng); EV-01 (cause `slot_created`) | Out: `201 { data: slot available }` như hiện nay | `slots` [*] -> available; LT [*] -> open |
| A2 | Staff, `slotService.updateSlot` (Extend) | Mở lại slot `booked` không có lịch (chặn giờ); khóa slot, slot `available`, ghi LT | HT-API-11 `PUT /api/slots/:id` `{status: available}`; EV-01 (cause `slot_reopened`) | Out: `200 { data: slot }` như hiện nay | `slots` booked -> available; LT [*] -> open |
| A3 | Staff hủy lịch `confirmed` bằng nút "Hủy" cũ | Như M1, M2 | HT-API-16 | | Như M2 (AC-09.3, BR-17 "kể cả lịch `confirmed`") |
| A4 | Staff dùng "Hủy do bác sĩ / bệnh viện" | **Không** kích hoạt: lịch `cancelled`, slot giữ `booked` (chặn giờ), MC cờ "bị ảnh hưởng"; không ghi LT | N-05 | Xem E12 | Không có LT (AC-09.1, BR-33, D-10) |
| A5 | Staff `PUT /api/slots/:id {status: available}` cho slot vốn đã `available` | Không ghi LT (không có chuyển trạng thái) | HT-API-11 | | Không (D-10, G-8) |

### 2.2 Exception / Alternative Flow

**E1. Bệnh nhân từ chối** (US-12, AC-11.4, AC-06.1, AC-06.8)

| Step | Actor/Comp. | Action | API/Event | Input / Output chính | State tạo / đổi |
|---|---|---|---|---|---|
| E1.1 | Bệnh nhân P1 | Từ chối ĐX | N-11 `POST /api/my-offers/:id/decline` | Out: `200 { data: offer declined }` | |
| E1.2 | `offerService.declineOffer` | 404 / 403; giao dịch khóa slot, khóa ĐX; nếu không `pending`: 409 "Đề xuất không còn chờ phản hồi" (AC-06.8) hoặc "Đề xuất đã hết hạn" nếu `expired`; nếu quá hạn: xử lý như E2.4. Ngược lại: ĐX `declined` lý do `patient`, MC `waiting`, chuỗi = 0 | `offerRepository.markDeclined` (`where status = 'pending'`); `waitlistRepository.returnToWaiting`; EV-03 | | ĐX pending -> declined; MC offered -> waiting (giữ `priority`, `created_at`); `slots` giữ `booked`; LT open, **không có ĐX chờ** (thành "chưa xét", D-4) |
| E1.3 | `worker.tick()` T3 | Xét lại LT như M4..M6; P1 bị loại vĩnh viễn ở slot S (BR-18) | Như M4..M6 | Out: ĐX cho P3 | ĐX mới pending cho P3; slot vẫn `booked` (slot thuộc LT vì LT đã có lượt trước) |

**E2. Hết hạn phản hồi** (AC-06.4, AC-06.5, AC-06.9, AC-06.10, AC-11.5; BR-23, BR-25)

| Step | Actor/Comp. | Action | API/Event | Input / Output chính | State tạo / đổi |
|---|---|---|---|---|---|
| E2.1 | `worker.tick()` T1 | Liệt kê ĐX `pending` có `expires_at < now()` (không khóa) | `offerRepository.listDue(limit)` | Out: `offerId`, `slotId` | Không |
| E2.2 | `offerService.expireOffer` | Mỗi ĐX một giao dịch: khóa slot, rồi `update slot_offers set status = 'expired', resolved_at = now() where id = $1 and status = 'pending' and expires_at < now() returning ...`; 0 dòng thì commit không làm gì (đã được xử lý) | `offerRepository.markExpiredIfDue`; EV-03 | | ĐX pending -> expired (đúng một lần) |
| E2.3 | `offerService.expireOffer` | Cùng giao dịch: MC tăng chuỗi; chuỗi đạt 3 thì MC `cancelled` lý do `no_response`, ngược lại `waiting` | `waitlistRepository.applyNoResponse` (`where status = 'offered'`) | | MC offered -> waiting, hoặc offered -> cancelled (`no_response`, AC-06.5) |
| E2.4 | Bệnh nhân phản hồi sau hạn (chấp nhận hoặc từ chối) trước khi T1 chạy | Trong giao dịch phản hồi: chạy đúng E2.2, E2.3, commit, rồi trả 409 "Đề xuất đã hết hạn" | N-10 / N-11 | Out: `409 { error: "Đề xuất đã hết hạn" }` | Như E2.2, E2.3 (AC-11.5, AC-06.9: ĐX "hết hạn", không phải "đã từ chối") |
| E2.5 | `worker.tick()` T3 (cùng chu kỳ) | LT không còn ĐX chờ nên được xét lại: mời P3 hoặc đóng | Như M4..M6 hoặc E3 | | Như M6 hoặc E3 |
| E2.6 | Hai lần xử lý hết hạn đồng thời (hai chu kỳ / hai tiến trình / chu kỳ + phản hồi) | Cùng khóa slot trước; lần sau thấy `status <> 'pending'`, update có điều kiện trả 0 dòng | | | ĐX hết hạn đúng một lần, chuỗi +1 đúng một lần, đúng 1 ĐX mới cho P3 (AC-06.10, chỉ mục `one_pending_offer_per_slot`) |

**E3. Không còn ứng viên hoặc hết lượt** (US-17, AC-05.3, AC-06.3, AC-06.7; BR-21, BR-26)

| Step | Actor/Comp. | Action | API/Event | Input / Output chính | State tạo / đổi |
|---|---|---|---|---|---|
| E3.1 | `offerService.processVacancy` | Ở M4: số lượt của LT = 5 thì đóng `unfilled_max_offers`; ở M5: không có ứng viên thì đóng `unfilled_no_candidate` | `vacancyRepository.close`; EV-04 "LT đóng" | Out: không tạo ĐX | LT open -> closed |
| E3.2 | `offerService.processVacancy` | Nếu slot đang thuộc LT (đã có lượt trước, `booked`, không lịch): trả `available` trong cùng giao dịch; nếu slot vốn `available` (lượt đầu): không đổi | `slotRepository.updateStatus(client, S, 'available')` | | `slots` booked -> available (AC-06.3, AC-06.7) hoặc giữ available (AC-05.3) |
| E3.3 | Staff | Thấy S với kết quả "không lấp được qua danh sách chờ" | N-08 `GET /api/staff/vacancies` | Out: `outcome`, nhãn tiếng Việt | Không |

**E4. Sát giờ** (AC-05.5, AC-06.6; BR-21, BR-26, BR-32)

| Step | Actor/Comp. | Action | API/Event | Input / Output chính | State tạo / đổi |
|---|---|---|---|---|---|
| E4.1 | `offerService.processVacancy` | Ở M4: `(date + start_time) at time zone 'Asia/Ho_Chi_Minh' - now() < 3 giờ` thì đóng `unfilled_near_start` | `vacancyRepository.close`; EV-04 | | LT open -> closed (`unfilled_near_start`) |
| E4.2 | `offerService.processVacancy` | Slot thuộc LT thì trả `available`; lượt đầu thì giữ `available` | `slotRepository.updateStatus` | Staff thấy "không lấp được qua danh sách chờ (sát giờ)" qua N-08 | `slots` booked -> available hoặc giữ available |

**E5. Đồng thời** (AC-11.8, AC-11.12, AC-05.12; BR-20, BR-24, BR-40)

| Step | Actor/Comp. | Action | API/Event | Input / Output chính | State tạo / đổi |
|---|---|---|---|---|---|
| E5.1 | Hai yêu cầu chấp nhận của P1 cùng lúc | Cả hai khóa slot S trước; yêu cầu thứ hai chờ, sau đó thấy ĐX `accepted` | N-10 x 2 | Out: một `200`; một `409 "Đề xuất không còn chờ phản hồi"`; không 500 | Đúng 1 lịch (lớp cuối: `one_active_appointment_per_slot`, nếu vi phạm thì `featureErrorHandler` trả 409) |
| E5.2 | P1 chấp nhận đúng lúc staff thu hồi | Cả hai khóa slot S trước, nên tuần tự; bên sau thấy ĐX không còn `pending` | N-10 và N-07 | Out: một thành công; bên kia 409 ("Khung giờ không còn khả dụng" nếu chấp nhận sau thu hồi, AC-11.6; "Đề xuất không còn chờ phản hồi" nếu thu hồi sau chấp nhận) | Hoặc lịch + `accepted`, hoặc không lịch + `revoked` (AC-11.12) |
| E5.3 | S và S2 cùng trống, P1 đứng đầu cả hai | T3 xử lý trong lô theo giờ bắt đầu: S (sớm hơn) tạo ĐX cho P1; khi xét S2, P1 có ĐX `pending` nên bị loại, chọn P3. Nếu hai tiến trình chạy song song: khóa MC `skip locked` và chỉ mục `one_pending_offer_per_patient` chặn ĐX thứ hai; lỗi `23505` làm rollback, LT giữ `open`, **không** tăng `attempts`, xét lại chu kỳ sau | T3, chỉ mục BR-40 | Out: P1 có đúng 1 ĐX (slot sớm hơn), S2 có ĐX cho P3, không 500 | Như M6 cho từng slot (AC-05.12) |

**E6. Slot bị sửa hoặc ĐX bị thu hồi** (US-08, AC-11.6, AC-11.11; BR-27, BR-34, D-1)

| Step | Actor/Comp. | Action | API/Event | Input / Output chính | State tạo / đổi |
|---|---|---|---|---|---|
| E6.1 | Staff thu hồi ĐX đang chờ | `offerService.revokeOffer`: giao dịch khóa slot, ĐX `revoked` lý do `staff`, MC về `waiting` (chuỗi không đổi, BR-25), đóng LT `revoked`, slot `available` | N-07 `POST /api/staff/offers/:id/revoke` | Out: `200 { data: offer revoked }`; 409 nếu không còn chờ | ĐX pending -> revoked; MC offered -> waiting; LT open -> closed (`revoked`); `slots` booked -> available; **không** ghi LT mới (D-1, D-10) |
| E6.2 | Bệnh nhân bấm chấp nhận sau thu hồi | `acceptOffer` thấy `revoked` | N-10 | Out: `409 "Khung giờ không còn khả dụng"`; ĐX vẫn `revoked` | Không (AC-11.6) |
| E6.3 | Staff mở lại slot đang giữ (giao diện ẩn nút, chỉ xảy ra khi gọi thẳng API) | `slotService.updateSlot`: khóa slot; không có lịch hoạt động; có ĐX `pending`: ĐX `revoked` lý do `slot_changed`, MC `waiting`, đóng LT cũ `slot_changed`; slot `available`; ghi LT mới cause `slot_reopened` | HT-API-11 `{status: available}`; EV-01 | Out: `200 { data: slot available }` như hiện nay | ĐX pending -> revoked; LT cũ -> closed; LT mới [*] -> open; xét lại ở T3 (AC-11.11 a: không bao giờ có hai ĐX chờ cho S) |
| E6.4 | Staff đổi giờ slot đang giữ (gọi thẳng API) | `slotService.updateSlot`: giờ mới khác giờ hiện tại và có ĐX `pending`: thu hồi như E6.3, đóng LT `slot_changed`, **không** ghi LT mới; slot giữ `booked` (**Cần xác nhận** CX-01) | HT-API-11 `{startTime, endTime}` | Out: `200 { data: slot }` như hiện nay; P1 chấp nhận sau đó nhận 409 "Khung giờ không còn khả dụng" | ĐX pending -> revoked (`slot_changed`); LT -> closed (AC-11.11 b: không mời tiếp) |
| E6.5 | Lớp phòng thủ khi chấp nhận | Nếu ảnh chụp ngày / giờ trong ĐX khác slot hiện tại, hoặc slot không `booked`, hoặc đã có lịch hoạt động: ĐX `revoked` lý do `slot_changed`, đóng LT `slot_changed`, commit, 409 | N-10 | Out: `409 "Khung giờ không còn khả dụng"` | Như E6.4 (BR-34 định nghĩa "giữ cho đúng đề xuất") |

**E7. Lỗi khi tạo đề xuất** (BR-35, D-3, D-8, ADR-011)

| Step | Actor/Comp. | Action | API/Event | Input / Output chính | State tạo / đổi |
|---|---|---|---|---|---|
| E7.1 | `offerService.processVacancy` | Lỗi DB / timeout / lỗi lập trình ở M4..M6: rollback giao dịch của LT đó; thao tác gốc (hủy lịch) đã commit từ trước, không bị ảnh hưởng | Nội bộ | Out: lỗi ghi log, không tới người dùng (D-7 c) | Slot giữ trạng thái trước giao dịch (`available` nếu lượt đầu, BR-35); LT vẫn `open` |
| E7.2 | `offerService.recordFailure` | Giao dịch riêng: khóa slot, `attempts + 1`, `last_error` (cắt 500 ký tự, không chứa dữ liệu bệnh nhân); đạt `WAITLIST_MAX_ATTEMPTS` (3) thì đóng `processing_error` và nếu slot đang thuộc LT thì trả `available` | `vacancyRepository.recordFailure`; EV-04 | Staff thấy kết quả "lỗi xử lý" ở N-08 | LT open (attempts tăng) hoặc open -> closed (`processing_error`) |
| E7.3 | `worker.tick()` | Lỗi một LT không chặn LT khác (mỗi LT một giao dịch); lỗi ngoài cùng của `tick()` bị bắt, cờ chạy được trả trong `finally` | | Log một dòng | Không |
| E7.4 | Lỗi khi ghi LT trong endpoint cũ (M2, A1, A2) | `vacancyRepository.openVacancy` bắt lỗi DB, ném `httpError(500, "Lỗi hệ thống, vui lòng thử lại")`; giao dịch gốc rollback (D-3 đã chấp nhận) | HT-API-16 / 10 / 11 | Out: `500 { error: "Lỗi hệ thống, vui lòng thử lại" }` (không lộ tên bảng) | Không đổi gì (R-D1, GA-1) |

**E8. Khởi động lại** (BR-39, BR-23, D-5, RB-3, RB-7)

| Step | Actor/Comp. | Action | API/Event | Input / Output chính | State tạo / đổi |
|---|---|---|---|---|---|
| E8.1 | `server.js` `start()` | `waitForDatabase`, `migrate` (idempotent), `seed` (bỏ qua slot có LT `open`, không chạm bảng mới), `listen`, rồi `worker.start()` | | Log "Vòng xử lý danh sách chờ đã chạy, chu kỳ 10s" hoặc "đã tắt" | MC, ĐX, LT, giữ chỗ còn nguyên |
| E8.2 | `worker.start()` | Chạy ngay một `tick()`: T1 đánh dấu mọi ĐX quá hạn trong thời gian dừng (theo `expires_at`); T3 xét LT `open` không có ĐX chờ (gồm LT ghi khi vòng tắt); LT có slot đã sát giờ / quá giờ được đóng, không mời dồn | Như E2, E3, E4 | | Như E2..E4 |
| E8.3 | Công tắc `WAITLIST_WORKER_ENABLED=false` | `start()` chỉ log, không hẹn giờ; endpoint cũ vẫn ghi LT (vô hại); bật lại thì E8.2 xử lý tồn đọng | | | LT tích lũy `open` (RB-3) |

**E9. Chấp nhận thất bại vì trùng giờ** (AC-11.7; BR-24, BR-25, BR-37, Q39)

| Step | Actor/Comp. | Action | API/Event | Input / Output chính | State tạo / đổi |
|---|---|---|---|---|---|
| E9.1 | `offerService.acceptOffer` | P1 đã tự đặt lịch khác giao giờ với S: ĐX `declined` lý do `conflict`, MC `waiting`, chuỗi = 0 (chấp nhận thất bại ngắt chuỗi); commit; 409 | N-10; EV-03 | Out: `409 "Khung giờ không còn khả dụng"` | ĐX pending -> declined; MC offered -> waiting; LT open không ĐX chờ; slot giữ `booked` |
| E9.2 | `worker.tick()` T3 | Mời người kế tiếp ở chu kỳ kế tiếp (tối đa 10 giây; **Cần xác nhận** CX-12 về chữ "ngay") | Như M4..M6 | | Như M6 |

**E10. Hủy mục chờ khi đang có đề xuất** (US-04, US-14, AC-06.2; BR-27, BR-31)

| Step | Actor/Comp. | Action | API/Event | Input / Output chính | State tạo / đổi |
|---|---|---|---|---|---|
| E10.1 | Bệnh nhân P1 (hoặc staff) | Hủy MC | N-13 `POST /api/my-waitlist/:id/cancel` (hoặc N-04) | Out: `200 { data: MC cancelled }`; 403 nếu không phải chủ; 409 "Mục chờ không còn hoạt động" | |
| E10.2 | `waitlistService.cancelEntry` | MC `offered`: giao dịch khóa slot của ĐX, ĐX `declined` lý do `waitlist_cancelled`, khóa MC, MC `cancelled` lý do `manual`. MC `waiting`: khóa MC, update có điều kiện; nếu MC vừa chuyển `offered` (tick đã mời) thì rollback và làm lại theo nhánh `offered` một lần | `offerRepository.markDeclined`, `waitlistRepository.cancel` | | ĐX pending -> declined; MC -> cancelled; LT open không ĐX chờ |
| E10.3 | `worker.tick()` T3 | Mời P3 | Như M4..M6 | | Như M6 |

**E11. Slot không còn khả dụng trước khi được xét** (D-4)

| Step | Actor/Comp. | Action | API/Event | Input / Output chính | State tạo / đổi |
|---|---|---|---|---|---|
| E11.1 | Bệnh nhân khác đặt thường slot S giữa M2 và M3 | HT-API-12 thành công (slot còn `available`) | HT-API-12 (Reuse) | | `slots` available -> booked có lịch |
| E11.2 | `offerService.processVacancy` | Ở M4: slot `booked` có lịch hoặc `booked` không lịch khi LT chưa có lượt nào (staff vừa chặn giờ): đóng `slot_unavailable`, không đổi slot. Slot quá giờ / giờ kết thúc không sau giờ bắt đầu: đóng `invalid_slot` (BR-42) | `vacancyRepository.close` | | LT open -> closed |

**E12. "Hủy do bác sĩ / bệnh viện"** (US-09, AC-09.1..AC-09.4; BR-13, BR-33, BR-36)

| Step | Actor/Comp. | Action | API/Event | Input / Output chính | State tạo / đổi |
|---|---|---|---|---|---|
| E12.1 | Staff | Chọn lịch, bấm "Hủy do bác sĩ / bệnh viện", nhập khoảng ngày, mức ưu tiên, lý do | N-05 `POST /api/staff/appointments/:id/provider-cancel` | Out: `200 { data: { appointment, waitlistEntry } }`; 409 "Lịch hẹn không còn hoạt động" (AC-09.4) | |
| E12.2 | `waitlistService.cancelByProvider` | Giao dịch: khóa lịch, khóa slot, lịch `cancelled`, slot `booked` (chặn giờ); tìm MC hoạt động cùng bệnh nhân + chuyên khoa (khóa): có thì bật cờ, gắn mã lịch, giữ `created_at`; không thì tạo MC mới có cờ + lịch sử ưu tiên | `appointmentRepository.findForUpdate`, `updateStatus`; `slotRepository.findForUpdateDetailed`, `updateStatus`; `waitlistRepository.findActiveForUpdate`, `markAffected` / `create`, `insertPriorityHistory` | | `appointments` -> cancelled; `slots` giữ booked; MC [*] -> waiting (cờ) hoặc MC giữ trạng thái, bật cờ; **không** LT (AC-09.1, AC-09.2) |

### 2.3 Sequence diagram (main flow)

```mermaid
sequenceDiagram
  autonumber
  actor P0 as Bệnh nhân P0
  participant AR as appointments.routes (Reuse)
  participant AS as appointmentService (Extend)
  participant DB as PostgreSQL
  participant WK as worker.tick() (New)
  participant OS as offerService (New)
  actor P1 as Bệnh nhân P1
  participant OR as offers.routes (New)

  P0->>AR: POST /api/appointments/:id/cancel (HT-API-16)
  AR->>AS: cancelAppointment
  AS->>DB: begin; lịch for update; lịch cancelled; slot available
  AS->>DB: insert slot_vacancies open (on conflict do nothing)
  AS->>DB: commit
  AS-->>P0: 200 lịch cancelled (phản hồi không đổi)

  Note over WK: setInterval 10 giây (D-5)
  WK->>OS: expireDueOffers() (T1)
  WK->>OS: processOpenVacancies() (T3)
  OS->>DB: chọn LT open không có ĐX pending, tối đa N
  OS->>DB: begin; slot for update skip locked; LT for update
  OS->>DB: kiểm BR-42, sát giờ BR-21, số lượt
  OS->>DB: chọn MC theo BR-18, BR-19 (for update skip locked)
  OS->>DB: insert slot_offers pending (ảnh chụp giờ, expires_at)
  OS->>DB: MC waiting thành offered; slot available thành booked
  OS->>DB: commit

  P1->>OR: GET /api/my-offers (N-09)
  OR->>OS: listMyOffers(patientId)
  OS-->>P1: ĐX không có trường nhạy cảm (BR-30)
  P1->>OR: POST /api/my-offers/:id/accept {type} (N-10)
  OR->>OS: acceptOffer
  OS->>DB: begin; slot for update; ĐX for update
  OS->>DB: kiểm pending, hạn, giữ đúng ĐX (BR-34), trùng giờ (BR-24)
  OS->>DB: insert appointments booked; ĐX accepted; MC scheduled; LT closed filled
  OS->>DB: commit
  OS-->>P1: 200 { offer, appointment }
```

---

## 3. Data & State View

### 3.1 Entity

| Entity | Reuse / Extend / New | Purpose | Requirement / Rule |
|---|---|---|---|
| `slots` (HT-ENT-05) | Reuse (không đổi cột, không đổi CHECK) | Trạng thái `available` / `booked` giữ nguyên; `booked` không lịch nay có thêm nghĩa "giữ cho đề xuất" khi có ĐX `pending`. Thêm chỉ mục hiệu năng `slots(doctor_id, date)`, `slots(date)` (không đổi cấu trúc cột, **Cần xác nhận** CX-13) | BR-22, ADR-003, điểm chung 1, 3; HT-GAP-15, BR-41 |
| `appointments` (HT-ENT-06) | Reuse (không đổi cột) | Lịch tạo từ ĐX là lịch thường `booked` (`appointmentRepository.create` Reuse); chỉ mục `one_active_appointment_per_slot` là lớp chặn cuối cho AC-11.8. Thêm chỉ mục `appointments(patient_id)` cho kiểm trùng giờ / BR-38 | BR-24, BR-03, BR-40 (đã có), Q29, HT-GAP-15 |
| `patients`, `users`, `specializations`, `doctors` | Reuse | Kiểm BR-14 (hồ sơ + tài khoản patient), chuyên khoa / bác sĩ của MC, phòng hiển thị trong ĐX | BR-14, BR-15, BR-30 |
| `waitlist_entries` | New | Mục chờ: bệnh nhân, chuyên khoa, bác sĩ tùy chọn, khoảng ngày, hình thức, mức ưu tiên, cờ "bị ảnh hưởng" + mã lịch, ghi chú, trạng thái, lý do hủy, chuỗi không phản hồi, người tạo, thời điểm tạo | BR-15, BR-16, BR-18, BR-19, BR-25, BR-28, BR-33, BR-36, BR-40 |
| `waitlist_priority_history` | New | Lịch sử gán / sửa mức ưu tiên: mức cũ, mức mới, lý do, người thực hiện, thời điểm | BR-16, BR-36, US-03 |
| `slot_vacancies` | New | "Lần trống": một bản ghi mỗi lần slot chuyển sang `available` (D-10); vừa là dữ liệu đo lường vừa là hàng đợi bền (outbox); kết quả cuối, số lần thử, lỗi gần nhất | BR-17, BR-21 (lượt theo lần trống), BR-26, BR-27, BR-39, BR-44, ADR-008, D-4, D-8 |
| `slot_offers` | New | Đề xuất: thuộc một LT, một MC; ảnh chụp ngày / giờ slot; hạn; trạng thái và lý do; mốc tạo / phản hồi / kết quả; lịch tạo ra. Danh sách loại vĩnh viễn theo slot suy ra từ ĐX `declined` / `expired` (không bảng riêng) | BR-18, BR-20, BR-22, BR-23, BR-24, BR-25, BR-34, BR-37, BR-40, BR-44 |

Không tạo: bảng hold riêng (trái BR-22, điểm chung 1); bảng `vacancy_events` (RB-8, ADR-008); bảng "loại vĩnh viễn" (suy ra được, điểm chung 3); bảng nhịp tim worker (D-6); cột mới trên `slots` / `appointments` (điểm chung 3). Cột đếm lượt mời trên LT cũng **không** tạo: đếm `slot_offers` theo `vacancy_id` dưới khóa slot là đủ và không lệch.

Một cột **dư thừa có chủ đích**: `waitlist_entries.no_response_streak`. Suy ra từ lịch sử ĐX được, nhưng quy tắc "thu hồi không tính và không ngắt chuỗi" (BR-25) làm truy vấn suy ra phức tạp; lưu bộ đếm và cập nhật cùng giao dịch với chuyển trạng thái ĐX giúp AC-06.10 ("chuỗi chỉ tăng 1") kiểm được trực tiếp. `slot_offers.slot_id`, `patient_id` cũng dư thừa (suy ra từ LT, MC) để đặt được chỉ mục duy nhất BR-40.

### 3.2 State cần quản lý

| Entity | Giá trị trạng thái (cột) | Nhãn tiếng Việt (UI) | Nguồn |
|---|---|---|---|
| ĐX `slot_offers.status` | `pending`, `accepted`, `declined`, `expired`, `revoked` | đang chờ, đã chấp nhận, đã từ chối, hết hạn, đã thu hồi | AC-05.1, AC-11.x, AC-06.x |
| ĐX `slot_offers.reason` | `declined`: `patient`, `conflict`, `waitlist_cancelled`; `revoked`: `staff`, `slot_changed` | bệnh nhân từ chối, trùng giờ, hủy mục chờ; staff thu hồi, slot bị sửa | BR-27, BR-34, BR-37 |
| MC `waitlist_entries.status` | `waiting`, `offered`, `scheduled`, `cancelled`, `expired` | chờ, đang được đề xuất, đã xếp lịch, đã hủy, hết hạn | AC-05.1, AC-11.1, AC-06.5, BR-28 |
| MC `cancel_reason` | `no_response`, `manual` | không phản hồi, hủy thủ công | BR-25, BR-27 |
| LT `slot_vacancies.status` | `open`, `closed` | đang mở, đã đóng | BR-44, D-4 |
| LT `outcome` | `filled`, `unfilled_no_candidate`, `unfilled_max_offers`, `unfilled_near_start`, `revoked`, `slot_changed`, `slot_unavailable`, `invalid_slot`, `processing_error` | đã lấp; không lấp được qua danh sách chờ (3 giá trị đầu, giá trị sát giờ ghi thêm "(sát giờ)"); đã thu hồi; slot bị sửa; slot không còn trống; slot không hợp lệ; lỗi xử lý | BR-26, BR-27, BR-34, BR-42, BR-44, D-4, D-8 |
| Slot (suy ra, không cột mới) | Trống; Đã đặt (có lịch hoạt động); Đang giữ cho ĐX (`booked`, không lịch, có ĐX `pending`); Chặn giờ (`booked`, không lịch, không ĐX `pending`) | Còn trống; Đã đặt; Đang giữ cho đề xuất; Đã đặt (chip cũ) | BR-22, BR-34, US-18 |

Trạng thái suy ra của LT (không lưu): **"chưa được xét"** = `open` và không có ĐX `pending` (D-4, BR-39); **"đang có ĐX chờ"** = `open` và có ĐX `pending`. **"Slot thuộc LT"** = (LT chưa có lượt nào và slot `available` không lịch hoạt động) hoặc (LT đã có ít nhất một lượt và slot `booked` không lịch hoạt động). Định nghĩa này dùng ở M4 và E3.2 để biết có phải trả slot về `available` hay không.

### 3.3 State diagram

**Đề xuất (`slot_offers`)**

```mermaid
stateDiagram-v2
  [*] --> pending : T3 tạo ĐX, giữ chỗ slot (BR-22)
  pending --> accepted : chấp nhận hợp lệ (BR-24)
  pending --> declined : bệnh nhân từ chối (BR-25)
  pending --> declined : chấp nhận thất bại trùng giờ (BR-37)
  pending --> declined : hủy mục chờ (BR-27)
  pending --> expired : T1 hoặc phản hồi sau hạn (BR-23, Q34)
  pending --> revoked : staff thu hồi (BR-27)
  pending --> revoked : slot bị mở lại hoặc đổi giờ (BR-34)
  accepted --> [*]
  declined --> [*]
  expired --> [*]
  revoked --> [*]
```

**Mục chờ (`waitlist_entries`)**

```mermaid
stateDiagram-v2
  [*] --> waiting : staff thêm (US-01) hoặc BR-33 tạo mới có cờ
  waiting --> offered : T3 tạo ĐX
  offered --> waiting : từ chối, trùng giờ (chuỗi = 0)
  offered --> waiting : hết hạn, chuỗi + 1 nhỏ hơn 3
  offered --> waiting : ĐX bị thu hồi (chuỗi giữ nguyên)
  offered --> scheduled : chấp nhận (BR-24)
  offered --> cancelled : hết hạn lần thứ 3 liên tiếp (no_response, BR-25)
  offered --> cancelled : staff hoặc bệnh nhân hủy (manual, ĐX declined)
  waiting --> cancelled : staff hoặc bệnh nhân hủy (manual)
  waiting --> expired : đến ngày nhỏ hơn hôm nay UTC+7 (T2, BR-28)
  scheduled --> [*]
  cancelled --> [*]
  expired --> [*]
```

Ghi chú: `waiting` và `offered` là "đang hoạt động" cho chỉ mục BR-15 / BR-40; `scheduled` không còn hoạt động, nên staff tạo được MC mới nếu bệnh nhân cần chờ tiếp (OQ-10). BR-33 với MC đã có chỉ bật cờ, không đổi trạng thái. Sửa mức ưu tiên (US-03) không đổi trạng thái.

**Lần trống (`slot_vacancies`)**

```mermaid
stateDiagram-v2
  [*] --> ChuaXet : slot chuyển sang available (hủy lịch, mở lại, thêm slot)
  ChuaXet --> CoDeXuatCho : T3 tạo ĐX (lượt n, n nhỏ hơn hoặc bằng 5)
  CoDeXuatCho --> ChuaXet : ĐX từ chối, hết hạn, trùng giờ, hủy mục chờ
  ChuaXet --> ChuaXet : lỗi xử lý, attempts + 1 nhỏ hơn 3
  CoDeXuatCho --> closed : ĐX accepted (filled)
  CoDeXuatCho --> closed : staff thu hồi (revoked) hoặc slot bị sửa (slot_changed)
  ChuaXet --> closed : không ứng viên, hết lượt, sát giờ (unfilled)
  ChuaXet --> closed : slot không còn trống (slot_unavailable) hoặc BR-42 (invalid_slot)
  ChuaXet --> closed : lỗi lần thứ 3 (processing_error)
  closed --> [*]
```

`ChuaXet` (chưa được xét) và `CoDeXuatCho` (có đề xuất chờ) đều là `status = 'open'`; đây là trạng thái suy ra (mục 3.2), không phải giá trị cột. `closed` là `status = 'closed'` kèm `outcome`.

**Slot (`slots.status`, trạng thái suy ra)**

```mermaid
stateDiagram-v2
  [*] --> Trong : thêm slot (HT-API-10, ghi LT)
  Trong --> DaDat : đặt thường (HT-API-12)
  DaDat --> Trong : hủy lịch (HT-API-16, ghi LT)
  Trong --> DangGiu : T3 tạo ĐX (booked, không lịch)
  DangGiu --> DaDat : chấp nhận, tạo lịch
  DangGiu --> DangGiu : ĐX kết thúc, T3 mời người kế tiếp
  DangGiu --> Trong : hết ứng viên, hết lượt, sát giờ (BR-26)
  DangGiu --> Trong : staff thu hồi (D-1, không ghi LT)
  DangGiu --> Trong : staff mở lại (BR-34, ĐX thu hồi, ghi LT mới)
  DangGiu --> ChanGio : staff đổi giờ, ĐX thu hồi (Cần xác nhận CX-01)
  Trong --> ChanGio : staff chặn giờ (HT-API-11)
  ChanGio --> Trong : staff mở lại (HT-API-11, ghi LT)
  DaDat --> ChanGio : Hủy do bác sĩ / bệnh viện (BR-33, không ghi LT)
```

Ánh xạ: `Trong` = `available`; `DaDat`, `DangGiu`, `ChanGio` đều là `booked` (phân biệt bằng lịch hoạt động và ĐX `pending`). "ĐX kết thúc, mời kế tiếp": giữa lúc ĐX cũ kết thúc và T3 tạo ĐX mới, slot `booked` không lịch không ĐX chờ (giống chặn giờ trong tối đa một chu kỳ); LT `open` cho biết slot vẫn thuộc LT. Giao diện staff dùng N-06 nên trong khoảng này không có nhãn "đang giữ" (chấp nhận, tối đa 10 giây; **Cần xác nhận** CX-20).

### 3.4 Constraint: consistency, concurrency, idempotency

**Chỉ mục duy nhất từng phần**

| Mã | Chỉ mục | Ràng buộc | Nguồn |
|---|---|---|---|
| U-1 | `one_pending_offer_per_slot` on `slot_offers(slot_id) where status = 'pending'` | 1 ĐX đang chờ mỗi slot | BR-40, BR-20, AC-06.10, AC-11.11 a |
| U-2 | `one_pending_offer_per_patient` on `slot_offers(patient_id) where status = 'pending'` | 1 ĐX đang chờ mỗi bệnh nhân | BR-40, BR-20, AC-05.12 |
| U-3 | `one_active_waitlist_per_patient_specialization` on `waitlist_entries(patient_id, specialization_id) where status in ('waiting','offered')` | 1 MC hoạt động mỗi bệnh nhân mỗi chuyên khoa | BR-40, BR-15, AC-09.2 |
| U-4 | `one_open_vacancy_per_slot` on `slot_vacancies(slot_id) where status = 'open'` | 1 LT mở mỗi slot (kỹ thuật, để `on conflict do nothing`) | D-9, ADR-008 |
| U-0 | `one_active_appointment_per_slot` (đã có) | 1 lịch hoạt động mỗi slot | BR-40, BR-03, AC-11.8 |

**Update có điều kiện** (nguyên tắc V, điểm chung 10): mọi chuyển trạng thái ĐX / MC / LT viết dạng `update ... where id = $1 and status = '<trạng thái nguồn>' returning ...`; 0 dòng nghĩa là đã có thao tác khác thắng, service trả lỗi nghiệp vụ 409 (endpoint) hoặc bỏ qua (worker). Hết hạn thêm điều kiện `expires_at < now()`.

**Thứ tự khóa thống nhất: lịch, slot, ĐX, MC, LT** (D-9, RK-1)

| Luồng | Thứ tự khóa thực tế | Ghi chú |
|---|---|---|
| HT-API-16 hủy lịch | lịch (`for update`), slot (khóa ngầm bởi `update`), LT (INSERT) | Như F-2 hiện có |
| HT-API-11 sửa slot | slot (`for update`), ĐX (update có điều kiện), MC, LT (đóng cũ, INSERT mới) | Mới: trước đây không giao dịch (RK-3) |
| HT-API-10 thêm slot | slot (INSERT), LT (INSERT) | |
| T1 hết hạn | slot, ĐX, MC | |
| T3 xét LT | slot (`for update skip locked`), LT (`for update`), MC (`for update of w skip locked`), INSERT ĐX | LT khóa trước MC là ngoại lệ có kiểm soát: mọi luồng đổi LT đều khóa slot trước, nên khóa slot đã tuần tự hóa LT; MC dùng `skip locked` nên không chờ vòng (**Cần xác nhận** CX-21) |
| N-10 chấp nhận | slot, ĐX, (INSERT lịch), MC, LT | Đọc ĐX không khóa trước để biết `slot_id` (bất biến) |
| N-11 từ chối, N-07 thu hồi | slot, ĐX, MC, (LT khi thu hồi) | |
| N-04 / N-13 hủy MC | slot (nếu có ĐX chờ), ĐX, MC | Nhánh `waiting` chỉ khóa MC; nếu MC vừa thành `offered` thì làm lại theo nhánh có ĐX (E10.2) |
| N-05 BR-33 | lịch, slot, MC | |
| N-01 thêm MC, N-03 sửa ưu tiên | MC | |

**Idempotency**

| Mã | Điểm | Cách bảo đảm |
|---|---|---|
| I-1 | Ghi LT hai lần cho cùng slot (ví dụ hủy rồi thao tác khác trước khi xét) | `insert ... on conflict (slot_id) where status = 'open' do nothing` (U-4) |
| I-2 | Worker chết sau khi tạo ĐX | Tạo ĐX, giữ chỗ, đổi MC trong **một** giao dịch; không có bước "đánh dấu đã xử lý" riêng, LT tự thành "có ĐX chờ" (ADR-008, mục 4.3 #2 Bước 3) |
| I-3 | Hai chu kỳ / hai tiến trình xét cùng LT | `skip locked` trên slot; U-1, U-2 là lớp cuối; `23505` trong worker: rollback, không tăng `attempts` |
| I-4 | Hết hạn chạy hai lần | Update có điều kiện `status = 'pending' and expires_at < now()`; cập nhật MC trong cùng giao dịch chỉ khi update ĐX trả 1 dòng (AC-06.10) |
| I-5 | Bệnh nhân bấm chấp nhận hai lần | Lần hai: 409 "Đề xuất không còn chờ phản hồi"; U-0 là lớp cuối |
| I-6 | `tick()` chạy chồng (chu kỳ trước chưa xong) | Cờ `running` trong `worker.js`; chu kỳ mới thấy cờ thì bỏ qua; cờ trả trong `finally` (D-6) |
| I-7 | Khởi động lại nhiều lần | `migrate` idempotent; seed bỏ qua slot có LT mở; không seed bảng mới (BR-39) |

**Consistency khác**

- Thời gian: mọi so sánh theo `Asia/Ho_Chi_Minh` trong SQL: thời điểm bắt đầu slot `(s.date + s.start_time) at time zone 'Asia/Ho_Chi_Minh'`; hôm nay `(now() at time zone 'Asia/Ho_Chi_Minh')::date`; `expires_at` là `timestamptz` (BR-32, Q24, điểm chung 8). Không đổi cấu hình múi giờ DB.
- Mỗi giao dịch của worker: `SET LOCAL statement_timeout` (mặc định 5000 ms, env) để tránh treo âm thầm (R-D2).
- Không có trạng thái nghiệp vụ trong bộ nhớ tiến trình; mọi thứ cần sau khởi động lại nằm trong DB (BR-39, ADR-010).
- Bất biến kiểm được bằng test: (a) slot có ĐX `pending` thì `slots.status = 'booked'` và không có lịch hoạt động; (b) ĐX `pending` thì LT của nó `open` và MC `offered`; (c) MC `offered` thì có đúng 1 ĐX `pending` của MC đó; (d) LT `closed` thì không có ĐX `pending`.

---

## 4. API & Event Catalogue

### 4.1 Endpoint mới

Mọi endpoint mới dưới `/api`, qua `demoAuth` (401 như hiện có) và `requireRole` (403 "Không đủ quyền"), phản hồi dạng `{ data }` hoặc `{ error }` như endpoint cũ; lỗi qua `featureErrorHandler` (D-7). Tham số ngày dạng `YYYY-MM-DD`, giờ `HH:MI`.

| Mã | Method, path | Role | Request chính | Response thành công | Mã lỗi (thông báo tiếng Việt) | US / AC / BR |
|---|---|---|---|---|---|---|
| N-01 | `POST /api/staff/waitlist` | staff | `{ patientId, specializationId, doctorId?, fromDate, toDate, preferredType?, priority?, priorityReason, note? }` | `201 { data: entry (staff view) }` | 400 "Thiếu {trường}", "Ngày không hợp lệ", "Khoảng ngày không hợp lệ", "Đến ngày tối đa 30 ngày sau ngày tạo", "Ghi chú tối đa 200 ký tự", "Mức ưu tiên không hợp lệ", "Lý do sửa mức ưu tiên là bắt buộc, tối đa 200 ký tự", "Hình thức khám không hợp lệ", "Bệnh nhân phải có hồ sơ và tài khoản bệnh nhân", "Bác sĩ không thuộc chuyên khoa đã chọn"; 404 "Không tìm thấy chuyên khoa", "Không tìm thấy bác sĩ"; 409 "Bệnh nhân đã có mục chờ đang hoạt động cho chuyên khoa này" | US-01; BR-14, BR-15, BR-16, BR-36, BR-40 |
| N-02 | `GET /api/staff/waitlist?status=&specializationId=` | staff | Query lọc (mặc định `waiting,offered`) | `200 { data: [entry + patientName, doctorName, specialization, appointmentWarning] }`; `status` hiển thị `expired` cho MC `waiting` quá "đến ngày" kể cả trước khi T2 chạy | 400 "Trạng thái không hợp lệ" | US-02, AC-05.8; BR-28, BR-31, BR-32, BR-38 |
| N-03 | `PATCH /api/staff/waitlist/:id/priority` | staff | `{ priority, reason }` (trường khác như `affected` bị bỏ qua) | `200 { data: entry }` | 400 "Mức ưu tiên không hợp lệ", lý do như N-01; 404 "Không tìm thấy mục chờ"; 409 "Mục chờ không còn hoạt động" | US-03 (Should), AC-09.5; BR-16, BR-36 |
| N-04 | `POST /api/staff/waitlist/:id/cancel` | staff | `{}` | `200 { data: entry cancelled }` | 404 "Không tìm thấy mục chờ"; 409 "Mục chờ không còn hoạt động" | US-04, AC-06.2; BR-27, BR-31 |
| N-05 | `POST /api/staff/appointments/:id/provider-cancel` | staff | `{ fromDate, toDate, preferredType?, priority?, priorityReason, note? }` (dùng khi phải tạo MC mới) | `200 { data: { appointment, waitlistEntry } }` | 400 như N-01; 404 "Không tìm thấy lịch hẹn"; 409 "Lịch hẹn không còn hoạt động" (AC-09.4) | US-09, AC-09.1..AC-09.4; BR-13, BR-33, BR-36, OQ-08 |
| N-06 | `GET /api/staff/offers?status=&date=` | staff | `status` một hoặc nhiều giá trị; `date` ngày slot | `200 { data: [offer: id, slotId, date, startTime, endTime, doctorName, room, patientName, waitlistEntryId, status, reason, expiresAt, createdAt, respondedAt, resolvedAt] }` | 400 "Trạng thái không hợp lệ", "Ngày không hợp lệ" | US-07, US-18, AC-11.1, AC-05.1; BR-22, BR-29, BR-31 |
| N-07 | `POST /api/staff/offers/:id/revoke` | staff | `{}` | `200 { data: offer revoked }` | 404 "Không tìm thấy đề xuất"; 409 "Đề xuất không còn chờ phản hồi", "Đề xuất đã hết hạn" | US-08, AC-11.6, AC-11.12; BR-27 (D-1) |
| N-08 | `GET /api/staff/vacancies?date=&status=` | staff | Lọc theo ngày slot, `open` / `closed` | `200 { data: [vacancy: id, slotId, date, startTime, doctorName, cause, status, outcome, offerCount, createdAt, closedAt] }` | 400 "Trạng thái không hợp lệ", "Ngày không hợp lệ" | US-17, AC-05.3, AC-06.3, AC-06.6, AC-06.7; BR-26, BR-44, D-8 |
| N-09 | `GET /api/my-offers?status=` | patient | Mặc định mọi trạng thái, mới nhất trước | `200 { data: [offer: id, status, reason (chỉ `conflict`), doctorName, specialization, room, date, startTime, endTime, expiresAt, defaultType, createdAt, respondedAt] }`; không có mức ưu tiên, cờ, vị trí, ghi chú, người tạo | 400 "Trạng thái không hợp lệ" | US-10, US-19, AC-05.1, AC-06.4, AC-11.3; BR-29, BR-30, BR-31 |
| N-10 | `POST /api/my-offers/:id/accept` | patient | `{ type? }` (`in_person` / `online`; thiếu thì lấy hình thức của MC) | `200 { data: { offer, appointment } }` | 404 "Không tìm thấy đề xuất"; 403 "Không đủ quyền"; 400 "Hình thức khám không hợp lệ"; 409 "Đề xuất đã hết hạn", "Khung giờ không còn khả dụng", "Đề xuất không còn chờ phản hồi" | US-11, AC-11.1..AC-11.12; BR-23, BR-24, BR-34, BR-37 |
| N-11 | `POST /api/my-offers/:id/decline` | patient | `{}` | `200 { data: offer declined }` | 404 "Không tìm thấy đề xuất"; 403 "Không đủ quyền"; 409 "Đề xuất đã hết hạn", "Đề xuất không còn chờ phản hồi" | US-12, AC-11.4, AC-06.1, AC-06.8, AC-06.9; BR-25, BR-37 |
| N-12 | `GET /api/my-waitlist` | patient | | `200 { data: [entry: id, specialization, doctorName, fromDate, toDate, preferredType, status, createdAt] }` (loại trường nhạy cảm) | | US-13 (Could); BR-30, BR-31 |
| N-13 | `POST /api/my-waitlist/:id/cancel` | patient | `{}` | `200 { data: entry cancelled }` | 404 "Không tìm thấy mục chờ"; 403 "Không đủ quyền"; 409 "Mục chờ không còn hoạt động" | US-14 (Could), AC-06.2; BR-27, BR-31 |

Lỗi chung cho mọi endpoint mới (D-7): vi phạm chỉ mục duy nhất ngoài các ca đã bắt riêng: 409 "Dữ liệu vừa được thay đổi bởi thao tác khác, vui lòng thử lại"; lỗi khác: 500 "Lỗi hệ thống, vui lòng thử lại" (chi tiết chỉ ghi log). Thứ tự kiểm của N-10: tồn tại (404), sở hữu (403), hình thức (400), rồi trạng thái trong giao dịch (409).

Mã HTTP cho "Đề xuất đã hết hạn" chọn 409 (thao tác xung đột với trạng thái hiện tại), **Cần xác nhận** CX-04.

### 4.2 Endpoint cũ được tái sử dụng (giữ nguyên hợp đồng)

| Mã | Endpoint | Cách dùng trong chức năng mới | Thay đổi bên trong | Hợp đồng |
|---|---|---|---|---|
| HT-API-01 | `GET /health` | Không | Không | Giữ nguyên (D-6) |
| HT-API-02 | `GET /api/demo-users` | Staff chọn bệnh nhân cho MC (lọc `role = patient`, dùng `patientId`) | Không | Giữ nguyên (điểm chung 14) |
| HT-API-03, 04 | `POST /api/demo-login`, `GET /api/me` | Đăng nhập demo | Không | Giữ nguyên |
| HT-API-05, 06 | `GET /api/specializations`, `GET /api/doctors` | Danh sách chuyên khoa, bác sĩ cho form MC; `availableSlots` tự không đếm slot giữ | Không | Giữ nguyên |
| HT-API-07, 08 | Slot trống theo bác sĩ / toàn bộ | Slot giữ không xuất hiện (AC-05.1) | Không | Giữ nguyên |
| HT-API-09 | `GET /api/slots` | Staff xem slot; frontend ghép nhãn từ N-06 | Không | Giữ nguyên (OQ-02) |
| HT-API-10 | `POST /api/slots` | Kích hoạt (cause `slot_created`) | Giao dịch mới: INSERT slot + INSERT LT | `201`, slot `available` trong phản hồi (BR-35) |
| HT-API-11 | `PUT /api/slots/:id` | Kích hoạt khi `booked` sang `available`; thu hồi ĐX khi sửa slot đang giữ | Giao dịch có khóa dòng; giữ thứ tự 400 / 409 / 404 và lỗi `id` body ghi đè (HT-GAP-07) | Giữ nguyên request, response, mã lỗi (OQ-04) |
| HT-API-12 | `POST /api/appointments` | Slot giữ trả 409 "Khung giờ đã được đặt" | Không | Giữ nguyên (Q14) |
| HT-API-13, 14, 15 | Lịch của tôi, lịch cho staff, xác nhận | Lịch từ ĐX là lịch thường | Không | Giữ nguyên (AC-11.10) |
| HT-API-16 | `POST /api/appointments/:id/cancel` | Kích hoạt (cause `appointment_cancelled`) | Thêm 1 INSERT LT trong giao dịch có sẵn | Giữ nguyên; lỗi INSERT thành 500 tiếng Việt (D-7 b) |

### 4.3 Sự kiện nội bộ, bản ghi outbox và `tick()`

Không có event bus. "Sự kiện" là thay đổi dữ liệu được ghi trong giao dịch và được đọc lại bởi `tick()` (ADR-008).

| Mã | Sự kiện | Biểu diễn trong dữ liệu | Nơi phát sinh | Nơi tiêu thụ | Nguồn |
|---|---|---|---|---|---|
| EV-01 | Lần trống mở | INSERT `slot_vacancies (slot_id, cause, status 'open', created_at)`, `on conflict do nothing`; `cause` thuộc `appointment_cancelled`, `slot_reopened`, `slot_created` | `cancelAppointment`, `updateSlot`, `createSlot` (giao dịch gốc) | T3 | BR-17, BR-35 (D-3), BR-44, D-10 |
| EV-02 | Đề xuất được tạo | INSERT `slot_offers` `pending` | T3 | N-06, N-09 (frontend tải lại) | BR-22, BR-29 |
| EV-03 | Đề xuất kết thúc | ĐX `accepted` / `declined` / `expired` / `revoked` + `resolved_at` | N-10, N-11, N-07, T1, N-04, N-13, HT-API-11 | Khi LT còn `open` và không còn ĐX chờ: T3 xét lại (đây là cách "từ chối / hết hạn" kích hoạt BR-17, không cần bản ghi riêng) | BR-17, BR-25, D-4 |
| EV-04 | Lần trống đóng | LT `closed` + `outcome` + `closed_at` | T3, N-10, N-07, HT-API-11, `recordFailure` | N-08 | BR-26, BR-44, D-8 |

`worker.tick()` (không phải HTTP):

| Pha | Hàm | Việc làm | Giới hạn mỗi chu kỳ | Nguồn |
|---|---|---|---|---|
| T1 | `offerService.expireDueOffers()` | ĐX `pending` có `expires_at < now()`: mỗi ĐX một giao dịch theo E2.2, E2.3 | `WAITLIST_EXPIRE_BATCH` (mặc định 50) | BR-23, BR-25, D-5, ADR-010 |
| T2 | `waitlistService.expireOutdatedEntries()` | Một câu update có điều kiện: MC `waiting` có `to_date` < hôm nay UTC+7 thành `expired` | Một câu SQL | BR-28 (**Cần xác nhận** CX-03 việc đặt vào `tick()`) |
| T3 | `offerService.processOpenVacancies()` | Lấy tối đa N LT "chưa xét" theo `created_at`, xử lý trong lô theo giờ bắt đầu slot tăng dần; mỗi LT một giao dịch theo M4..M6 / E3 / E4 / E11; lỗi theo E7 | `WAITLIST_VACANCIES_PER_TICK` (mặc định 20) | BR-17..BR-22, BR-20, BR-39, D-4, D-5, D-8 |

Biến môi trường (đọc ở `src/config/waitlist.js`, Q37, GA-9):

| Biến | Mặc định | Kiểm | Nguồn |
|---|---|---|---|
| `OFFER_RESPONSE_MINUTES` | 30 | số nguyên > 0 | BR-23 (Q13 Assumed) |
| `OFFER_MIN_LEAD_HOURS` | 3 | số > 0 | BR-21 (Q15 Assumed) |
| `OFFER_MAX_PER_VACANCY` | 5 | số nguyên > 0 | BR-21 (Q43) |
| `WAITLIST_WORKER_ENABLED` | `true` | `true` / `false` | D-6, D-11 |
| `WAITLIST_TICK_SECONDS` | 10 | 1..59, sai thì dùng 10 và log | D-5 |
| `WAITLIST_VACANCIES_PER_TICK` | 20 | số nguyên > 0 | D-5, R-D8 |
| `WAITLIST_EXPIRE_BATCH` | 50 | số nguyên > 0 | D-5 |
| `WAITLIST_MAX_ATTEMPTS` | 3 | số nguyên > 0 | D-8 |
| `WAITLIST_STATEMENT_TIMEOUT_MS` | 5000 | số nguyên > 0 | D-6 |
| (hằng số, không env) `NO_RESPONSE_LIMIT = 3` | 3 | | BR-25 (Q37 không liệt kê; **Cần xác nhận** CX-14) |

---

## 5. Data Model chi tiết

### 5.1 Migration bổ sung (nối vào cuối chuỗi SQL trong `src/db/migrate.js`)

Nguyên tắc: chỉ `create table if not exists`, `create index if not exists`; không `alter` bảng cũ, không đổi CHECK của `slots.status`; chạy lại nhiều lần không lỗi (ADR-005). Không có bước gỡ schema (RB-5): rollback là tắt vòng (`WAITLIST_WORKER_ENABLED=false`) hoặc gỡ code, bảng để lại.

```sql
create table if not exists waitlist_entries (
  id serial primary key,
  patient_id integer not null references patients(id),
  specialization_id integer not null references specializations(id),
  doctor_id integer references doctors(id),
  from_date date not null,
  to_date date not null,
  preferred_type varchar(20) not null default 'in_person'
    check (preferred_type in ('in_person', 'online')),
  priority smallint not null default 3 check (priority between 1 and 3),
  affected boolean not null default false,
  affected_appointment_id integer references appointments(id),
  note varchar(200),
  status varchar(20) not null default 'waiting'
    check (status in ('waiting', 'offered', 'scheduled', 'cancelled', 'expired')),
  cancel_reason varchar(20) check (cancel_reason in ('no_response', 'manual')),
  no_response_streak smallint not null default 0 check (no_response_streak >= 0),
  created_by integer not null references users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (to_date >= from_date),
  check ((status = 'cancelled') = (cancel_reason is not null)),
  check (not affected or affected_appointment_id is not null)
);

create unique index if not exists one_active_waitlist_per_patient_specialization
  on waitlist_entries(patient_id, specialization_id)
  where status in ('waiting', 'offered');

create index if not exists waitlist_entries_candidate_idx
  on waitlist_entries(specialization_id, priority, created_at)
  where status = 'waiting';

create table if not exists waitlist_priority_history (
  id serial primary key,
  waitlist_entry_id integer not null references waitlist_entries(id),
  old_priority smallint check (old_priority between 1 and 3),
  new_priority smallint not null check (new_priority between 1 and 3),
  reason varchar(200) not null check (length(btrim(reason)) > 0),
  changed_by integer not null references users(id),
  changed_at timestamptz not null default now()
);

create index if not exists waitlist_priority_history_entry_idx
  on waitlist_priority_history(waitlist_entry_id);

create table if not exists slot_vacancies (
  id serial primary key,
  slot_id integer not null references slots(id),
  cause varchar(30) not null
    check (cause in ('appointment_cancelled', 'slot_reopened', 'slot_created')),
  status varchar(10) not null default 'open' check (status in ('open', 'closed')),
  outcome varchar(30) check (outcome in (
    'filled', 'unfilled_no_candidate', 'unfilled_max_offers', 'unfilled_near_start',
    'revoked', 'slot_changed', 'slot_unavailable', 'invalid_slot', 'processing_error')),
  attempts smallint not null default 0 check (attempts >= 0),
  last_error varchar(500),
  created_at timestamptz not null default now(),
  closed_at timestamptz,
  check (
    (status = 'open' and outcome is null and closed_at is null)
    or (status = 'closed' and outcome is not null and closed_at is not null)
  )
);

create unique index if not exists one_open_vacancy_per_slot
  on slot_vacancies(slot_id) where status = 'open';

create index if not exists slot_vacancies_open_idx
  on slot_vacancies(created_at) where status = 'open';

create index if not exists slot_vacancies_slot_idx on slot_vacancies(slot_id);

create table if not exists slot_offers (
  id serial primary key,
  vacancy_id integer not null references slot_vacancies(id),
  slot_id integer not null references slots(id),
  waitlist_entry_id integer not null references waitlist_entries(id),
  patient_id integer not null references patients(id),
  status varchar(20) not null default 'pending'
    check (status in ('pending', 'accepted', 'declined', 'expired', 'revoked')),
  reason varchar(30),
  slot_date date not null,
  slot_start_time time not null,
  slot_end_time time not null,
  expires_at timestamptz not null,
  appointment_id integer references appointments(id),
  created_at timestamptz not null default now(),
  responded_at timestamptz,
  resolved_at timestamptz,
  check (
    (status = 'declined' and reason in ('patient', 'conflict', 'waitlist_cancelled'))
    or (status = 'revoked' and reason in ('staff', 'slot_changed'))
    or (status in ('pending', 'accepted', 'expired') and reason is null)
  ),
  check ((status = 'accepted') = (appointment_id is not null)),
  check ((status = 'pending') = (resolved_at is null))
);

create unique index if not exists one_pending_offer_per_slot
  on slot_offers(slot_id) where status = 'pending';

create unique index if not exists one_pending_offer_per_patient
  on slot_offers(patient_id) where status = 'pending';

create index if not exists slot_offers_due_idx
  on slot_offers(expires_at) where status = 'pending';

create index if not exists slot_offers_vacancy_idx on slot_offers(vacancy_id);
create index if not exists slot_offers_patient_slot_idx on slot_offers(patient_id, slot_id);
create index if not exists slot_offers_entry_idx on slot_offers(waitlist_entry_id);

-- Chỉ mục hiệu năng trên bảng cũ (HT-GAP-15, BR-41): không đổi cột, không đổi CHECK
create index if not exists appointments_patient_idx on appointments(patient_id);
create index if not exists slots_doctor_date_idx on slots(doctor_id, date);
create index if not exists slots_date_idx on slots(date);
```

### 5.2 Bảng tóm tắt cột

| Bảng | Cột | Kiểu | Ràng buộc / ý nghĩa | Nguồn |
|---|---|---|---|---|
| `waitlist_entries` | `patient_id`, `specialization_id`, `doctor_id` | integer FK | chuyên khoa bắt buộc, bác sĩ tùy chọn; service kiểm bác sĩ thuộc chuyên khoa | BR-15, BR-18 |
| | `from_date`, `to_date` | date | `to_date >= from_date`; `to_date <= hôm nay UTC+7 + 30` kiểm ở service (thời điểm tạo) | BR-15, BR-28, BR-32 |
| | `preferred_type` | varchar(20) | `in_person` / `online`; mặc định khi chấp nhận không gửi hình thức | BR-15, BR-37, AC-11.2 |
| | `priority` | smallint | 1 Khẩn, 2 Cao, 3 Thường (mặc định) | BR-16 (Q5 Assumed) |
| | `affected`, `affected_appointment_id` | boolean, FK | chỉ gán qua N-05; N-01, N-03 không nhận | BR-33, BR-36, AC-09.5 |
| | `note` | varchar(200) | không ghi chẩn đoán (nhắc trên UI, không kiểm tự động được) | BR-15 |
| | `status`, `cancel_reason`, `no_response_streak` | | mục 3.2 | BR-25, BR-28 |
| | `created_by`, `created_at`, `updated_at` | FK users, timestamptz | `created_at` là "thời điểm vào danh sách" (BR-19), không đổi khi BR-33 gắn cờ | BR-15, BR-19, BR-33 |
| `waitlist_priority_history` | `old_priority` (null khi tạo), `new_priority`, `reason`, `changed_by`, `changed_at` | | mỗi lần gán (tạo, BR-33 tạo mới) và mỗi lần sửa | BR-36 |
| `slot_vacancies` | `slot_id`, `cause`, `status`, `outcome`, `attempts`, `last_error`, `created_at`, `closed_at` | | `created_at` = mốc slot trống; `closed_at` + `outcome` = kết quả cuối | BR-44, D-8 |
| `slot_offers` | `vacancy_id`, `slot_id`, `waitlist_entry_id`, `patient_id` | FK | `slot_id`, `patient_id` dư thừa có chủ đích cho U-1, U-2 | BR-40 |
| | `slot_date`, `slot_start_time`, `slot_end_time` | date, time | ảnh chụp lúc tạo, so khi chấp nhận | BR-34 |
| | `expires_at` | timestamptz | `now() + OFFER_RESPONSE_MINUTES` | BR-23 |
| | `status`, `reason`, `appointment_id` | | mục 3.2 | BR-24, BR-27, BR-37 |
| | `created_at`, `responded_at`, `resolved_at` | timestamptz | mốc tạo, phản hồi (chỉ khi bệnh nhân phản hồi), kết quả | BR-44 |

### 5.3 Truy vấn then chốt (mẫu, tham số hóa, nguyên tắc IV)

Chọn ứng viên (BR-18, BR-19, BR-20, BR-32), trong giao dịch T3 sau khi đã khóa slot `$1`:

```sql
select w.id, w.patient_id, w.preferred_type
from waitlist_entries w
join slots s on s.id = $1
join doctors d on d.id = s.doctor_id
where w.status = 'waiting'
  and w.specialization_id = d.specialization_id
  and (w.doctor_id is null or w.doctor_id = s.doctor_id)
  and s.date between w.from_date and w.to_date
  and w.to_date >= (now() at time zone 'Asia/Ho_Chi_Minh')::date
  and not exists (
    select 1 from appointments a join slots s2 on s2.id = a.slot_id
    where a.patient_id = w.patient_id and a.status in ('booked', 'confirmed')
      and s2.date = s.date and s2.start_time < s.end_time and s2.end_time > s.start_time)
  and not exists (
    select 1 from slot_offers o where o.patient_id = w.patient_id and o.status = 'pending')
  and not exists (
    select 1 from slot_offers o
    where o.patient_id = w.patient_id and o.slot_id = s.id and o.status in ('declined', 'expired'))
order by w.priority asc, w.affected desc, (w.doctor_id is not null) desc, w.created_at asc, w.id asc
limit 1
for update of w skip locked;
```

Lần trống chưa xét (D-4), sau đó service sắp lại theo giờ bắt đầu slot trong lô (BR-20):

```sql
select v.id, v.slot_id, s.date, s.start_time
from slot_vacancies v join slots s on s.id = v.slot_id
where v.status = 'open'
  and not exists (select 1 from slot_offers o where o.vacancy_id = v.id and o.status = 'pending')
order by v.created_at asc
limit $1;
```

Ghi lần trống (ADR-008): `insert into slot_vacancies (slot_id, cause) values ($1, $2) on conflict (slot_id) where status = 'open' do nothing;`

### 5.4 Seed (BR-39, không ghi đè)

| Thay đổi trong `seed.js` | Mục đích | Ảnh hưởng 14 test |
|---|---|---|
| `resetData()`: thêm `slot_offers, waitlist_priority_history, slot_vacancies, waitlist_entries` vào danh sách `truncate ... restart identity cascade` | Cô lập test (D-11). `cascade` đã kéo theo do FK, liệt kê rõ để đọc được | Không (bảng mới rỗng) |
| Upsert slot mẫu: thêm `where not exists (select 1 from slot_vacancies v where v.slot_id = slots.id and v.status = 'open')` vào nhánh `on conflict do update` | Không đổi ngày / giờ / trạng thái slot đang có LT mở (gồm slot đang giữ), giữ đúng ảnh chụp BR-34, không mở lại slot giữ | Không (sau reset không có LT) |
| Upsert lịch mẫu id 1, 2: thêm điều kiện tương tự theo `excluded.slot_id` | Không kích hoạt lại lịch mẫu đã hủy trên slot đang có LT mở (tránh slot vừa có lịch vừa có ĐX chờ) | Không |
| Không insert dữ liệu mẫu cho 4 bảng mới | Không ghi đè dữ liệu thật của chức năng mới khi khởi động | Không |

Nếu nhóm muốn dữ liệu demo cho danh sách chờ: chỉ thêm bằng `insert ... on conflict (id) do nothing` và không đặt lại sequence xuống thấp hơn `max(id)` (**Cần xác nhận** CX-09).

---

## 6. Danh sách file thêm / sửa

Gốc: `medbook/`. Thứ tự hiện thực đề xuất: tài liệu, migrate / seed, service cũ (chạy 14 test), phần mới, frontend (nguyên tắc I, VII, GA-4).

### 6.1 Thêm mới

| File | Nội dung | Truy vết |
|---|---|---|
| `doc/adr/008-vacancy-outbox.md` | ADR-008 | D-3, D-4, D-10 |
| `doc/adr/009-worker-in-web-process.md` | ADR-009 | D-6 |
| `doc/adr/010-offer-expiry-polling.md` | ADR-010 | D-5 |
| `doc/adr/011-feature-errors-and-retry.md` | ADR-011 | D-7, D-8 |
| `src/config/waitlist.js` | Đọc / kiểm biến môi trường, hằng số BR-25 | Q37, D-5, D-6 |
| `src/middleware/featureErrorHandler.js` | Middleware lỗi cho router mới | D-7(a) |
| `src/repositories/waitlistRepository.js` | MC + lịch sử ưu tiên | BR-15, 18, 19, 28, 36, 38 |
| `src/repositories/offerRepository.js` | ĐX | BR-18, 20..25, 34, 37, 44 |
| `src/repositories/vacancyRepository.js` | LT (outbox) | BR-39, 44, D-4, D-7(b), D-8 |
| `src/services/offerService.js` | Chọn ứng viên, tạo / phản hồi / thu hồi / hết hạn ĐX, liệt kê | BR-17..27, 34, 37 |
| `src/services/waitlistService.js` | MC, BR-33, hết hạn MC | BR-13..16, 27, 28, 33, 36, 38 |
| `src/routes/waitlist.routes.js` | N-01..N-05, N-12, N-13 | Mục 4.1 |
| `src/routes/offers.routes.js` | N-06..N-11 | Mục 4.1 |
| `src/worker.js` | `tick()`, `start()`, `stop()` | D-5, D-6, ADR-009 |
| `tests/waitlist.test.js` | Test từ AC, test đồng thời, test khói vòng | Nguyên tắc VIII, BR-40, RB-9 |
| `public/js/views/waitlist.js` | View staff: danh sách chờ, đề xuất, kết quả lần trống | US-01..04, 07, 08, 17 |

### 6.2 Sửa

| File | Thay đổi | Truy vết |
|---|---|---|
| `server.js` | `require` 2 router mới + `app.use("/api", ...)` trước handler 404 `/api`; `start()` gọi `require("./src/worker").start()` sau `listen`. Không đổi `/health`, không đổi bộ xử lý lỗi, không đổi `module.exports` | D-6, D-7, ADR-009 |
| `src/db/migrate.js` | Nối SQL mục 5.1 | BR-40, BR-41 |
| `src/db/seed.js` | Mục 5.4 | BR-39, OQ-07 |
| `src/services/appointmentService.js` | `cancelAppointment`: thêm `vacancyRepository.openVacancy` trước `commit` | BR-17, D-3 |
| `src/services/slotService.js` | `createSlot` vào giao dịch + LT; `updateSlot` vào giao dịch có khóa dòng + thu hồi BR-34 + LT khi chuyển trạng thái | BR-17, BR-34, D-10, OQ-04 |
| `src/repositories/slotRepository.js` | Thêm `findForUpdateDetailed`, `insertSlot(client)`, `updateSlotTx(client)`; hàm cũ giữ nguyên | BR-34, nguyên tắc V |
| `src/repositories/appointmentRepository.js` | `countActiveBySlot(slotId, client?)`; thêm `hasOverlappingActive` | BR-18, BR-24 |
| `src/repositories/userRepository.js` | Thêm `findPatientAccount` | BR-14 |
| `package.json` | Chỉ script `test`: chạy tuần tự các file test (ví dụ `node --test --test-concurrency=1 tests/*.test.js`) vì hai file test cùng truncate một CSDL; không đổi dependencies (**Cần xác nhận** CX-10) | Nguyên tắc I, II, D-11 |
| `public/index.html` | Section `waitlistPanel`, `offerPanel`, `myOffers`, `myWaitlist`; metric mới | US-01, 02, 07, 10, 13, 17, 19 |
| `public/js/main.js` | `NAV`, `loadAll`, `bindEvents`, import view mới | BR-29 |
| `public/js/state.js` | Nhãn mới, `heldSlotIds` | US-07, 17, 18 |
| `public/js/ui.js` | `slotChip(status, held)`, `offerChip`, `waitlistChip` | US-18, BR-22 |
| `public/js/views/staff.js` | `loadManageSlots` ẩn thao tác slot đang giữ, hiện nhãn; `loadStaffAppointments` thêm "Hủy do bác sĩ / bệnh viện" | BR-33, BR-34, RK-14 |
| `public/js/views/patient.js` | Đề xuất của tôi (xem, chấp nhận, từ chối), mục chờ của tôi (xem, hủy) | US-10..14, 19 |
| `doc/data-model.md` | 4 bảng mới, chỉ mục, nghĩa mới của `slots.status = booked` | Nguyên tắc VII |
| `doc/backend-flows.md` | Luồng mới (mục 2), thứ tự khóa (3.4) | Nguyên tắc VII |
| `README.md` | Biến môi trường mục 4.3; hướng dẫn chạy test: dừng server dev hoặc đặt `WAITLIST_WORKER_ENABLED=false` | D-11, HT-GAP-14 |

### 6.3 Không sửa (cố ý)

`docker-compose.yml`, `Dockerfile` (nếu có), `src/db/pool.js`, `src/errors.js`, `src/utils/validate.js`, `src/middleware/demoAuth.js`, `requireRole.js`, `src/services/authService.js`, `src/repositories/doctorRepository.js`, `src/routes/auth.routes.js`, `doctors.routes.js`, `appointments.routes.js`, `tests/api.test.js`, `public/js/api.js`, `public/js/views/login.js`.

---

## 7. Điểm Cần xác nhận

| Mã | Nội dung | Lựa chọn tạm trong Blueprint | Ai xác nhận | Liên quan |
|---|---|---|---|---|
| CX-01 | Slot đang giữ bị đổi giờ (BR-34, AC-11.11 b): sau khi thu hồi ĐX, slot ở `booked` (như chặn giờ) hay `available`? BR-34 chỉ nói "không mời tiếp" | Giữ `booked`; staff mở lại thì thành LT mới | Medical Staff | BR-34, D-1 |
| CX-02 | Thứ tự xét LT: D-5 ghi "theo `created_at` tăng dần", BR-20 / AC-05.12 đòi "slot bắt đầu sớm hơn trước" | Chọn lô N theo `created_at` (D-5), xử lý trong lô theo giờ bắt đầu (BR-20). Khi tồn đọng nhiều hơn N, slot sớm hơn ở lô sau có thể bị xét sau | Người làm bài, BA | D-5, BR-20 |
| CX-03 | BR-28 (MC hết hạn) được ghi bền bằng pha T2 trong `tick()`; D-5 chỉ liệt kê 2 pha | Thêm T2 cùng cơ chế polling; API vẫn hiển thị `expired` theo ngày nếu T2 chưa chạy | Người làm bài | BR-28, D-5, ADR-010 |
| CX-04 | Mã HTTP cho "Đề xuất đã hết hạn" | 409 | IT, QA | BR-23, AC-11.5, AC-06.9 |
| CX-05 | MC sau khi ĐX bị thu hồi (staff hoặc slot bị sửa) về `waiting`? Activity 1 không ghi | Về `waiting`, chuỗi không đổi; vẫn được mời slot đó ở LT sau (thu hồi không phải "từ chối / bỏ lỡ") | Medical Staff | BR-25, BR-18, BR-27 |
| CX-06 | Khi tạo MC với mức mặc định 3, lý do (BR-36) có bắt buộc không | Bắt buộc ở N-01, N-05 khi tạo MC mới | Medical Staff, BA | BR-16, BR-36 |
| CX-07 | Ràng buộc "từ ngày" (được ở quá khứ không); mốc 30 ngày tính theo ngày UTC+7 lúc tạo | `from_date` không ràng buộc thêm; `to_date <= hôm nay UTC+7 + 30` | BA | BR-15, BR-32 |
| CX-08 | Loại vĩnh viễn BR-18 theo bệnh nhân hay theo MC; ĐX `declined` lý do `conflict` / `waitlist_cancelled` có tính là "từ chối" không | Theo bệnh nhân; mọi `declined` và `expired` đều loại khỏi slot đó | Medical Staff | BR-18, Q43, AC-05.4 |
| CX-09 | Seed: thêm điều kiện cho upsert lịch mẫu; có cần dữ liệu demo cho danh sách chờ không | Có điều kiện; không seed dữ liệu mới | IT, người làm bài | BR-39, OQ-07 |
| CX-10 | `node --test` chạy song song nhiều file; cờ `--test-concurrency` cần Node đủ mới (phiên bản Node của image chưa được kiểm trong Blueprint) | Đổi script `test` chạy tuần tự; nếu Node không hỗ trợ cờ thì đặt test mới vào `tests/api.test.js` (thêm test, không sửa 14 test cũ) | IT, QA | Nguyên tắc I, D-11 |
| CX-11 | N-05 khi bệnh nhân của lịch không có tài khoản patient (BR-14 áp cho MC) | Trả 400 "Bệnh nhân phải có hồ sơ và tài khoản bệnh nhân", không hủy lịch | Medical Staff | BR-14, BR-33 |
| CX-12 | AC-11.7 "S được mời ngay": hiểu là trong chu kỳ kế tiếp (≤ 10 giây) | Chu kỳ kế tiếp; test gọi `tick()` | BA, QA | AC-11.7, D-5 |
| CX-13 | Thêm chỉ mục trên `slots`, `appointments` có bị coi là "đổi cấu trúc bảng cũ" (điểm chung 3) không | Không (chỉ mục, không cột / CHECK) | Người làm bài, IT | HT-GAP-15, BR-41 |
| CX-14 | Ngưỡng 3 lần không phản hồi (BR-25) có cần cấu hình bằng env | Hằng số có mã BR-25 | Business Owner | BR-25, Q37 |
| CX-15 | UX nút "Hủy do bác sĩ / bệnh viện" (form trong dòng, hộp xác nhận) và đổi chữ "Giữ chỗ" của nút đặt thường thành "Đặt lịch" (Impact dòng 28) | Form trong dòng + hộp xác nhận; đổi chữ là tùy chọn, không đổi API | Medical Staff, người làm bài | R-01, RK-14 |
| CX-16 | LT đóng `processing_error` khi slot đang thuộc LT: trả slot `available` | Trả `available` (theo tinh thần BR-35 "slot giữ `available`") | IT, BA | D-8, BR-35 |
| CX-17 | `scheduled` không tính là "đang hoạt động" cho BR-15 / U-3 | Không tính (cho phép tạo MC mới, OQ-10) | Medical Staff | BR-15, OQ-10 |
| CX-18 | Staff có cần thấy LT đóng `slot_unavailable`, `invalid_slot` không, nhãn nào | N-08 trả mọi kết quả; UI hiện nhãn mục 3.2 | Medical Staff | BR-44, US-17 |
| CX-19 | Bệnh nhân có được thấy lý do "trùng giờ" của ĐX bị từ chối do chấp nhận thất bại | Có (chỉ `conflict`; không lộ thông tin người khác) | Medical Staff | BR-30, AC-11.7 |
| CX-20 | Khoảng tối đa một chu kỳ giữa ĐX cũ kết thúc và ĐX mới: slot không có nhãn "đang giữ" trên UI staff | Chấp nhận; giao diện vẫn ẩn thao tác nếu N-08 cho thấy LT `open` có lượt trước (tùy chọn) | Người làm bài | US-18, BR-34 |
| CX-21 | T3 khóa LT trước MC, khác thứ tự chữ của D-9 (MC trước LT) | Giữ, vì mọi luồng đổi LT đã khóa slot trước và MC dùng `skip locked`; reviewer Bước 5.1 kiểm lại deadlock | Người làm bài, reviewer 5.1 | D-9, RK-1 |
| CX-22 | 8 story Must chưa có AC riêng (US-01, 02, 04, 07, 10, 12, 17, 18): thiết kế ở đây dựa trên US và BR, chưa có AC để kiểm | Bổ sung AC trước khi lập task | BA, QA | OQ-12, R-05 |
| CX-23 | Tham số Q4, Q5, Q13, Q15 (Assumed) và Q27 (Open) | Mặc định theo BR hiện tại, đọc từ env | Hội đồng chuyên môn, Business Owner | OQ-11, GA-9 |
| CX-24 | Điều kiện của Bước 3 còn treo: GA-1 (BR-35 diễn giải D-3), GA-2 (Q51 = `available`, D-1), GA-3 (một tiến trình web) | Blueprint theo D-1, D-3, D-6; nếu D-3 bị bác áp dự phòng ADR-008 (ghi LT sau commit), chỉ đổi `vacancyRepository.openVacancy` và 3 điểm gọi | Business Owner, IT, Medical Staff | GA-1..GA-3 |

---

## Human Checkpoint

Chờ Human điền.

Nhóm rà soát Architecture Blueprint:

- [ ] Component boundary và responsibility có hợp lý không?
- [ ] Có ưu tiên **Reuse → Extend → New** không?
- [ ] Có component/API/entity nào được thêm nhưng chưa có lý do rõ ràng không?
- [ ] Critical Interaction Flow có thực hiện đúng Requirement không?
- [ ] Data ownership và State Transition có rõ ràng không?
- [ ] Có design element nào không truy vết được về Requirement/AC/Business Rule không?
- [ ] Có điểm nào AI tự giả định cần được xác nhận không?
