# Bước 1: Build Business Context

Chức năng: **Dynamic Appointment Rescheduling & Waiting List Management** (MedBook)

**Nguồn:**
- **[CS]** Case study WB-2: Hiện trạng hệ thống, Business Problem, Business Goal.
- **[Repo]** Project `medbook-speckit-hocvien`, chủ yếu `medbook/context/boi-canh-chung/` (mô tả hệ thống suy ngược từ code, có mã `HT-BR`, `HT-GAP`) và `medbook/context/yeu-cau-chuc-nang-moi.md`.

Không tạo Business Rule mới. Nội dung chưa đủ căn cứ được đánh dấu **(Cần xác nhận)**. Khi case study và repo mâu thuẫn, ghi cả hai và đưa vào mục 3.

## 1. Business Context

### 1.1 Mục tiêu nghiệp vụ [CS]

Bệnh viện muốn xây dựng chức năng Dynamic Appointment Rescheduling & Waiting List Management để:

- Tự động xác định bệnh nhân phù hợp
- Đề xuất khung giờ khám phù hợp
- Giảm thời gian điều phối
- Tăng tỷ lệ sử dụng lịch khám
- Cải thiện trải nghiệm bệnh nhân

### 1.2 Quy trình hiện tại liên quan

**Đặt lịch [CS]:** Bệnh nhân tìm bác sĩ → Chọn ngày khám → Đặt lịch → Hệ thống kiểm tra → Xác nhận → Thông báo.

**Khi hủy lịch (phần cần cải tiến) [CS]:** Bệnh nhân hủy lịch → Slot trống → Nhân viên gọi điện → Tìm bệnh nhân khác → Đổi lịch → Thông báo.

Khi có slot trống, nhân viên phải làm thủ công: rà soát danh sách chờ, so sánh từng bệnh nhân, liên hệ từng người, xử lý phản hồi, cập nhật lịch khám [CS]. Danh sách chờ này nằm ngoài hệ thống; nhân viên gọi điện hoặc nhắn tin cho từng bệnh nhân [Repo: `yeu-cau-chuc-nang-moi.md`].

**Trong hệ thống thật [Repo: 01 §3, §4]:**
- Không có chức năng "đổi lịch": muốn dời lịch phải hủy rồi đặt lại.
- Không có thông báo dưới bất kỳ hình thức nào; bước "Thông báo" trong quy trình đang làm ngoài hệ thống.
- Slot trở nên trống khi: lịch bị hủy (bệnh nhân hoặc staff hủy, kể cả lịch đã xác nhận), hoặc staff mở lại một slot đang chặn.

Nguyên nhân phát sinh slot trống (giai đoạn cao điểm) [CS]: bệnh nhân hủy lịch, bác sĩ thay đổi lịch làm việc, bệnh viện điều chỉnh kế hoạch khám.

### 1.3 Thông tin hệ thống liên quan trực tiếp tới bài toán

| Thông tin | Nguồn |
|---|---|
| Actors đăng nhập: chỉ Patient và Staff; Doctor là dữ liệu, không đăng nhập; không có Admin | [CS] BR 12, [Repo] 01 §2 |
| Slot: `available` / `booked`. Appointment: `booked` / `confirmed` / `cancelled` | [CS], [Repo] 04 |
| Hủy lịch: appointment `cancelled`, slot về `available` (BR 8). Đây là điểm slot trống xuất hiện | [CS], [Repo] HT-BR-09 |
| Một slot tối đa một lịch hoạt động, ràng buộc bằng unique index | [CS] BR 3, [Repo] HT-BR-07 |
| Chỉ đặt được slot `available`, slot đã đặt bị từ chối 409 | [CS] BR 7, [Repo] HT-BR-05 |
| Staff quản lý slot: thêm slot, chặn giờ, mở lại slot | [CS], [Repo] HT-BR-14, 15, 16 |
| 6 bảng dữ liệu, 16 API REST (đề bài liệt kê 15); không có bảng / API cho danh sách chờ, thông báo, đổi lịch | [Repo] 01 §4, 05 |
| Bảng `patients` chỉ có `name`, `phone`; không có mức ưu tiên hay dữ liệu y tế | [Repo] 04 HT-ENT-01 |
| Không có đăng ký tài khoản; bệnh nhân chỉ có từ dữ liệu seed | [Repo] 01 §4 |
| Slot `booked` có thể là "có lịch hẹn" hoặc "staff chặn giờ"; dữ liệu không phân biệt | [Repo] 04 §4 |
| Không có nhật ký thao tác (audit) | [Repo] 01 §4 |
| Sửa slot kiểm tra rồi ghi không có giao dịch (khe hở đồng thời); đặt được slot ở quá khứ | [Repo] HT-GAP-10, HT-GAP-04 |
| Không có tác vụ nền / lập lịch (không cron, không hàng đợi) | [Repo] 01 §4 |
| Máy chủ và DB chạy UTC; giờ slot không kèm múi giờ | [Repo] HT-GAP-23 |
| Xác thực demo giả mạo được (đổi header) | [Repo] HT-GAP-12 |

