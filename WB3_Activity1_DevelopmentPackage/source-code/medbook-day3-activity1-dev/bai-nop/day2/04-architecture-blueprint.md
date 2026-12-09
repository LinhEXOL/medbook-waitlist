# Bước 4: Architecture Blueprint (Component and Responsibility Design)

**Đầu vào:** Architecture Decision (Option B) ở `03-architecture-decision.md`, Requirement Context ở `activity1-requirement/`, Current System Context
**Phạm vi chi tiết:** 7 story Must. Story Should chỉ được chừa điểm mở rộng (mục 6).

## 0. High-level Architecture

```mermaid
flowchart LR
  subgraph Browser
    P[patient.js<br/>Đề xuất cho tôi] 
    S[staff.js<br/>Danh sách chờ, Đề xuất]
  end
  subgraph Node["Tiến trình Node (một lệnh docker compose up)"]
    R1[appointments.routes<br/>doctors.routes] --> AS[appointmentService*]
    R1 --> SS[slotService*]
    R2[waitlist.routes NEW] --> WS[waitlistService NEW]
    R2 --> OS[offerService NEW]
    ENG[offerEngine NEW<br/>setInterval 10s]
  end
  subgraph PG[PostgreSQL 16]
    T1[(slots, appointments)]
    T2[(waitlist_entries NEW)]
    T3[(slot_vacancies NEW<br/>outbox)]
    T4[(slot_offers NEW)]
    T5[(notifications NEW)]
  end
  P --> R1 & R2
  S --> R1 & R2
  AS -- "INSERT trong giao dịch hủy" --> T3
  SS -- "INSERT khi booked→available" --> T3
  ENG -- "quét" --> T3
  ENG --> T4 & T5
  OS --> T4 & T1 & T5
  WS --> T2
```

`*` = Extend. Mọi mũi tên tới PostgreSQL đi qua repository (NT-III); sơ đồ lược bỏ lớp repository cho gọn.

---

## 1. Structural View

