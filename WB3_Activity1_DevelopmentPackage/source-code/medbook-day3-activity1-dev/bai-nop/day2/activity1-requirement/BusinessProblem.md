# Output 1: Business Problem Canvas

**Chức năng:** Dynamic Appointment Rescheduling & Waiting List Management (MedBook)
**Trạng thái:** Đã chốt cho workshop, dùng làm đầu vào Activity 2

> Các quyết định chốt ở mức workshop. Chưa có stakeholder bệnh viện thật xác nhận.

## Quy ước dùng chung cho cả bộ tài liệu

| Ký hiệu | Nghĩa |
| --- | --- |
| [WB2] | Đề bài `WB-2.docx` |
| [YC] | `context/yeu-cau-chuc-nang-moi.md` trong repo |
| [HT-xx] | Hiện trạng suy từ code: `context/boi-canh-chung/` (HT-BR quy tắc, HT-GAP khoảng trống, HT-API endpoint) |
| [HD-B5] | `HUONG-DAN-DAY-DU.md` của repo khóa học `medbook-speckit-hocvien`, bước 5 (Clarify). Tài liệu ghi rõ đây là **ví dụ**, được tham khảo khi chốt quyết định |
| BG / Q / BR / US / AC / R | Business Goal / Câu hỏi / Business Rule / User Story / Acceptance Criteria / Vấn đề rà soát |
| (Q-xx) | Nội dung đã chốt theo câu hỏi tương ứng trong `RequirementClarificationLog.md` |

## 1. Business Problem Canvas

| Nội dung | Kết quả |
| --- | --- |
| **Business Problem** | Lịch khám thay đổi thường xuyên vào cao điểm (bệnh nhân hủy, bác sĩ đổi lịch làm việc, bệnh viện điều chỉnh kế hoạch), sinh ra nhiều khung giờ trống trong khi nhiều bệnh nhân vẫn đang chờ khám. MedBook không có cơ chế lấp khung giờ trống, nhân viên phải điều phối hoàn toàn thủ công. [WB2, YC] |
| **Pain Points** | Xem mục 3 |
| **Business Goal** | **BG-1** Tự động xác định bệnh nhân phù hợp. **BG-2** Đề xuất khung giờ khám phù hợp. **BG-3** Giảm thời gian điều phối. **BG-4** Tăng tỷ lệ sử dụng lịch khám. **BG-5** Cải thiện trải nghiệm bệnh nhân. [WB2] |
| **Stakeholders** | Xem mục 4 |
| **Expected Value** | Bệnh nhân: có cơ hội được khám sớm hơn. Nhân viên: bớt việc rà soát và gọi điện, ít sai sót. Bác sĩ: ít khung giờ bỏ trống. Bệnh viện: tận dụng lịch khám tốt hơn, chất lượng dịch vụ ổn định hơn. |
| **In Scope** | Duy trì danh sách chờ. Khi slot khả dụng, tự xác định bệnh nhân phù hợp nhất theo ưu tiên y tế, thời gian chờ, chuyên khoa/bác sĩ. Gửi đề xuất, nhận phản hồi trong X phút. Từ chối hoặc không phản hồi thì chuyển người kế tiếp. Xử lý xung đột lịch. Thông báo cho các bên. [YC] |
| **Out of Scope** | Theo phạm vi sản phẩm hiện có (`doc/prod.md` §3): xác thực thật (JWT, tự đăng ký tài khoản), thanh toán, bảo hiểm, bệnh án điện tử, đồng bộ lịch ngoài, thuật toán tối ưu lịch nâng cao. **Đã chốt ngoài MVP:** đổi lịch của lịch hẹn đã có (Q-16), kênh SMS/email (Q-17), tài khoản cho bác sĩ/Admin (Q-24), tự giữ slot khi chờ phản hồi (Q-09). |
| **Constraints** | Xem mục 5 |
| **Success Criteria** | Xem mục 6 |

## 2. Quy trình liên quan

**Đặt lịch hiện tại:** tìm bác sĩ → chọn ngày → đặt lịch → hệ thống kiểm tra → xác nhận → thông báo. [WB2]

**Khi có slot trống hiện tại:** bệnh nhân hủy → slot về `available` → nhân viên rà soát danh sách chờ → so sánh từng bệnh nhân → gọi từng người → xử lý phản hồi → cập nhật lịch. [WB2]

**Đối chiếu với hệ thống thật:** bước "thông báo" và "đổi lịch" không tồn tại trong code; danh sách chờ cũng không nằm trong MedBook. [HT-GAP-21] Danh sách mới sẽ nằm trong MedBook, nhân viên nhập lại danh sách cũ (Q-26).

## 3. Pain Points