## 2. Business Problem Canvas

| Nội dung | Kết quả |
|---|---|
| **Business Problem**: Vấn đề nghiệp vụ hiện tại là gì? | Lịch khám thay đổi thường xuyên trong giai đoạn cao điểm (bệnh nhân hủy lịch, bác sĩ đổi lịch làm việc, bệnh viện điều chỉnh kế hoạch). Việc này gây ra hai vấn đề: (1) nhiều slot trống trong khi vẫn còn nhiều bệnh nhân đang chờ khám; (2) bệnh nhân có lịch bị ảnh hưởng khi bác sĩ đổi lịch hoặc bệnh viện điều chỉnh kế hoạch cần được xếp khung giờ khác (Cần xác nhận phạm vi) [CS: Business Problem, Business Goal]. MedBook hiện không có cơ chế nào cho cả hai: danh sách chờ nằm ngoài hệ thống, không có đổi lịch; nhân viên phải rà soát, so sánh, gọi điện từng người, xử lý phản hồi rồi tự đặt lại lịch. Việc này chậm và dễ sai. |
| **Pain Points**: Khó khăn chính của bệnh nhân, nhân viên y tế và bác sĩ? | **Bệnh nhân:** phải chờ lâu dù có slot trống. **Nhân viên y tế:** khối lượng công việc tăng do gọi điện, so sánh thủ công; dễ sai sót khi điều phối. **Bác sĩ:** khung giờ khám bị bỏ trống (Cần xác nhận: case study không mô tả riêng pain point của bác sĩ). **Bệnh viện:** chất lượng dịch vụ không ổn định. |
| **Business Goal**: Bệnh viện muốn đạt được điều gì? | Tự động xác định bệnh nhân phù hợp; đề xuất khung giờ khám phù hợp; giảm thời gian điều phối; tăng tỷ lệ sử dụng lịch khám; cải thiện trải nghiệm bệnh nhân. |
| **Stakeholders**: Những bên nào bị ảnh hưởng? | **Người dùng hệ thống:** Bệnh nhân trong danh sách chờ, Bệnh nhân có lịch bị ảnh hưởng, Nhân viên y tế. **Người quyết định tiêu chí ưu tiên y tế:** Bác sĩ / hội đồng chuyên môn (Cần xác nhận). **Bị ảnh hưởng gián tiếp:** Bác sĩ (không đăng nhập). **Bên đặt yêu cầu:** Bệnh viện / ban quản lý. **Triển khai:** đội phát triển / IT. **Admin:** Cần xác nhận (có trong Actors của case study nhưng hệ thống không có). |
| **Expected Value**: Chức năng mới mang lại giá trị gì? | Slot trống được lấp nhanh hơn; giảm việc gọi điện thủ công; giảm thời gian chờ của bệnh nhân; giảm khối lượng và sai sót điều phối; tăng tỷ lệ sử dụng lịch khám; chất lượng dịch vụ ổn định hơn. |
| **In Scope**: Nội dung nằm trong phạm vi thay đổi | Đưa danh sách chờ vào hệ thống; xác định bệnh nhân phù hợp khi có slot trống; đề xuất khung giờ khác cho bệnh nhân có lịch bị ảnh hưởng khi bác sĩ đổi lịch hoặc bệnh viện điều chỉnh kế hoạch (Cần xác nhận phạm vi); đề xuất khung giờ cho bệnh nhân; xử lý phản hồi (chấp nhận / từ chối / không phản hồi); xử lý xung đột lịch; thông báo cho các bên. [CS, Repo: `yeu-cau-chuc-nang-moi.md`]. Ranh giới chi tiết: Cần xác nhận. |
| **Out of Scope**: Nội dung chưa xử lý trong phiên bản này | Cần xác nhận (cả case study và repo đều không nêu). Đề xuất để Human xem xét: thêm vai trò mới (Admin, đăng nhập cho bác sĩ); quản lý thêm / sửa bệnh nhân, bác sĩ; sửa các lỗi hiện có không liên quan (HT-GAP). |
| **Constraints**: Ràng buộc cần tuân thủ | **Nghiệp vụ:** các Business Rule của case study đã đối chiếu là có thật trong hệ thống (HT-GAP-21 §2, các dòng ✅) và HT-BR-01 đến 16; BR 2, 4, 5 là Cần xác nhận vì hệ thống chưa có; một slot tối đa một lịch hoạt động (HT-BR-07); chỉ 2 vai trò patient / staff. **Kỹ thuật [Repo: 10]:** không phá 16 endpoint và 14 test hiện có (I); không thêm dependency ngoài express, pg (II); kiến trúc route → service → repository (III); SQL tham số hóa (IV); đổi trạng thái slot trong giao dịch, có khóa dòng (V); quy tắc mới phải có mã và nguồn quyết định, thiếu thì ghi "cần xác nhận" (VI); tài liệu trước code sau (VII); kiểm thử suy từ AC (VIII). |
| **Success Criteria**: Làm sao biết giải pháp thành công? | Cần xác nhận: không có số liệu nền. Hướng đo theo Business Goal: thời gian từ khi slot trống đến khi được đặt lại giảm; tỷ lệ slot trống được lấp lại tăng; thời gian chờ của bệnh nhân giảm; số sai sót điều phối giảm. |