| Component | Reuse / New / Extend | Responsibility | Component / service liên quan | Requirement liên quan |
| --- | --- | --- | --- | --- |
| CMP-01 `src/db/migrate.js` | Extend | Tạo ENT-01 → ENT-04 và chỉ mục, idempotent (`create … if not exists`); không đổi bảng cũ | HT-CMP-03 | NT-I, NT-V, C-1 |
| CMP-02 `src/repositories/waitlistRepository.js` | New | SQL cho `waitlist_entries`: thêm, liệt kê theo thứ tự ưu tiên, đổi trạng thái | CMP-06, CMP-08 | US-11, US-13, BR-03, BR-08, BR-09, BR-26, BR-28 |
| CMP-03 `src/repositories/offerRepository.js` | New | SQL cho `slot_offers`: tạo, khóa, đổi trạng thái có điều kiện, hết hạn hàng loạt, liệt kê | CMP-07, CMP-08 | US-04 → US-06, US-10, BR-04, BR-11, BR-16, BR-18 |
| CMP-04 `src/repositories/vacancyRepository.js` | New | SQL cho `slot_vacancies` (outbox): ghi, lấy slot trống cần xử lý bằng `for update skip locked`, đóng | CMP-08, CMP-10, CMP-11 | US-09, BR-13 |
| CMP-05 `src/repositories/notificationRepository.js` | New | Ghi và liệt kê thông báo theo người nhận | CMP-07, CMP-08 | US-04, US-07, US-14, BR-20 |
| CMP-06 `src/services/waitlistService.js` | New | Nghiệp vụ danh sách chờ của nhân viên: kiểm tra đầu vào, thêm lượt chờ, xem danh sách, xem tiến trình đề xuất | CMP-02, CMP-03, CMP-04 | US-11, US-13, BR-08, BR-10, BR-24, BR-26, C-1 |
| CMP-07 `src/services/offerService.js` | New | Nghiệp vụ của bệnh nhân với đề xuất: xem, chấp nhận (giao dịch khóa dòng), từ chối; liệt kê thông báo | CMP-03, CMP-04, CMP-05, HT-CMP-17, HT-CMP-18 | US-04, US-05, US-06, BR-15, BR-17, BR-19, BR-23, BR-27, BR-28, BR-E03, BR-E09 |
| CMP-08 `src/workers/offerEngine.js` | New | Tác vụ nền: hết hạn đề xuất, chọn ứng viên, tạo đề xuất, đóng slot trống, ghi thông báo. Chỉ gọi repository | CMP-02 → CMP-05, HT-CMP-17, HT-CMP-18 | US-09, US-10, US-14, BR-01 → BR-05, BR-08 → BR-13, BR-16 → BR-18, BR-21, BR-22, BR-25 |
| CMP-09 `src/routes/waitlist.routes.js` | New | 7 endpoint mới (API-01 → API-07), gắn `demoAuth`, `requireRole`, không ghép `...req.body` (HT-GAP-07) | CMP-06, CMP-07, HT-CMP-07, HT-CMP-08 | US-04 → US-06, US-11, US-13 |
| CMP-10 `src/services/appointmentService.js` | Extend | `cancelAppointment`: trong giao dịch sẵn có, ghi một dòng outbox sau khi slot về `available` | CMP-04 | US-09, AC-09.1, AC-09.11, BR-13 |
| CMP-11 `src/services/slotService.js` | Extend | `updateSlot`: đưa kiểm tra + ghi vào một giao dịch có khóa dòng; khi `booked` → `available` ghi outbox | CMP-04, HT-CMP-17, HT-CMP-18 | US-09, AC-09.3, BR-13, NT-V, HT-GAP-10 |
| CMP-12 `server.js` | Extend | Gắn router mới; sau `listen` khởi động CMP-08 nếu `WAITLIST_ENGINE_ENABLED` khác `false`; xuất hàm chạy một lượt cho test | CMP-08, CMP-09 | US-10, AC-10.8 |
| CMP-13 `public/js/views/patient.js`, `index.html` (kèm `main.js`, `ui.js`, `state.js`, `styles.css`) | Extend | Khu "Đề xuất cho tôi" ở đầu trang bệnh nhân: hạn phản hồi theo giờ Việt Nam và đếm ngược, chọn hình thức khám, nút Nhận / Từ chối (khóa nút khi đang gửi, SR-16); hỏi lại 15 giây một lần | API-04 → API-07 | US-04, US-05, US-06, BR-20, BR-27 |
| CMP-14 `public/js/views/staff.js`, `index.html` | Extend | Biểu mẫu thêm lượt chờ; bảng danh sách chờ; bảng tiến trình đề xuất; thông báo | API-01 → API-03, API-07 | US-11, US-13, BR-20 |
| CMP-15 `tests/waitlist.test.js` | New | Test tích hợp suy từ AC, gồm test đồng thời | Toàn bộ | NT-VIII |
| CMP-16 `src/middleware/featureErrorHandler.js` | New (bổ sung khi hiện thực T5) | Xử lý lỗi riêng cho đường dẫn của chức năng mới: lỗi nghiệp vụ trả đúng thông báo; body JSON hỏng trả 400 "Dữ liệu gửi lên không hợp lệ"; vi phạm chỉ mục duy nhất trả 409; lỗi khác trả 500 "Lỗi hệ thống, vui lòng thử lại", không lộ SQL. Chỉ gắn cho `/api/offers`, `/api/my-offers` nên 16 endpoint cũ giữ cách báo lỗi | CMP-09, CMP-12 | AC-05.10, SR-06, NT-I |
| CMP-17 `tests/waitlist.unit.test.js` | New (bổ sung khi hiện thực T5) | Unit test cô lập `offerService` bằng mock repository và kết nối giả: thứ tự kiểm tra, commit, rollback, trả kết nối | CMP-07 | NT-VIII |
| CMP-18 `scripts/demo-offer.js`, lệnh `npm run demo:offer` | New (bổ sung khi hiện thực T5) | Tạo một đề xuất `pending` hợp lệ cho bệnh nhân để demo và kiểm thử thủ công khi CMP-08 chưa có (T3, T4 thuộc task khác); không chạy khi khởi động ứng dụng, không đổi `seed.js` | CMP-02 → CMP-04 | US-04, US-05 (demo) |
| HT-CMP-02 `pool.js`, HT-CMP-05 `errors.js`, HT-CMP-06 `validate.js` | Reuse | Giao dịch `getClient`, `httpError`, chuẩn hóa đầu vào | | NT-V |
| HT-CMP-07, HT-CMP-08 xác thực, phân quyền | Reuse | Gắn `req.user`, chặn sai vai trò | | BR-E09, BR-E12 |
| HT-CMP-17, HT-CMP-18 repository slot, lịch hẹn | Reuse (HT-CMP-18 mở rộng nhỏ) | `findForUpdate`, `updateStatus`, `create`, `findDetailedById`. `findDetailedById` nhận thêm tham số `client` tùy chọn để đọc trong giao dịch; lời gọi cũ không đổi | | BR-E03, BR-E08 |
| HT-CMP-04 `seed.js` | Reuse, không đổi | Không seed bảng mới | | HT-GAP-01 |
| HT-CMP-22 `api.js`, HT-CMP-23 `ui.js` | Reuse | Gọi API, `escapeHtml`, toast, vẽ danh sách | | |