| Đối tượng | Khó khăn | Nguồn |
| --- | --- | --- |
| Bệnh nhân | Phải chờ lâu dù có khung giờ trống; chất lượng dịch vụ không ổn định | [WB2] |
| Nhân viên y tế | **Rà soát, so sánh, liên hệ thủ công từng người, tốn nhiều thời gian (pain point 1)**; khối lượng việc tăng; dễ sai sót | [WB2] |
| Bác sĩ | Khung giờ khám bị bỏ trống | [WB2] |
| Bệnh viện | **Khung giờ bỏ trống trong khi vẫn có người chờ (pain point 2)** | [WB2] |

## 4. Stakeholders

| Bên | Quan tâm / ảnh hưởng | Có trong hệ thống? |
| --- | --- | --- |
| Patient | Nhận và phản hồi đề xuất; quyền riêng tư | Có, vai trò `patient` |
| Medical Staff | Quản lý danh sách chờ, giám sát điều phối | Có, vai trò `staff` |
| Doctor | Lịch khám bị thay đổi bệnh nhân | Chỉ là dữ liệu, **không đăng nhập** [HT-ENT-04] |
| Admin / System Administrator | Cấu hình, vận hành | **Không có vai trò này** [HT-GAP-21], không thêm trong MVP (Q-24) |
| Lãnh đạo bệnh viện | Chốt quy tắc ưu tiên y tế, mục tiêu đo lường | Ngoài hệ thống |

## 5. Constraints

**Nghiệp vụ** (chi tiết ở `BusinessRules.md`)
- Một slot tối đa một bệnh nhân; một bệnh nhân không có hai lịch trùng giờ. [WB2]
- Chỉ nhân viên xác nhận lịch; lịch `cancelled` là trạng thái cuối. [WB2, HT-BR-10]
- Bệnh nhân chỉ thao tác trên dữ liệu của chính mình. [WB2, HT-BR-09]

**Hệ thống** (`context/boi-canh-chung/10-nguyen-tac-va-rang-buoc.md`)
- Giữ nguyên 16 endpoint và 14 test hiện có; chỉ được thêm endpoint (nguyên tắc I).
- Không thêm dependency runtime ngoài `express`, `pg` (II).
- Đổi `slots.status` phải an toàn khi đồng thời (V).
- Không quy tắc nghiệp vụ nào thiếu mã và nguồn quyết định (VI).
- Slot chỉ có hai trạng thái `available`/`booked`; chưa có tác vụ nền; máy chủ chạy UTC. [HT-ENT-05, HT-GAP-23]

## 6. Success Criteria

Case study không cho số liệu nền hay mục tiêu, nên ngưỡng dưới đây là **mục tiêu thử nghiệm**, rà lại sau 4 tuần đo (Q-23).

| Chỉ số | Cách đo | Goal | Ngưỡng |
| --- | --- | --- | --- |
| Tỷ lệ lấp slot trống | Slot được lấp qua đề xuất / slot đủ điều kiện phát sinh đề xuất | BG-4 | ≥ 50% |
| Thời gian điều phối | Từ lúc slot trống đến lúc có người nhận | BG-3 | Trung vị ≤ 30 phút |
| Thao tác thủ công | Số slot trống nhân viên phải tự gọi điện xử lý | BG-1, BG-3 | ≤ 20% slot đủ điều kiện |
| Phản hồi đề xuất | Tỷ lệ chấp nhận / từ chối / hết hạn | BG-2, BG-5 | Chấp nhận ≥ 40% |
| Thời gian chờ | Từ lúc vào danh sách đến lúc có lịch, tách theo mức ưu tiên | BG-5 | Trung vị urgent < high < normal |
| Sai sót điều phối | Số slot có hơn 1 lịch hoạt động; số bệnh nhân trùng giờ do đề xuất | BG-1 | 0 (theo BR-E02, BR-E03) |

## 7. Thông tin thiếu quan trọng nhất và cách chốt

1. "Rescheduling" có trong tên chức năng nhưng không có trong yêu cầu chi tiết: MVP chỉ làm danh sách chờ (Q-16).
2. Slot khi chờ phản hồi: không giữ (Q-09).
3. Bệnh nhân đã có lịch khác mà nhận slot sớm hơn thì lịch cũ giữ nguyên, bệnh nhân tự hủy (Q-15).
4. X = 15 phút, tính từ lúc đề xuất hiển thị trong ứng dụng (Q-05, Q-06).
5. Mức ưu tiên do nhân viên gán theo chỉ định chuyên môn (Q-02).

## 8. Human checkpoint

- [x] Business Context phản ánh đúng bài toán (đối chiếu đề và repo)
- [x] Đã rà thông tin nghiệp vụ trong đề; chỗ thiếu đã thành Q
- [x] Đã biết giả định nào phải hỏi stakeholder
- [x] Canvas đủ để chuyển sang Requirement Clarification
