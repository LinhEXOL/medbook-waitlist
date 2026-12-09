# Bước 5.2: Requirement Traceability Review

**Đầu vào:** Requirement Context (`activity1-requirement/`), Design Context (`04-architecture-blueprint.md`, `05-1-security-reliability-review.md`)
**Status:** Có / Một phần / Chưa có

## 1. Requirement Traceability Matrix: User Story

| Requirement | Component | Status | Notes |
| --- | --- | --- | --- |
| US-09 Tự xác định ứng viên, gửi đề xuất | CMP-08, CMP-10, CMP-11, CMP-02 → CMP-05 | Có | Kích hoạt qua outbox EVT-01; chọn theo bước 5 của Interaction View |
| US-10 Chuyển người kế tiếp | CMP-08, CMP-03 | Có | Hết hạn mỗi 10 giây, độ trễ ≤ 60 giây (BR-12) |
| US-05 Chấp nhận đề xuất | CMP-07, CMP-09 (API-05), CMP-13 | Có | Tái dùng `slotRepository`, `appointmentRepository` |
| US-06 Từ chối đề xuất | CMP-07, CMP-09 (API-06), CMP-13 | Có | |
| US-04 Nhận đề xuất | CMP-05, CMP-07, CMP-09 (API-04, API-07), CMP-13 | Có | Hỏi định kỳ 15 giây, không đẩy thông báo. AC-04.1 → AC-04.4 bổ sung khi hiện thực T5 |
| US-11 Thêm lượt chờ | CMP-06, CMP-02, CMP-09 (API-01), CMP-14 | Có | Chặn trùng lượt (C-1, DC-4) |
| US-13 Theo dõi danh sách chờ, tiến trình | CMP-06, CMP-09 (API-02, API-03), CMP-14 | Có | |
| US-07 Báo đề xuất hết hiệu lực (Should) | CMP-08 ghi ENT-04 | Một phần | Dữ liệu đã có; giao diện chưa hiện |
| US-14 Báo hết ứng viên (Should) | CMP-08 ghi ENT-04 | Một phần | Dữ liệu đã có; giao diện chưa hiện |
| US-01, US-03, US-12 (Should) | Điểm mở rộng ở Blueprint mục 6 | Chưa có | Ngoài MVP, đã có cách mở rộng không đổi kiến trúc |
| US-02, US-15 (Could) | | Chưa có | Ngoài phiên bản này |
| US-08, US-16, US-17, US-18 (Won't) | | Chưa có | Đúng quyết định MoSCoW |

## 2. Acceptance Criteria → thiết kế

| AC | Component / cơ chế | Status | Notes |
| --- | --- | --- | --- |
| AC-09.1, AC-09.2 | CMP-08 sắp theo BR-03, BR-09 | Có | |
| AC-09.3 | CMP-11 ghi outbox khi `booked` → `available` (AF-1) | Có | |
| AC-09.4 | CMP-08 loại ứng viên trùng giờ | Có | Cần chỉ mục DC-10 |
| AC-09.5 | EF-1 | Có | |
| AC-09.6, AC-09.13 | CMP-08 loại người đã có đề xuất cho S và người vừa hủy S (`source_appointment_id`) | Có | |
| AC-09.7 | DC-1, CMP-08 hết hạn | Có | |
| AC-09.8 | EF-3 | Có | |
| AC-09.9 | EF-2, DC-8 | Có | |
| AC-09.10 | Cột bắt buộc `not null` ở ENT-01 + kiểm tra ở API-01 | Có | Lượt thiếu dữ liệu không thể tồn tại trong DB nên không chặn xử lý |
| AC-09.11 | EF-10: chọn ứng viên chạy ngoài giao dịch hủy | Có | Giao dịch hủy chỉ thêm một INSERT |
| AC-09.12 | DC-2 + bộ lọc CMP-08 | Có | |
| AC-05.1, AC-05.2, AC-05.3 | CMP-07 bước 9–10; lịch cũ không bị đụng | Có | |
| AC-05.4 | EF-8 | Có | |
| AC-05.5, AC-05.6 | EF-4, SR-03 | Có | |
| AC-05.7 | EF-5 | Có | |
| AC-05.8 | EF-7 | Có | |
| AC-05.9 | SR-01, DC-5, DC-7 | Có | Cần test đồng thời (NT-VIII) |
| AC-05.10 | CMP-07 kiểm mã đề xuất trước SQL (SR-06) | Có | |
| AC-05.11 | EF-6, ảnh chụp giờ slot ở ENT-03 | Có | |
| AC-10.1, AC-10.2, AC-10.3 | AF-2, AF-3, bộ lọc CMP-08 | Có | |
| AC-10.4, AC-10.9 | EF-1, EF-2 | Có | |
| AC-10.5 | CMP-08 loại người đã có đề xuất cho S, rồi EF-1 | Có | |
| AC-10.6 | EF-3 | Có | |
| AC-10.7 | EF-9, DC-6 | Có | |
| AC-10.8 | EF-11, DC-9 | Có | Chỉ khi tiến trình được chạy lại (SR-08) |
| AC-10.10 | CMP-07 kiểm chủ sở hữu, trạng thái | Có | |
| AC-04.1 | API-04, CMP-13 (đầu trang, đếm ngược, hỏi định kỳ) | Có | Bổ sung khi hiện thực T5 |
| AC-04.2 | API-04 chọn cột tường minh (BR-24) | Có | |
| AC-04.3 | CMP-07 lọc theo `patientId`; `requireRole('patient')` | Có | |
| AC-04.4 | API-04 hiển thị `expired` khi quá hạn, `accepted` kèm `appointmentId`; CMP-13 trạng thái rỗng | Có | |

38/38 AC có thành phần chịu trách nhiệm (34 AC ban đầu và 4 AC của US-04).

## 3. Business Rule → thiết kế

| Rule | Component | Status | Notes |
| --- | --- | --- | --- |
| BR-01, BR-02, BR-03, BR-09, BR-10 | CMP-08 | Có | |
| BR-04, BR-11, BR-12 | CMP-08, ENT-03 `expires_at`, cấu hình `OFFER_TTL_MINUTES` | Có | |
| BR-05, BR-16 | CMP-08 | Có | |
| BR-06, BR-17 | CMP-08 (lúc chọn), CMP-07 (lúc chấp nhận) | Có | |
| BR-07, BR-20 | CMP-05, CMP-13, CMP-14 | Một phần | Bác sĩ do nhân viên báo ngoài hệ thống (đã chốt) |
| BR-08, BR-14, BR-26 | CMP-06, ENT-01 | Có | |
| BR-13 | CMP-10, CMP-11, DC-3 | Có | |
| BR-15 | Không đổi `slots`, không đổi HT-API-12 | Có | |
| BR-18 | DC-2 | Có | |
| BR-19 | CMP-07 không đụng lịch cũ | Có | |
| BR-21, BR-25 | CMP-08, DC-8 | Có | |
| BR-22 | EF-1 | Có | Thông báo staff được ghi; hiện ở giao diện thuộc US-14 |
| BR-23 | EF-3, EF-6, chặn giờ sẵn có | Có | |
| BR-24 | API-04 không trả mức ưu tiên; `created_by`, `responded_at` | Một phần | Lưu vết thay đổi mức ưu tiên làm cùng US-12 |
| BR-27 | API-05 tham số `type` | Có | |
| BR-28 | CMP-07 đổi lượt chờ sang `fulfilled` | Có | |
| BR-E02 | CMP-08, CMP-07 | Một phần | Chỉ trong luồng đề xuất; đặt trực tiếp vẫn trùng được (HT-GAP-03, đã chấp nhận) |
| BR-E03, BR-E07, BR-E08 | DC-5, CMP-07 tái dùng cơ chế đặt lịch | Có | |
| BR-E09 | CMP-07 kiểm chủ sở hữu | Có | |
| BR-E10 | Lịch mới là `booked`; xác nhận qua HT-API-15 | Có | |
| BR-E11 | CMP-11 giữ kiểm tra cũ, thêm giao dịch | Có | |
| BR-E01 | Đề xuất gắn với slot, slot gắn với một bác sĩ (HT-ENT-05) | Có | Không đổi |
| BR-E06 | CMP-07 không tự hủy lịch cũ (BR-19); bệnh nhân không có thao tác đổi lịch | Có | |
| BR-E12 | Chỉ dùng vai trò `patient`, `staff` trong API-01 → API-07 | Có | Không thêm vai trò (Q-24) |
| BR-E04, BR-E05 | | Chưa có | Đúng quyết định MVP (Q-16, Q-18) |

## 4. Component → requirement (kiểm thành phần dư)

| Component | Requirement phục vụ | Dư? |
| --- | --- | --- |
| CMP-01 → CMP-18 | Đã ghi ở Blueprint mục 1, cột cuối (CMP-16 → CMP-18 bổ sung khi hiện thực T5) | Không |
| API-01 → API-07 | US-11, US-13, US-13, US-04, US-05, US-06, US-04 | Không |
| EVT-01 → EVT-07 | US-09, US-04, US-05, US-10, US-10, AC-10.6, BR-22 | Không |
| ENT-01 → ENT-04 | US-11, US-09, US-04 → US-06, BR-20 | Không |
| Cấu hình `WAITLIST_ENGINE_ENABLED` | Rollback (`03-architecture-decision.md` mục 6) | Không phục vụ US nào; giữ vì là điều kiện vận hành đã chốt |

## 5. Tổng kết

| Hạng mục | Kết quả |
| --- | --- |
| Missing Requirements | Không có Must nào thiếu. NFR đã gom ở Blueprint mục 7; còn thiếu chỉ tiêu độ sẵn sàng (R-15) |
| Missing Acceptance Criteria | AC cho US-06, US-11, US-13 chưa viết; thiết kế đã hỗ trợ nhưng chưa có tiêu chí để test. US-04 đã có AC-04.1 → AC-04.4 |
| Missing Business Rules | BR-E02 chỉ thực thi một phần; BR-24 thiếu lưu vết đổi mức ưu tiên |
| Unused Components | Không có |
| Open Questions | Có thêm `restart` cho container không (SR-08)? Có sửa seed không (SR-11)? Có luật nâng mức theo thời gian chờ không (SR-13)? |
| Improvement Suggestions | (1) Viết AC cho 4 story Must còn lại trước Day 3. (2) Thêm test cho 3 quy tắc cũ chưa được bảo vệ trước khi sửa `appointmentService`, `slotService` (`context/boi-canh-chung/09-truy-vet.md`). (3) Thêm `restart: unless-stopped` |

## 6. Đã đủ ngữ cảnh cho AI Developer chưa?

**Đủ để bắt đầu Day 3**, với 3 bổ sung nhỏ.

| Đã có | Ở đâu |
| --- | --- |
| Requirement đã chốt: 7 story Must, 34 AC Given–When–Then, 28 + 12 Business Rule | `activity1-requirement/` |
| Kiến trúc, lý do chọn, rủi ro chấp nhận | `03-architecture-decision.md` |
| Danh sách file thêm / sửa, trách nhiệm từng file | `04-architecture-blueprint.md` mục 1 |
| Luồng chính và 14 luồng rẽ, gắn AC | `04-architecture-blueprint.md` mục 2 |
| Bảng, cột, trạng thái, chỉ mục, thứ tự khóa | `04-architecture-blueprint.md` mục 3 |
| Endpoint, input, output, mã lỗi | `04-architecture-blueprint.md` mục 4 |
| Ràng buộc bất biến | `context/boi-canh-chung/10-nguyen-tac-va-rang-buoc.md` |
| Rủi ro và cách giảm | `05-1-security-reliability-review.md` |

| Cần bổ sung | Vì sao |
| --- | --- |
| AC cho US-04, US-06, US-11, US-13 | NT-VIII: test phải suy từ AC |
| Câu thông báo lỗi tiếng Việt chính xác cho API-01 → API-07 | Để test so khớp chuỗi như test cũ |
| Mẫu dữ liệu test (lượt chờ, slot cách giờ hiện tại 29 / 31 phút) | AC-09.9 phụ thuộc thời gian thực |

**Cập nhật khi hiện thực T5**

| Bổ sung đã làm | Ở đâu |
| --- | --- |
| AC cho US-04 | `activity1-requirement/AcceptanceCriteria.md`, AC-04.1 → AC-04.4 |
| Câu thông báo lỗi chính xác của API-04, API-05 | `doc/specs/waitlist-feature.md` mục 5 |
| Bảng NFR đo được | `04-architecture-blueprint.md` mục 7 |
| Đặc tả gom cho Coding Agent | `doc/specs/waitlist-feature.md` |

Còn lại cho các task sau: AC của US-06, US-11, US-13; câu thông báo lỗi của API-01, API-02, API-03, API-06, API-07; mẫu dữ liệu slot cách 29 / 31 phút (T4).

## 7. Human checkpoint

- [x] Mọi Requirement Must có ít nhất một component hỗ trợ
- [x] Mọi Acceptance Criteria truy vết được tới thiết kế (38/38)
- [x] Không có Business Rule quan trọng bị bỏ sót; ba rule một phần đã ghi lý do
- [x] Không có component hoặc API dư thừa
- [x] Khoảng trống trong thiết kế đã được xác nhận hoặc lên kế hoạch xử lý (mục 5, mục 6)
