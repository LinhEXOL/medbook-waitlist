# Task Plan: Dynamic Appointment Rescheduling & Waiting List Management

**Bước 0: Task Planning và Decomposition**

**Đầu vào (Specification Package):**
- Requirement Package: `bai-nop/day2/activity1-requirement/` (US, AC, BR)
- Architecture Blueprint: `bai-nop/day2/04-architecture-blueprint.md`, cùng `03-architecture-decision.md` và `05-1-security-reliability-review.md`
- Hệ thống hiện tại: `context/boi-canh-chung/`

**Nguyên tắc:** không làm cả tính năng trong một lần. Mỗi lần chỉ làm một coding task, kèm đủ ngữ cảnh.

## 1. Danh sách coding task

Mỗi task bám vào một thành phần (CMP) trong Blueprint, nên có thể giao cho từng người làm độc lập.

| ID | Coding task | Mục tiêu | User Story / AC | Thành phần bị ảnh hưởng | Phụ thuộc | Ưu tiên | Độ phức tạp |
| --- | --- | --- | --- | --- | --- | --- | --- |
| T1 | Nền tảng dữ liệu | Tạo 4 bảng mới và các chỉ mục ràng buộc DC-1 → DC-4, DC-10 | US-09, US-05, US-10, US-11 (BR-08, BR-18, BR-26) | Database: CMP-01 `migrate.js` | Không | Must | Low |
| T2 | Ghi slot trống (outbox) | Khi hủy lịch, hoặc khi mở lại slot từ `booked` → `available`, ghi một dòng `slot_vacancies` ngay trong giao dịch sẵn có | US-09: AC-09.1, AC-09.3, AC-09.11 (BR-13) | Service: CMP-10 `appointmentService`, CMP-11 `slotService`; Repository: CMP-04 | T1 | Must | Medium |
| T3 | Staff thêm lượt chờ | API-01 thêm bệnh nhân vào danh sách chờ; API-02 xem danh sách chờ | US-11, US-13 (BR-08, BR-14, BR-26, C-1) | API: CMP-09; Service: CMP-06; Repository: CMP-02 | T1 | Must | Medium |
| T4 | Offer Engine: chọn ứng viên và tạo đề xuất | Lượt quét lấy vacancy `open`, kiểm tra sát giờ, chọn ứng viên theo BR-03, tạo đề xuất, đóng `exhausted`, `too_late` hoặc `slot_taken` | US-09: AC-09.1 → AC-09.13 | Worker: CMP-08 `offerEngine`; Repository: CMP-02 → CMP-05 | T1, T2 | Must | **High** |
| T5 | **Bệnh nhân chấp nhận đề xuất** | API-05: trong một giao dịch có khóa dòng, kiểm tra đề xuất, tạo lịch hẹn, đóng đề xuất, kết thúc lượt chờ, đóng vacancy, báo staff | **US-05: AC-05.1 → AC-05.11** (BR-04, BR-06, BR-17, BR-19, BR-23, BR-27, BR-28, BR-E02, BR-E03, BR-E09) | API: CMP-09; Service: CMP-07 `offerService`; Repository: CMP-03 → CMP-05, HT-CMP-17, HT-CMP-18 | T1 | Must | Medium |
| T6 | Từ chối và hết hạn, chuyển người kế tiếp | API-06 từ chối; lượt quét đổi đề xuất quá hạn sang `expired` (idempotent) rồi xét người kế tiếp | US-06, US-10: AC-10.1 → AC-10.10 | API: CMP-09; Service: CMP-07; Worker: CMP-08 | T1, T4 | Must | Medium |
| T7 | Xem đề xuất và thông báo | API-03 (staff theo dõi), API-04 (đề xuất của tôi), API-07 (thông báo) | US-04, US-13 (BR-20, BR-24) | API: CMP-09; Service: CMP-06, CMP-07 | T1 | Must | Low |
| T8 | Khởi động engine | Gắn router vào `server.js`, chạy CMP-08 theo `ENGINE_INTERVAL_SECONDS`, có cờ `WAITLIST_ENGINE_ENABLED` | US-10: AC-10.8 | CMP-12 `server.js` | T4, T6 | Must | Low |
| T9 | UI bệnh nhân | Khu "Đề xuất cho tôi": đếm ngược, chọn hình thức khám, nút Nhận / Từ chối | US-04, US-05, US-06 | UI: CMP-13 `patient.js` | T5, T6, T7 | Must | Medium |
| T10 | UI nhân viên | Form thêm lượt chờ, bảng danh sách chờ, tiến trình đề xuất, thông báo | US-11, US-13 | UI: CMP-14 `staff.js` | T3, T7 | Must | Medium |