**Cấu hình mới** (đọc ở CMP-12, CMP-08): `OFFER_TTL_MINUTES=15` (BR-11), `OFFER_MIN_LEAD_MINUTES=30` (BR-21), `ENGINE_INTERVAL_SECONDS=10` (C-2), `APP_TIMEZONE=Asia/Ho_Chi_Minh` (BR-25), `WAITLIST_ENGINE_ENABLED=true`.

---

## 2. Interaction View

**Critical business flow:** khi một slot trở nên khả dụng, hệ thống chọn bệnh nhân phù hợp, gửi đề xuất và xử lý phản hồi.

### 2.1 Main flow

| Step | Actor / Comp. | Action | API / Event | Input → Output | State tạo / đổi |
| ---: | --- | --- | --- | --- | --- |
| 1 | Patient hoặc Staff | Hủy lịch hẹn của slot S | HT-API-16 (không đổi) | `appointmentId` → lịch `cancelled` | |
| 2 | CMP-10 | Trong giao dịch hủy: lịch → `cancelled`, S → `available`, ghi outbox; commit | EVT-01 SlotVacated | `slotId`, lý do `cancelled`, lịch nguồn → vacancy | Appointment `cancelled`; Slot `available`; Vacancy `open` |
| 3 | CMP-08 (mỗi 10 giây) | Lấy vacancy `open` cũ nhất bằng `for update skip locked` | | → vacancy V | |
| 4 | CMP-08 | Khóa S; kiểm S vẫn `available` và còn ≥ 30 phút tới giờ khám (giờ Asia/Ho_Chi_Minh) | | S → hợp lệ | |
| 5 | CMP-08 | Chọn ứng viên: lượt `waiting`, đúng chuyên khoa, đúng bác sĩ nếu có; loại người đang có đề xuất `pending`, người đã có đề xuất cho S, người vừa hủy S, người trùng giờ; sắp theo ưu tiên → thời gian đăng ký → id | | → P1 | |
| 6 | CMP-08 | Tạo đề xuất cho P1, chụp lại ngày giờ của S, hạn = bây giờ + 15 phút; ghi thông báo cho P1; commit | EVT-02 OfferCreated | → offer O | Offer `pending` |
| 7 | Patient P1 (CMP-13) | Hỏi định kỳ, thấy đề xuất | API-04, API-07 | → O (không có mức ưu tiên) | |
| 8 | Patient P1 | Chấp nhận, chọn hình thức khám | API-05 | `offerId`, `type` | |
| 9 | CMP-07 | Trước giao dịch: kiểm mã đề xuất (400), đề xuất tồn tại (404), P1 là chủ (403), hình thức khám hợp lệ (400). Chủ sở hữu không bao giờ đổi nên kiểm khi chưa khóa vẫn đúng, và người lạ không giữ được khóa nào. Trong giao dịch: khóa V → khóa O → kiểm `pending`, chưa quá hạn → khóa S → kiểm `available`, ngày, giờ bắt đầu, giờ kết thúc khớp ảnh chụp → kiểm trùng giờ của P1 | | | |
| 10 | CMP-07 | S → `booked`; tạo lịch `booked` (tái dùng `appointmentRepository.create`); O → `accepted`; lượt chờ → `fulfilled`; V → `filled`; ghi thông báo cho nhân viên; commit | EVT-03 OfferAccepted, EVT-07 VacancyClosed | → lịch hẹn mới (201) | Slot `booked`; Appointment `booked`; Offer `accepted`; Entry `fulfilled`; Vacancy `filled` |
| 11 | Staff | Xác nhận lịch như hiện nay | HT-API-15 (không đổi) | | Appointment `confirmed` |