## 3. Giả định và thông tin còn thiếu

**Giả định (Cần xác nhận):**

| ID | Giả định | Stakeholder xác nhận |
|---|---|---|
| G1 | Hiện trạng chuẩn là hệ thống thật (repo), không phải mô tả hiện trạng trong đề bài | Business Owner / Product Owner |
| G2 | "Medical Staff" trong đề bài chính là vai trò `staff` (nhân viên điều phối) | Business Owner, trưởng bộ phận điều phối |
| G3 | Sự kiện kích hoạt là slot chuyển về `available` (hủy lịch hoặc staff mở lại slot) | Business Owner, nhân viên điều phối |
| G4 | "Bác sĩ thay đổi lịch" được thể hiện bằng việc staff chặn / mở slot (HT-BR-16) | Nhân viên điều phối, đại diện bác sĩ |
| G5 | Danh sách chờ hiện nằm ngoài hệ thống và sẽ được đưa vào hệ thống | Nhân viên điều phối |
| G6 | Bệnh nhân trong danh sách chờ đã có hồ sơ / tài khoản MedBook | Business Owner, IT |
| G7 | Mức ưu tiên y tế là dữ liệu sẽ có người đánh giá và nhập | Bác sĩ / hội đồng chuyên môn, Business Owner |
| G8 | Bác sĩ chỉ bị ảnh hưởng gián tiếp, không cần thao tác hay xác nhận | Business Owner, đại diện bác sĩ |
| G9 | Phạm vi là một bệnh viện, một múi giờ (UTC+7) | Business Owner, IT |

**Mâu thuẫn giữa case study và hệ thống thật [Repo: HT-GAP-21]** (đề xuất quyết định chung theo G1):

