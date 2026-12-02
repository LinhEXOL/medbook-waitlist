# Bước 0: Task Planning và Decomposition

WB-3, Activity 1, Bước 0. Vai trò AI: Technical Lead. Không sinh mã nguồn ở bước này.

**Đầu vào:**
- AI-Ready Specification Package (kết quả Session 2 của nhóm): `bai-nop/day2/activity1-requirement/` (BusinessRules.md BR-13..BR-44, UserStories.md, AcceptanceCriteria.md, PrioritizedBacklog.md).
- Architecture Blueprint: `bai-nop/day2/activity2-architecture/ArchitectureBlueprint.md`, `ArchitectureDecision.md` (phương án C' rút gọn: bản ghi "lần trống" làm outbox + vòng xử lý trong tiến trình web).

## 1. Danh sách Coding Tasks

Feature được phân rã theo lát dọc (mỗi task gồm dữ liệu, service, API, UI cần cho một nhóm User Story) để có thể triển khai và kiểm thử độc lập.

| ID | Coding task | Mục tiêu | User Story / AC | Thành phần chính bị ảnh hưởng | Phụ thuộc | Ưu tiên | Độ phức tạp |
|---|---|---|---|---|---|---|---|
| CT-01 | Quản lý danh sách chờ (tạo, xem) | Staff đưa bệnh nhân vào danh sách chờ và xem danh sách | US-01, US-02; BR-14, 15, 16, 36, 38, 40 | Database (`waitlist_entries`, `waitlist_priority_history`), Service (`waitlistService`), API (N-01, N-02), UI (form và danh sách của staff) | Không | Must | Medium |
| CT-02 | Tự động đề xuất khi slot trống | Khi slot trống, hệ thống chọn bệnh nhân phù hợp nhất, giữ chỗ và tạo đề xuất | US-05, US-17 (một phần); AC-05.1..05.12; BR-17..22, 26, 32, 35, 39, 42, 44 | Database (`slot_vacancies`, `slot_offers`), Service (`offerService`, hook trong `appointmentService`, `slotService`), vòng xử lý `worker.js` | CT-01 | Must | High |
| CT-03 | Bệnh nhân phản hồi đề xuất | Bệnh nhân xem, chấp nhận, từ chối đề xuất | US-10, US-11, US-12; AC-11.1..11.10, AC-06.1; BR-23, 24, 25, 29, 30, 31, 37 | Service (`offerService`), API (N-09, N-10, N-11), UI (thẻ đề xuất có đếm ngược) | CT-02 | Must | High |
| CT-04 | Hết hạn và mời người kế tiếp | Đề xuất quá hạn tự kết thúc và mời người kế tiếp | US-06; AC-06.4..06.10, AC-11.5; BR-23, 25 | Service (`offerService.expireDueOffers`), `worker.js` | CT-02 | Must | Medium |
| CT-05 | Staff giám sát đề xuất và slot đang giữ | Staff thấy đề xuất theo trạng thái, nhãn slot đang giữ; sửa slot đang giữ thì thu hồi đề xuất; staff thu hồi đề xuất | US-07, US-08, US-18; AC-11.6, AC-11.11, AC-11.12; BR-27, 34 | API (N-06, N-07), Service (`slotService.updateSlot`), UI (`staff.js`) | CT-02 | Must | Medium |
| CT-06 | Hủy do bác sĩ / bệnh viện | Hủy lịch, chặn slot, đưa bệnh nhân vào danh sách chờ với cờ "bị ảnh hưởng" | US-09; AC-09.1..09.5; BR-13, 33, 36 | API (N-05), Service (`waitlistService`), UI | CT-01 | Must | Medium |
| CT-07 | Quản lý mục chờ nâng cao | Sửa mức ưu tiên, hủy mục chờ (staff, bệnh nhân), bệnh nhân xem mục chờ | US-03, US-04, US-13, US-14; AC-06.2, AC-09.5; BR-16, 27, 36 | API (N-03, N-04, N-12, N-13), UI | CT-01 | Should / Could | Low |
| CT-08 | Kết quả lần trống và hết hạn mục chờ | Staff xem kết quả mỗi lần trống; mục chờ quá hạn tự chuyển "hết hạn" | US-17, US-19; BR-26, 28, 44 | API (N-08), pha T2 của `worker.js`, UI | CT-02 | Should / Could | Low |

## 2. Dependency giữa các task

```mermaid
flowchart LR
  CT01[CT-01 Danh sách chờ] --> CT02[CT-02 Tự động đề xuất]
  CT02 --> CT03[CT-03 Phản hồi đề xuất]
  CT02 --> CT04[CT-04 Hết hạn]
  CT02 --> CT05[CT-05 Giám sát, slot đang giữ]
  CT01 --> CT06[CT-06 Hủy do bác sĩ]
  CT01 --> CT07[CT-07 Mục chờ nâng cao]
  CT02 --> CT08[CT-08 Kết quả lần trống]
```

Thứ tự triển khai đề xuất: CT-01 → CT-02 → CT-03 → CT-04 → CT-05 → CT-06 → CT-07, CT-08.

## 3. Coding Task được lựa chọn (AI đề xuất)

**Selected Coding Task: CT-02 "Tự động đề xuất khi slot trống"**, triển khai theo lát dọc để chứng minh được hành vi từ đầu đến cuối.

Lý do:
- Đây là giá trị cốt lõi của feature (Business Goal "tự động xác định bệnh nhân phù hợp", "giảm thời gian điều phối") và là task rủi ro kỹ thuật cao nhất (giao dịch, khóa dòng, đồng thời, múi giờ). Làm trước trong workshop giúp phát hiện sớm vấn đề kiến trúc.
- Bám sát User Story Must US-05 và các AC-05.x đã có Given-When-Then đầy đủ.
- CT-02 không thể kiểm thử hành vi nếu thiếu dữ liệu đầu vào và kết quả đầu ra, nên nhóm kèm phần tối thiểu của task lân cận: tạo / xem mục chờ (CT-01), chấp nhận / từ chối (CT-03), hết hạn (CT-04) và phần sửa slot đang giữ của CT-05 (BR-34, vì giữ chỗ bằng `slots.status` tạo ra rủi ro này ngay trong CT-02).
- Phần không làm trong buổi: N-07 thu hồi bởi staff (CT-05), CT-06, CT-07, CT-08.

Chia đợt hiện thực (mỗi đợt dừng để rà soát):

| Đợt | Nội dung | Task |
|---|---|---|
| 1 | Migration, repository, Offer Engine (chọn ứng viên, giữ chỗ, tạo đề xuất), ghi "lần trống" khi hủy lịch | CT-01 (dữ liệu), CT-02 |
| 2 | Chấp nhận / từ chối, hết hạn, sửa slot trong giao dịch (BR-34) | CT-03, CT-04, CT-05 (một phần) |
| 3 | Vòng xử lý, endpoint mới, UI tối thiểu | CT-01..CT-05 (API, UI) |

Rủi ro chính đã nhận diện: đồng thời (hai bệnh nhân / hai vòng xử lý cùng chạm một slot), múi giờ (server UTC, BR-32, HT-GAP-23), đặt trùng giờ ở luồng cũ (HT-GAP-03), hai file test chạy song song trên cùng CSDL.

## 4. Human Review (Human điền)

| Câu hỏi | Kết quả |
|---|---|
| Feature đã được phân rã thành các task hợp lý chưa? | Đạt. 8 task chia theo lát dọc, mỗi task gắn User Story và AC rõ ràng. |
| Mỗi task có phạm vi rõ ràng và có thể triển khai độc lập không? | Đạt. Riêng CT-03 đến CT-08 cần CT-02 xong trước, đã thể hiện ở cột dependency. |
| Các dependency giữa các task đã chính xác chưa? | Đạt. CT-01 là nền, CT-02 là lõi, các task còn lại phụ thuộc CT-02. |
| Coding Task được chọn có phù hợp với thời lượng workshop không? | Chấp nhận. Phạm vi lớn hơn một task đơn, nhưng nhóm đồng ý làm phần tối thiểu của CT-01, 03, 04, 05 để demo được trọn luồng. |
| Task có bám sát User Story và Acceptance Criteria không? | Đạt. CT-02 bám US-05 và AC-05.x. |
| Có task nào vượt ngoài phạm vi feature không? | Không. Thông báo SMS/email và đổi lịch đã ghi ngoài phạm vi. |
| Nhóm đã thống nhất Coding Task sẽ triển khai chưa? | Đã thống nhất: CT-02, kèm phần tối thiểu của CT-01, 03, 04, 05. |