### 2.2 Alternative và Exception flow

| ID | Tình huống | Rẽ từ bước | Xử lý | API / Event | State | AC |
| --- | --- | ---: | --- | --- | --- | --- |
| AF-1 | Nhân viên mở lại slot bị chặn | 1 | CMP-11 ghi outbox trong giao dịch `updateSlot`, chỉ khi `booked` → `available` | HT-API-11, EVT-01 | Vacancy `open`, lý do `reopened` | AC-09.3 |
| AF-2 | P1 từ chối | 8 | CMP-07: khóa O, kiểm chủ sở hữu và `pending` → `declined`. Lượt quét kế tiếp quay lại bước 3 với P1 bị loại | API-06, EVT-04 | Offer `declined`; Vacancy vẫn `open` | AC-10.1, AC-09.6 |
| AF-3 | P1 không phản hồi | 7 | Mỗi lượt quét, CMP-08 chạy câu lệnh có điều kiện `pending` và quá hạn → `expired`, ghi thông báo; quay lại bước 3 | EVT-05 OfferExpired | Offer `expired`; Vacancy vẫn `open` | AC-10.2, AC-09.7 |
| EF-1 | Không còn ứng viên | 5 | Đóng V `exhausted`, ghi thông báo cho nhân viên | EVT-07 | Vacancy `exhausted`; Slot vẫn `available` | AC-09.5, AC-10.4 |
| EF-2 | Còn dưới 30 phút tới giờ khám | 4 | Đóng V `too_late` | EVT-07 | Vacancy `too_late` | AC-09.9, AC-10.9 |
| EF-3 | S đã bị đặt trực tiếp hoặc chặn giờ | 4 | Nếu V còn đề xuất `pending` thì → `invalidated` + thông báo; đóng V `slot_taken` | EVT-06, EVT-07 | Offer `invalidated`; Vacancy `slot_taken` | AC-09.8, AC-10.6 |
| EF-4 | P1 chấp nhận khi đề xuất đã đóng hoặc quá hạn | 9 | 409; nếu quá hạn mà chưa quét thì đánh dấu `expired` luôn | API-05 | | AC-05.5, AC-05.6 |
| EF-5 | P1 chấp nhận nhưng S không còn trống | 9 | 409 "Khung giờ không còn trống"; không tạo lịch | API-05 | | AC-05.7 |
| EF-6 | P1 chấp nhận nhưng giờ của S đã bị sửa | 9 | 409 "Khung giờ đã thay đổi" | API-05 | | AC-05.11 |
| EF-7 | P1 đã có lịch trùng giờ | 9 | 409 "Bạn đã có lịch trùng giờ" | API-05 | | AC-05.8 |
| EF-8 | Người khác gửi chấp nhận | 9 | 403 "Không đủ quyền" | API-05 | | AC-05.4 |
| EF-9 | Chấp nhận đúng lúc hết hạn | 9 | Hai bên cùng tranh khóa dòng O; bên sau đọc lại trạng thái và không đổi gì | | Chỉ một trong `accepted` / `expired` | AC-10.7 |
| EF-10 | Bước chọn ứng viên lỗi | 3 | Lỗi bị bắt trong CMP-08, ghi log, rollback lượt đó; giao dịch hủy (bước 2) đã commit trước | | Vacancy vẫn `open`, thử lại lượt sau | AC-09.11 |
| EF-11 | Ứng dụng tắt rồi chạy lại | 3 | Lượt quét đầu tiên sau khởi động hết hạn đề xuất quá hạn rồi chuyển người | | | AC-10.8 |

---

## 3. Data & State View

### 3.1 Entity