1. Case study ghi Actors gồm Admin; hệ thống chỉ có patient và staff.
2. Case study ghi có "Đổi lịch" (và BR 5 "nhân viên có thể đổi lịch"); hệ thống không có.
3. Case study ghi có "Thông báo lịch khám" (và BR 4 "thông báo cho bác sĩ"); hệ thống không có thông báo, bác sĩ không đăng nhập.
4. Case study ghi BR 2 "không đặt hai lịch trùng giờ"; hệ thống không chặn, đã tái hiện được việc đặt 2 lịch trùng giờ (HT-GAP-03).
5. Case study ghi có "Quản lý bệnh nhân" và "Quản lý bác sĩ"; hệ thống chỉ đọc dữ liệu do seed nạp.
6. Case study ghi bệnh nhân xem metrics "lịch chờ xác nhận"; hệ thống không có chỉ số riêng này.

**Thông tin còn thiếu:**

7. "Rescheduling" trong tên chức năng gồm những gì: chỉ lấp slot từ danh sách chờ, hay cả dời lịch cho bệnh nhân bị ảnh hưởng khi bác sĩ đổi lịch / bệnh viện điều chỉnh kế hoạch?
8. Danh sách chờ hiện lưu ở đâu, ai đưa bệnh nhân vào, gồm những thông tin gì.
9. Tiêu chí "bệnh nhân phù hợp" và thứ tự ưu tiên (mức ưu tiên y tế, thời gian chờ, chuyên khoa / bác sĩ được nêu nhưng chưa định nghĩa).
10. Mức ưu tiên y tế lấy từ đâu, ai đánh giá (bảng `patients` không có dữ liệu y tế, HT-ENT-01).
11. Bệnh nhân trong danh sách chờ có tài khoản không (hệ thống không có đăng ký tài khoản).
12. Hủy lịch đã xác nhận có kích hoạt đề xuất không (HT-GAP-19).
13. Slot bị staff chặn rồi mở lại có kích hoạt không, khi dữ liệu không phân biệt "có lịch" và "bị chặn".
14. Thời gian bệnh nhân được phép phản hồi (X phút) và số lượt đề xuất tối đa cho một slot.
15. Hình thức khám (trực tiếp / online) khi đề xuất slot.
16. Ai cần được thông báo, qua kênh nào.
17. Múi giờ dùng để tính "còn bao lâu tới giờ khám" (hệ thống đang chạy UTC, HT-GAP-23).
18. Số liệu hiện tại để đặt Success Criteria.

## 4. Human Checkpoint

Người review: **agent reviewer độc lập (AI), thay cho Human theo yêu cầu của người làm bài**. Human cần đọc lại và xác nhận.

| Câu hỏi | Kết luận | Nhận xét |
|---|---|---|
| Business Context đã phản ánh đúng bài toán chưa? | Đạt có điều kiện | Đúng nguồn, nhưng bản đầu bỏ qua vế Rescheduling (bệnh nhân có lịch bị ảnh hưởng khi bác sĩ / bệnh viện đổi lịch). Đã bổ sung vào Business Problem, In Scope và câu hỏi 7. |
| Có thông tin nghiệp vụ quan trọng nào AI bỏ sót không? | Đạt có điều kiện | Không có mã bị bịa hay trích sai. Bỏ sót: không có dữ liệu ưu tiên y tế, không có đăng ký tài khoản, slot `booked` không phân biệt có lịch / bị chặn, không có audit, HT-GAP-10, HT-GAP-19. Đã bổ sung vào 1.3 và mục 3. |
| Có giả định nào cần xác nhận với stakeholder? | Chưa đạt → đã sửa | Bản đầu không có mục Giả định. Đã thêm G1 đến G9 kèm stakeholder xác nhận. |
| Canvas đã đủ để chuyển sang Requirement Clarification chưa? | Đạt có điều kiện | Được chuyển sang Bước 2 sau khi hoàn thành 6 chỉnh sửa bắt buộc (đã thực hiện). |

**Kết luận: Duyệt có điều kiện. 6 chỉnh sửa bắt buộc đã được áp dụng.**
