# Task Plan (Coding Plan): Waiting List cho MedBook

Bước 1 của Activity 1 (Session 3). Tương ứng Bước 0 "Task Planning và Decomposition" trong WB-3.

## 0. Đầu vào và ghi chú phương pháp

| Đầu vào | Vị trí |
|---|---|
| Specification Package (Requirement) | `bai-nop/day2/activity1-requirement/` (BusinessRules.md: BR-13..BR-44, Q1..Q51; UserStories.md; AcceptanceCriteria.md; PrioritizedBacklog.md) |
| Architecture Blueprint | `bai-nop/day2/activity2-architecture/ArchitectureBlueprint.md`, `ArchitectureDecision.md` (phương án C' rút gọn, D-1..D-12, ADR-008..011), `DesignReview.md` |
| Mã nguồn hiện có | `src/`, `public/`, `tests/api.test.js`, `context/boi-canh-chung/` |

Ghi chú: nhóm không dùng Spec-Kit (không có `specs/001-waiting-list/`). Các bước `/speckit-tasks`, `/speckit-analyze` được thay bằng prompt thường đọc trực tiếp Specification Package ở trên. Danh sách task dưới đây lấy từ mục 1 (Structural View), 4 (API & Event Catalogue), 5 (Data Model), 6 (danh sách file) của Blueprint; không thêm task ngoài Blueprint.

## 1. Phân rã công việc (toàn bộ feature)

Thứ tự theo tầng: dữ liệu → logic chọn ứng viên / tạo đề xuất → điểm kích hoạt → phản hồi của bệnh nhân → hết hạn → API → UI.

| ID | Task | US / AC / BR | File chính | Phụ thuộc | [P] | Ước lượng | Đợt |
|---|---|---|---|---|---|---|---|
| T01 | Migration 4 bảng mới + 10 chỉ mục (chỉ `create if not exists`) | BR-15, BR-36, BR-40, BR-44 | `src/db/migrate.js` | | | M | 1 |
| T02 | Cấu hình tham số (env) | BR-21, BR-23, BR-25, Q37, D-5, D-6 | `src/config/waitlist.js` (mới) | | [P] | S | 1 |
| T03 | Repository lần trống (outbox) | BR-39, BR-44, D-4, D-8 | `src/repositories/vacancyRepository.js` (mới) | T01 | [P] | S | 1 |
| T04 | Repository mục chờ (tạo, liệt kê, chọn ứng viên) | BR-15, BR-18, BR-19 | `src/repositories/waitlistRepository.js` (mới) | T01 | [P] | M | 1 |
| T05 | Repository đề xuất | BR-20, BR-23, BR-40 | `src/repositories/offerRepository.js` (mới) | T01 | [P] | M | 1 |
| T06 | Offer Engine: xét lần trống, chọn ứng viên, giữ chỗ, tạo đề xuất | US-05, US-17; AC-05.1..05.7; BR-17..BR-22, BR-26 | `src/services/offerService.js` (mới) | T02..T05 | | L | 1 |
| T07 | Ghi lần trống khi hủy lịch (giao dịch gốc) | US-05; AC-05.1; BR-17, BR-35 (D-3) | `src/services/appointmentService.js` | T03 | | S | 1 |
| T08 | Bệnh nhân chấp nhận đề xuất (khóa, kiểm trùng giờ, tạo lịch) | US-11; AC-11.1..11.9, AC-11.12; BR-24, BR-37 | `offerService.js`, `slotRepository.js`, `appointmentRepository.js` | T06 | | L | 2 |
| T09 | Bệnh nhân từ chối đề xuất | US-12, US-06; AC-11.4, AC-06.1, AC-06.2; BR-25 | `offerService.js` | T06 | | S | 2 |
| T10 | Hết hạn đề xuất (T1) + đếm không phản hồi | US-06; AC-06.4, AC-06.5, AC-11.5; BR-23, BR-25 | `offerService.js` | T06 | | M | 2 |
| T11 | `updateSlot` / `createSlot` trong giao dịch: thu hồi đề xuất khi sửa slot đang giữ, ghi lần trống khi mở lại / tạo slot | US-18; AC-11.11; BR-17, BR-34, D-10 | `src/services/slotService.js`, `slotRepository.js` | T03, T05 | | M | 2 |
| T12 | Vòng xử lý `tick()` (T1, T3), `start()` / `stop()`, gọi trong `server.js start()` | BR-23, BR-39, D-5, D-6, ADR-009 | `src/worker.js` (mới), `server.js` | T06, T10 | | M | 3 |
| T13 | Middleware lỗi riêng cho router mới (tiếng Việt, không lộ SQL) | BR-41, D-7, ADR-011 | `src/middleware/featureErrorHandler.js` (mới) | | [P] | S | 3 |
| T14 | Service mục chờ: tạo (N-01), liệt kê (N-02) | US-01, US-02; BR-14, BR-15, BR-16, BR-36 | `src/services/waitlistService.js` (mới) | T04 | | M | 3 |
| T15 | Route mới N-01, N-02, N-06, N-09, N-10, N-11 | US-01, 02, 07, 10, 11, 12 | `src/routes/waitlist.routes.js`, `offers.routes.js` (mới), `server.js` | T08, T09, T13, T14 | | M | 3 |
| T16 | Seed: `resetData` thêm bảng mới; không ghi đè slot đang có lần trống mở | BR-39, D-11 | `src/db/seed.js` | T01 | [P] | S | 3 |
| T17 | UI tối thiểu: staff thêm / xem mục chờ, xem đề xuất, ẩn "Mở lại" cho slot đang giữ; bệnh nhân thấy thẻ đề xuất có đếm ngược, Chấp nhận / Từ chối | US-01, 02, 07, 10, 11, 12, 18 | `public/index.html`, `js/main.js`, `js/state.js`, `js/ui.js`, `js/views/staff.js`, `js/views/patient.js`, `js/views/waitlist.js` (mới) | T15 | | L | 3 |
| T18 | Test theo AC (gọi `worker.tick()` trực tiếp) + test đồng thời | Nguyên tắc VIII; AC-05.x, AC-06.x, AC-11.x | `tests/waitlist.test.js` (mới) | T06..T15 | | L | 4 |
| T19 | Thu hồi đề xuất bởi staff (N-07) | US-08; AC-11.6; BR-27, D-1 | `offerService.js`, `offers.routes.js` | T06 | | S | Ngoài phạm vi buổi |
| T20 | Sửa mức ưu tiên + lịch sử (N-03) | US-03; BR-16, BR-36 | `waitlistService.js` | T14 | | S | Ngoài phạm vi buổi |
| T21 | Hủy mục chờ: staff (N-04), bệnh nhân (N-13), mục chờ của tôi (N-12) | US-04, US-13, US-14; BR-27 | `waitlistService.js` | T14 | | S | Ngoài phạm vi buổi |
| T22 | "Hủy do bác sĩ / bệnh viện" (N-05) | US-09; AC-09.1..09.5; BR-13, BR-33 | `waitlistService.js` | T14 | | M | Ngoài phạm vi buổi |
| T23 | Kết quả lần trống cho staff (N-08), hết hạn mục chờ T2 | US-17; BR-26, BR-28 | `offerService.js`, `worker.js` | T12 | | S | Ngoài phạm vi buổi |
| T24 | ADR-008..011 thành file trong `doc/adr/`, cập nhật `doc/data-model.md`, `MEDBOOK.md` | Nguyên tắc VII | `doc/` | | [P] | S | Ngoài phạm vi buổi |

## 2. Dependency

```mermaid
flowchart LR
  T01 --> T03 & T04 & T05
  T02 & T03 & T04 & T05 --> T06
  T03 --> T07
  T06 --> T08 & T09 & T10
  T03 & T05 --> T11
  T06 & T10 --> T12
  T04 --> T14
  T08 & T09 & T13 & T14 --> T15
  T15 --> T17
  T06 & T15 --> T18
```

## 3. Module bị ảnh hưởng và thay đổi API / UI / DB

| Loại | Nội dung |
|---|---|
| Module mở rộng | `appointmentService.cancelAppointment` (ghi lần trống), `slotService.createSlot`, `slotService.updateSlot` (giao dịch + thu hồi), `slotRepository`, `appointmentRepository`, `seed.js`, `migrate.js`, `server.js` |
| Module mới | `config/waitlist.js`, 3 repository, 2 service, 2 route, `featureErrorHandler.js`, `worker.js` |
| API | Thêm N-01, N-02, N-06, N-09, N-10, N-11. 16 endpoint cũ giữ nguyên request / response / mã lỗi (nguyên tắc I). Hành vi nội bộ đổi ở HT-API-10, 11, 16 (ghi lần trống) |
| DB | Thêm `waitlist_entries`, `waitlist_priority_history`, `slot_vacancies`, `slot_offers`; không đổi cột / CHECK bảng cũ; thêm 3 chỉ mục hiệu năng trên bảng cũ |
| UI | Thêm view danh sách chờ (staff), thẻ đề xuất (patient), nhãn slot đang giữ |

## 4. Rủi ro và giả định

| Mã | Rủi ro / giả định | Xử lý trong kế hoạch |
|---|---|---|
| RK-1 | Đồng thời: hai yêu cầu chấp nhận, chấp nhận chen với đặt thường, hai lần `tick()` chồng nhau | Khóa dòng theo thứ tự lịch → slot → đề xuất → mục chờ → lần trống; update có điều kiện; 3 chỉ mục duy nhất từng phần (BR-40); `for update skip locked`; test đồng thời ở T18 |
| RK-2 | Múi giờ (HT-GAP-23): server và DB chạy UTC, giờ slot không kèm múi giờ | Mọi so sánh "còn bao lâu" dùng `(s.date + s.start_time) at time zone 'Asia/Ho_Chi_Minh'` (BR-32); test ngưỡng 3 giờ |
| RK-3 | Đặt trùng giờ (HT-GAP-03): luồng đặt thường vẫn cho trùng giờ | Không sửa HT-API-12 (nguyên tắc I, R-12 chấp nhận rủi ro v1). Luồng đề xuất tự kiểm trùng giờ khi chọn ứng viên và khi chấp nhận (BR-18, BR-24). Khe hở khi đặt thường chen đúng lúc chấp nhận: ghi nhận ở review |
| RK-4 | `node --test` chạy song song 2 file test trên cùng một CSDL | `--test-concurrency=1` trong script test mới hoặc khóa chung; xử lý ở bước 3.2 |
| RK-5 | Thiếu `express`, `pg` trong sandbox (npm bị chặn) | Chạy test bằng shim tối thiểu chỉ dùng trong sandbox; bắt buộc chạy lại `npm ci && npm test` trên máy nhóm trước khi bàn giao |
| A-1 | Các tham số 30 phút / 3 giờ / 5 lượt / 3 lần không phản hồi là Assumed (Q13, Q15, Q43, CX-14) | Đọc từ env (T02), test dùng giá trị mặc định |

## 5. Chiến lược unit test

- Test tích hợp qua HTTP như `tests/api.test.js` (`node --test`, CSDL thật, không mock), file mới `tests/waitlist.test.js`.
- `worker.tick()` được gọi trực tiếp trong test để kiểm hành vi xác định (không chờ `setInterval`); hết hạn được giả lập bằng cách cập nhật `expires_at` về quá khứ trong test.
- Mỗi test có chú thích AC tương ứng. Bắt buộc: luồng thuận lợi, thứ tự ưu tiên, không ứng viên, sát giờ, trùng lịch, từ chối, hết hạn, sau hạn, sai chủ sở hữu, hai yêu cầu chấp nhận đồng thời, đặt thường chen vào slot đang giữ, 14 test cũ vẫn xanh.

## 6. Selected Task (AI đề xuất)

**Selected Task: "Luồng đầu cuối của user story P1 (MVP): slot trống → hệ thống chọn bệnh nhân → gửi đề xuất → bệnh nhân chấp nhận / từ chối / hết hạn"**, gồm T01..T18, chia 3 đợt triển khai + 1 đợt test:

| Đợt | Task | Lý do |
|---|---|---|
| 1 | T01..T07 | Nền dữ liệu và Offer Engine; kiểm chứng được ngay bằng cách hủy một lịch rồi gọi `tick()` |
| 2 | T08..T11 | Phản hồi của bệnh nhân và các điểm đồng thời rủi ro nhất (BR-24, BR-34, BR-40) |
| 3 | T12..T17 | Vòng xử lý, API, UI tối thiểu để demo được luồng ở mục 6 hướng dẫn |
| Test | T18 | Test từ AC, gồm đồng thời |

Lý do chọn: đây là phạm vi tối thiểu mà hướng dẫn yêu cầu (P1 hoạt động từ đầu đến cuối) và bao trùm các story Must cốt lõi US-01, 02, 05, 06, 07, 10, 11, 12, 18. Các story Must còn lại (US-04, US-08, US-09, US-17 phần xem kết quả) không cần cho luồng chính và được để lại T19..T23; US-03, US-13, US-14, US-19 là Should / Could.

## 7. Team decision (Human điền)

- Phạm vi đã thống nhất: `[CẦN XÁC NHẬN]` (AI đề xuất: T01..T18)
- Thứ tự ưu tiên: `[CẦN XÁC NHẬN]`
- Người phê duyệt: `[CẦN XÁC NHẬN]`