| Entity | Reuse / Extend / New | Purpose | Requirement / Rule |
| --- | --- | --- | --- |
| HT-ENT-05 `slots` | Reuse, không đổi | Slot vẫn chỉ `available` / `booked`; không giữ chỗ | BR-15, BR-E07, BR-E08 |
| HT-ENT-06 `appointments` | Reuse, không đổi | Lịch tạo từ đề xuất là `booked`, có `type` | Q-10, BR-27, BR-E03 |
| HT-ENT-01, 03, 04 `patients`, `specializations`, `doctors` | Reuse | Khóa ngoại cho lượt chờ | BR-10 |
| ENT-01 `waitlist_entries` | New | Lượt chờ: `patient_id`, `specialization_id`, `doctor_id` (tùy chọn), `priority` (`urgent`/`high`/`normal`), `status` (`waiting`/`fulfilled`/`removed`), `created_by`, `created_at` | US-11, BR-08, BR-14, BR-26, BR-28, C-1 |
| ENT-02 `slot_vacancies` | New (outbox) | Sự kiện "slot trống": `slot_id`, `reason` (`cancelled`/`reopened`), `source_appointment_id`, `status` (`open`/`filled`/`exhausted`/`too_late`/`slot_taken`), `created_at`, `closed_at` | US-09, BR-13, BR-16, BR-18, BR-22 |
| ENT-03 `slot_offers` | New | Đề xuất: `vacancy_id`, `slot_id`, `waitlist_entry_id`, `patient_id`, `status`, ảnh chụp `slot_date`, `slot_start`, `slot_end`, `created_at`, `expires_at`, `responded_at`, `appointment_id` | US-04 → US-06, US-10, BR-04, BR-11, BR-12, BR-23, BR-24 |
| ENT-04 `notifications` | New | Thông báo trong ứng dụng: người nhận (`recipient_patient_id` hoặc `recipient_role = 'staff'`), `kind`, `offer_id`, `vacancy_id`, `message`, `created_at` | US-04, US-07, US-14, BR-20, BR-24, C-3 |

### 3.2 Ràng buộc consistency, concurrency, idempotency

| ID | Ràng buộc | Cơ chế | Rule / AC |
| --- | --- | --- | --- |
| DC-1 | Mỗi slot tối đa một đề xuất `pending` | Chỉ mục duy nhất từng phần `slot_offers(slot_id) where status='pending'` | AC-09.7 |
| DC-2 | Mỗi bệnh nhân tối đa một đề xuất `pending` | Chỉ mục duy nhất từng phần `slot_offers(patient_id) where status='pending'` | BR-18, AC-09.12 |
| DC-3 | Mỗi slot tối đa một vacancy `open` | Chỉ mục duy nhất từng phần; ghi outbox dùng `on conflict do nothing` nên hủy, mở lại lặp không tạo trùng | BR-13 |
| DC-4 | Mỗi bệnh nhân một lượt `waiting` mỗi chuyên khoa | Chỉ mục duy nhất từng phần `(patient_id, specialization_id) where status='waiting'` | C-1 |
| DC-5 | Một slot một lịch hoạt động | Tái dùng `one_active_appointment_per_slot` làm lớp cuối | BR-E03 |
| DC-6 | Đổi trạng thái đề xuất không đọc rồi ghi | `update … where id=$1 and status='pending' returning …` hoặc khóa dòng trước | NT-V, AC-10.7 |
| DC-7 | Thứ tự khóa cho code mới | `slot_vacancies` → `slot_offers` → `slots` → `appointments` | D-1 |
| DC-8 | So giờ khám theo một múi giờ | `(date + start_time) at time zone 'Asia/Ho_Chi_Minh'` so với `now()` | BR-21, BR-25 |
| DC-9 | Hết hạn idempotent | Câu lệnh hết hạn chỉ đổi dòng còn `pending`; chạy lại nhiều lần không đổi kết quả | AC-10.8 |
| DC-10 | Chỉ mục phục vụ chọn ứng viên | `waitlist_entries(status, specialization_id)`, `appointments(patient_id)`, `slot_offers(vacancy_id, patient_id)` | HT-GAP-15 |

### 3.3 State Transition

```mermaid
stateDiagram-v2
  state "slot_offers" as O {
    [*] --> pending : EVT-02 tạo đề xuất
    pending --> accepted : API-05 chấp nhận hợp lệ
    pending --> declined : API-06 từ chối
    pending --> expired : quá expires_at
    pending --> invalidated : slot bị đặt, chặn
    accepted --> [*]
    declined --> [*]
    expired --> [*]
    invalidated --> [*]
  }
```