**Ngoài phạm vi feature:** US-01, US-03, US-07, US-12, US-14 (Should, chỉ chừa điểm mở rộng theo Blueprint §6), US-08 và US-16 (Won't). Không có task nào cho các story này.

## 2. Dependency giữa các task

```mermaid
flowchart LR
  T1[T1 Dữ liệu] --> T2[T2 Outbox]
  T1 --> T3[T3 Lượt chờ]
  T1 --> T5[T5 Chấp nhận]
  T1 --> T7[T7 Xem / thông báo]
  T2 --> T4[T4 Offer Engine]
  T4 --> T6[T6 Từ chối / hết hạn]
  T4 --> T8[T8 Khởi động engine]
  T6 --> T8
  T5 --> T9[T9 UI bệnh nhân]
  T6 --> T9
  T7 --> T9
  T3 --> T10[T10 UI nhân viên]
  T7 --> T10
```

Thứ tự triển khai đề xuất: T1 → (T2, T3, T5, T7 có thể song song) → T4 → T6 → T8 → (T9, T10).

T5 chỉ phụ thuộc T1. Nó kiểm thử được độc lập bằng cách tạo sẵn dữ liệu đề xuất trong test, không cần T4 chạy trước.

## 3. Coding Task được lựa chọn

**T5: Bệnh nhân chấp nhận đề xuất (US-05, API-05), kèm phụ thuộc bắt buộc T1 (migration).**

| Lý do | Căn cứ |
| --- | --- |
| Đây là điểm rủi ro cao nhất của feature: mọi ràng buộc "một slot một bệnh nhân", "không trùng giờ", "chỉ chủ đề xuất được nhận" và cuộc đua chấp nhận với hết hạn đều hội tụ ở đây | SR-01, SR-03, SR-04 (`05-1`); AC-05.9, AC-10.7 |
| Có bộ AC đầy đủ nhất (11 AC: happy, alternative, exception, timeout, conflict, invalid) nên kiểm chứng được trọn vẹn bằng test | `AcceptanceCriteria.md` US-05 |
| Phụ thuộc ít: chỉ cần T1. Không cần engine chạy, vì test tạo sẵn đề xuất làm precondition | Mục 2 |
| Vừa thời lượng workshop: 1 endpoint, 1 service, 4 repository nhỏ, 1 migration | Ước lượng Medium |
| Tái dùng mẫu giao dịch khóa dòng đã có (`bookAppointment`, ADR-004), nên ít rủi ro kiến trúc | `doc/adr/004-transaction-lock-booking.md` |

Các phương án đã cân nhắc và bị loại:
- **T4 (Offer Engine):** giá trị cao nhưng độ phức tạp High. Nó phụ thuộc T2 và có 13 AC, vượt thời lượng 35 phút.
- **T3 (thêm lượt chờ):** đơn giản, nhưng gần như CRUD nên ít giá trị minh họa.

**Phạm vi chính xác của task được chọn:**
- **T1:** migration tạo đủ 4 bảng ENT-01 → ENT-04 cùng chỉ mục. Migration là một khối duy nhất, tách nhỏ không có lợi.
- **T5:**
  - `POST /api/offers/:id/accept` (API-05) và `offerService.acceptOffer` (CMP-07, chỉ phần chấp nhận).
  - Các hàm repository cần cho chấp nhận.
  - Ghi thông báo cho staff khi chấp nhận thành công (EVT-03, BR-20).
  - Bộ xử lý lỗi riêng cho API mới, để mọi lỗi (kể cả body không phải JSON) trả thông báo tiếng Việt, không lộ chi tiết kỹ thuật (AC-05.10).
- **Phần tối thiểu của T7 và T9**, để bệnh nhân thật dùng được API-05 và nhóm kiểm thử được trên giao diện:
  - T7: chỉ `GET /api/my-offers` (API-04) cho bệnh nhân. Không làm API-03 (staff) và API-07 (thông báo).
  - T9: chỉ khu "Đề xuất cho tôi" có đếm ngược, chọn hình thức khám và nút Nhận. Không làm nút Từ chối (thuộc T6).
- **Dữ liệu demo:** lệnh `npm run demo:offer` tạo sẵn một đề xuất đúng ràng buộc, thay cho việc chèn SQL tay khi chưa có T4.
- **Không làm trong lượt này:** T2, T3, T4, T6, T8, T10; phần còn lại của T7 (API-03, API-07) và T9 (nút Từ chối).

**Lý do mở rộng sang phần tối thiểu của T7, T9:** chỉ có API-05 thì bệnh nhân không biết mình có đề xuất để nhận, và chức năng chỉ thử được bằng `curl`. Hai phần thêm vào không đổi thiết kế, không thêm bảng, không đụng luồng cũ, và đều nằm trong Blueprint (API-04, CMP-13).

Kế hoạch chi tiết tới từng file, endpoint và migration: `tasks.md`.

## 4. Rủi ro và giả định chính

| ID | Rủi ro / giả định | Xử lý |
| --- | --- | --- |
| R-1 | Đồng thời: hai yêu cầu cùng chấp nhận, hoặc chấp nhận trùng lúc với đặt trực tiếp hay với hết hạn | Khóa theo DC-7 (vacancy → offer → slot); chỉ mục `one_active_appointment_per_slot` làm lớp cuối; có test đồng thời |
| R-2 | Trùng giờ (HT-GAP-03): luồng đặt cũ không chặn trùng giờ | Kiểm tra trùng giờ ngay trong giao dịch chấp nhận (BR-17); không sửa luồng đặt cũ (BR-E02, theo checkpoint của Activity 1) |
| R-3 | Múi giờ (HT-GAP-23) | Task chấp nhận chỉ so `expires_at` (timestamptz) với `now()`, nên không phụ thuộc múi giờ. Quy tắc 30 phút sát giờ (BR-21, DC-8) thuộc T4 |
| R-4 | `node --test` chạy hai file test song song trên cùng DB, cùng reset dữ liệu, nên test chập chờn | Cho các file test chạy tuần tự (`--test-concurrency=1`) |
| R-5 | Seed `truncate … cascade` cũng xóa sạch các bảng mới | Đúng mong muốn trong môi trường test; không sửa seed (SR-11) |
| A-1 | Chưa có T4 nên trong lượt này đề xuất không tự sinh khi chạy ứng dụng | Test tạo đề xuất bằng SQL làm precondition; demo dùng `npm run demo:offer`. Ghi rõ hạn chế này cho QA |
| R-6 | Bộ xử lý lỗi mới vô tình đổi cách báo lỗi của 16 endpoint cũ | Chỉ gắn cho `/api/offers` và `/api/my-offers`; có test hồi quy kiểm endpoint cũ vẫn báo lỗi như trước |

## 5. Chiến lược kiểm thử

- **Test tích hợp** qua HTTP với `node:test` và PostgreSQL thật, theo cùng phong cách `tests/api.test.js`. Mỗi AC-05.x có ít nhất một test, kèm chú thích mã AC. Có ba test đồng thời: hai lần chấp nhận cùng lúc, chấp nhận cùng lúc với đặt trực tiếp, chấp nhận đúng lúc hết hạn.
- **Test đơn vị có mock** cho những nhánh không chạm tới được qua HTTP: lỗi `23505`, thứ tự `commit` / `rollback`, lỗi ở bước đọc lịch, thứ tự kiểm tra đầu vào, bộ xử lý lỗi.
- **Hồi quy:** bộ 14 test cũ phải xanh, không sửa.
- **Độ phủ:** đo bằng công cụ có sẵn của Node (`npm run test:coverage`), không thêm thư viện.

## 6. Team decision

| Mục | Quyết định |
| --- | --- |
| Coding task triển khai | T5, kèm T1 và phần tối thiểu của T7 (API-04), T9 (nút Nhận) |
| Thứ tự trong task | Migration → repository → service → route → test → giao diện → tài liệu dự án |
| Ưu tiên | Must; làm trong buổi Day 3 |
| Người phê duyệt | Developer / Tech Lead của nhóm |