| Entity | Từ → Đến | Ai gây ra | Điều kiện |
| --- | --- | --- | --- |
| `slot_vacancies` | (mới) → `open` | CMP-10, CMP-11 | Hủy lịch; hoặc slot `booked` → `available` |
| `slot_vacancies` | `open` → `filled` | CMP-07 | Chấp nhận thành công |
| `slot_vacancies` | `open` → `exhausted` / `too_late` / `slot_taken` | CMP-08 | Hết ứng viên / sát giờ / slot không còn trống |
| `slot_offers` | như sơ đồ | CMP-07, CMP-08 | Mọi chuyển trạng thái đều từ `pending`; trạng thái khác là cuối |
| `waitlist_entries` | `waiting` → `fulfilled` | CMP-07 | Chấp nhận thành công (BR-28) |
| `waitlist_entries` | `waiting` → `removed` | Chừa cho US-03 | |
| `slots` | `available` ↔ `booked` | Như hiện tại + CMP-07 | Không thêm trạng thái mới (BR-15) |

---

## 4. API & Event Catalogue

Quy ước phản hồi giữ nguyên hệ thống: `{ data }` / `{ error }` tiếng Việt, không lộ SQL.

| ID | Method, đường dẫn | Vai trò | Input | Output | Lỗi | US / AC |
| --- | --- | --- | --- | --- | --- | --- |
| API-01 | `POST /api/waitlist` | staff | `patientId`, `specializationId`, `doctorId?`, `priority` | 201 lượt chờ | 400 thiếu, sai mức ưu tiên, bác sĩ không thuộc chuyên khoa · 404 bệnh nhân, chuyên khoa, bác sĩ không có · 409 đã có lượt chờ | US-11 |
| API-02 | `GET /api/waitlist?specializationId=&status=` | staff | | Lượt chờ theo thứ tự BR-03, kèm mức ưu tiên | | US-13 |
| API-03 | `GET /api/offers?date=` | staff | | Slot trống, trạng thái vacancy và các đề xuất | | US-13 |
| API-04 | `GET /api/my-offers` | patient | | 200, tối đa 20 đề xuất của chính mình, đề xuất còn hiệu lực đứng đầu: `id`, `status`, `doctorName`, `specialization`, `room`, `date`, `startTime`, `endTime`, `expiresAt`, `createdAt`, `respondedAt`, `appointmentId`. Đề xuất `pending` đã quá hạn hiển thị `expired` dù lượt quét chưa chạy. **Không** có mức ưu tiên, thứ hạng, mã lượt chờ | 403 sai vai trò | US-04 (AC-04.1 → AC-04.4), BR-24 |
| API-05 | `POST /api/offers/:id/accept` | patient | `type` (`in_person` / `online`, mặc định `in_person`) | 201 lịch hẹn, cùng dạng phần tử của HT-API-13 `GET /api/my-appointments` | Theo thứ tự kiểm: 400 body không đọc được · 401 thiếu tài khoản demo · 403 sai vai trò · 400 mã đề xuất sai · 404 không có · 403 không phải chủ · 400 `type` sai · 409 đã hết hạn · 409 không còn hiệu lực · 409 slot không còn trống · 409 giờ đã đổi · 409 trùng giờ | US-05 (AC-05.1 → AC-05.11) |
| API-06 | `POST /api/offers/:id/decline` | patient | | 200 đề xuất `declined` | 403 · 404 · 409 đã đóng | US-06 |
| API-07 | `GET /api/notifications` | patient, staff | | Thông báo của chính mình, hoặc của vai trò staff | | US-04, US-07, US-14 |

Khác với `type` ở HT-API-12, API-05 trả 400 khi `type` sai thay vì đổi âm thầm (tránh lặp HT-GAP-09). Câu thông báo lỗi chính xác của API-04, API-05 ở `doc/specs/waitlist-feature.md` mục 5.

| ID | Event (bản ghi DB, không có broker) | Phát bởi | Ghi vào | Ai dùng |
| --- | --- | --- | --- | --- |
| EVT-01 | SlotVacated | CMP-10, CMP-11 | ENT-02 | CMP-08 |
| EVT-02 | OfferCreated | CMP-08 | ENT-03 + ENT-04 (bệnh nhân) | CMP-13 |
| EVT-03 | OfferAccepted | CMP-07 | ENT-03 + ENT-04 (staff) | CMP-14 |
| EVT-04 | OfferDeclined | CMP-07 | ENT-03 | CMP-08 |
| EVT-05 | OfferExpired | CMP-08 | ENT-03 + ENT-04 (bệnh nhân) | CMP-08, CMP-13 |
| EVT-06 | OfferInvalidated | CMP-08 | ENT-03 + ENT-04 (bệnh nhân) | CMP-13 |
| EVT-07 | VacancyClosed (`filled` / `exhausted` / `too_late` / `slot_taken`) | CMP-07, CMP-08 | ENT-02 (+ ENT-04 staff khi `exhausted`) | CMP-14 |

## 5. Design Context cho Activity tiếp theo

| Mục đề yêu cầu | Ở đâu |
| --- | --- |
| Architecture Decision | `03-architecture-decision.md` mục 6 |
| Component Design | Mục 1 |
| Interaction Flow | Mục 2 |
| API & Event Catalogue | Mục 4 |
| Data Model | Mục 3.1, 3.2 |
| State Transition | Mục 3.3 |
| Security & Reliability Review | `05-1-security-reliability-review.md` |
| Requirement Traceability Review | `05-2-requirement-traceability.md` |
| Yêu cầu phi chức năng | Mục 7 |
| Đặc tả cho Coding Agent | `doc/specs/waitlist-feature.md` (gom từ các mục trên) |

## 6. Điểm mở rộng cho story Should

| Story | Cách mở rộng, không đổi kiến trúc |
| --- | --- |
| US-01 Bệnh nhân tự đăng ký | Thêm endpoint patient dùng lại CMP-06; `created_by` là bệnh nhân |
| US-03 Rời danh sách | Endpoint đổi lượt chờ sang `removed` |
| US-07 Báo đề xuất hết hiệu lực | Đã ghi ENT-04 ở EVT-05, EVT-06; chỉ cần hiện ở CMP-13 |
| US-12 Cập nhật mức ưu tiên | Endpoint mới + bảng lưu vết thay đổi mức (BR-24) |
| US-14 Báo hết ứng viên | Đã ghi ENT-04 ở EVT-07; chỉ cần hiện ở CMP-14 |

## 7. Yêu cầu phi chức năng (NFR)

Gom các ngưỡng đang nằm rải rác ở BR, C-x, DC-x, SR-x thành một bảng đo được (xử lý R-15 của Requirement Review). Không thêm quy tắc nghiệp vụ mới; cột Nguồn chỉ ra quyết định đã chốt.

| ID | Nhóm | Yêu cầu | Ngưỡng | Cơ chế | Cách kiểm | Nguồn |
| --- | --- | --- | --- | --- | --- | --- |
| NFR-01 | Độ trễ | Slot trống được xử lý (tạo đề xuất hoặc đóng vacancy) | ≤ 1 chu kỳ quét, mặc định 10 giây; tối đa 60 giây | CMP-08 chạy mỗi `ENGINE_INTERVAL_SECONDS` | Test gọi một lượt quét và kiểm kết quả (T4) | C-2, BR-12 |
| NFR-02 | Độ trễ | Chuyển người kế tiếp sau khi hết hạn hoặc từ chối | ≤ 60 giây | Như NFR-01 | Test hết hạn rồi chạy một lượt quét (T6) | BR-12 |
| NFR-03 | Thời hạn | Thời hạn phản hồi X | 15 phút, cấu hình `OFFER_TTL_MINUTES`; hết hạn được chặn ở thời điểm chấp nhận, không đợi lượt quét | API-05 kiểm `expires_at` sau khi khóa | AC-05.6 (test tích hợp và unit) | BR-11, SR-03 |
| NFR-04 | Đồng thời | Một slot có tối đa một lịch hoạt động; bên thua nhận 409 tiếng Việt, không 500 | 0 slot có hai lịch hoạt động | DC-1, DC-5, DC-6, DC-7 | AC-05.9: hai yêu cầu song song, đúng một 201 | BR-E03, SR-01 |
| NFR-05 | Đồng thời | Không deadlock giữa luồng mới và luồng cũ | Thứ tự khóa cố định | DC-7 `slot_vacancies` → `slot_offers` → `slots` → `appointments` | Rà code; test đồng thời | D-1, SR-10 |
| NFR-06 | Nhất quán | Chấp nhận đề xuất là nguyên tử | Lỗi ở bất kỳ bước nào thì không bảng nào đổi | Một giao dịch, rollback khi lỗi, luôn trả kết nối | Unit test rollback, release | NT-V |
| NFR-07 | Bảo mật | Bệnh nhân chỉ thao tác, chỉ xem đề xuất của mình | 403 khi sai chủ, sai vai trò | Kiểm chủ sở hữu ở service; `requireRole` | AC-04.3, AC-05.4 | BR-E09, SR-04 |
| NFR-08 | Riêng tư | Không lộ mức ưu tiên, thứ hạng cho bệnh nhân | 0 trường nhạy cảm trong API-04, API-05, thông báo bệnh nhân | Chọn cột tường minh trong repository | AC-04.2 kiểm danh sách khóa trả về | BR-24, SR-05 |
| NFR-09 | Xử lý lỗi | Không lộ chi tiết kỹ thuật | 100% lỗi của API mới là thông báo tiếng Việt; không có câu SQL, tên bảng, lỗi phân tích JSON | Kiểm đầu vào trước SQL; CMP-16 | AC-05.10; test body hỏng; unit test lỗi DB | HT-GAP-06, SR-06 |
| NFR-10 | Tương thích | Không phá hệ thống cũ | 16 endpoint, 14 test cũ giữ nguyên; không thêm dependency ngoài `express`, `pg` | Chỉ thêm endpoint, bảng, chỉ mục; migrate idempotent | Bộ test cũ chạy lại; so `package.json` | NT-I, NT-II |
| NFR-11 | Thời gian | Mọi phép so giờ khám theo một múi giờ | `Asia/Ho_Chi_Minh` | DC-8; giao diện hiển thị theo giờ Việt Nam | AC-09.9, slot cách 29 và 31 phút (test của T4) | BR-25, SR-12 |
| NFR-12 | Khả dụng | Khởi động lại không mất trạng thái, xử lý bù đề xuất quá hạn | Lượt quét đầu sau khởi động | Trạng thái chỉ nằm trong DB; DC-9 | AC-10.8 (test của T8) | SR-08 |
| NFR-13 | Vận hành | Tắt nhanh tính năng mà không ảnh hưởng đặt, hủy lịch | Một biến môi trường | `WAITLIST_ENGINE_ENABLED=false` | Chạy ứng dụng với cờ tắt, test cũ vẫn qua (T8) | `03-architecture-decision.md` mục 6 |
| NFR-14 | Trải nghiệm | Bệnh nhân thấy đề xuất mới mà không tải lại trang | Hỏi lại 15 giây một lần; đếm ngược mỗi giây | CMP-13 | Kiểm thủ công trên giao diện | BR-20, SR-02 |
| NFR-15 | Quy mô | Tải thấp, một bệnh viện, một tiến trình | Không đặt chỉ tiêu tải; truy vấn chọn ứng viên có chỉ mục | DC-10 | Rà kế hoạch truy vấn khi có số liệu | R-15, `03-architecture-decision.md` mục 1 |

Độ sẵn sàng (uptime) chưa có chỉ tiêu: case study không cho số liệu, và tiến trình chưa có chính sách tự khởi động lại (SR-08). Giữ là Open Question.

## 8. Human checkpoint

- [x] Ranh giới và trách nhiệm hợp lý: route chỉ HTTP, service chỉ nghiệp vụ, CMP-08 chỉ gọi repository
- [x] Ưu tiên Reuse → Extend → New: 5 nhóm Reuse, 6 Extend, 9 New; không thay endpoint cũ
- [x] Mỗi component, API, entity mới đều có requirement ở cột cuối
- [x] Luồng chính đúng US-09, US-05, US-10; exception phủ AC liên quan
- [x] Data ownership: CMP-08 sở hữu vacancy và hết hạn; CMP-07 sở hữu phản hồi của bệnh nhân; CMP-06 sở hữu lượt chờ
- [x] Không có design element không truy vết được (kiểm ở `05-2-requirement-traceability.md`)
- [x] Điểm AI tự giả định đã chốt: C-1 → C-3, chu kỳ 10 giây, hỏi định kỳ 15 giây ở giao diện
