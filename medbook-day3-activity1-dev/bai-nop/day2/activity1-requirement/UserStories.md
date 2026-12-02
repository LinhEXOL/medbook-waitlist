# Bước 3: User Story Backlog

Chức năng: **Dynamic Appointment Rescheduling & Waiting List Management** (MedBook)

Đầu vào: `BusinessProblem.md` và `BusinessRules.md` (Clarification Log Q1 đến Q30, Business Rules BR-13 đến BR-32) đã qua Human Checkpoint.

Quy ước:
- Mỗi story một mục tiêu, cấu trúc **Là / Tôi muốn / Để**.
- Story dựa trên quy tắc **Cần xác nhận** (Assumed) được ghi rõ ở cột cuối.
- Cột Business Value có ghi **MVP** cho các story cần thiết để có luồng đầu cuối tối thiểu (đề xuất của AI, Human chốt ở Bước 6).

## Medical Staff

| ID | Actor | User Story | Business Value | Assumption / Open Question |
|---|---|---|---|---|
| US-01 | Medical Staff | **Là** nhân viên y tế, **tôi muốn** thêm một bệnh nhân vào danh sách chờ với chuyên khoa, bác sĩ mong muốn, khoảng ngày và mức ưu tiên, **để** hệ thống có dữ liệu tìm người khi có slot trống. | Đưa danh sách chờ đang nằm ngoài hệ thống vào hệ thống. **MVP.** | Mức ưu tiên 3 mức: Cần xác nhận (Q5, BR-16) |
| US-02 | Medical Staff | **Là** nhân viên y tế, **tôi muốn** xem danh sách chờ theo chuyên khoa / bác sĩ và trạng thái, **để** nắm được ai đang chờ và theo dõi tình hình. | Minh bạch vận hành, nền cho các thao tác quản lý. **MVP.** | Cập nhật theo R-12: cảnh báo bệnh nhân đã có lịch cùng chuyên khoa (BR-38) |
| US-03 | Medical Staff | **Là** nhân viên y tế, **tôi muốn** sửa mức ưu tiên y tế của một mục chờ theo chỉ định mới của bác sĩ, **để** thứ tự mời phản ánh đúng tình trạng bệnh nhân. | Công bằng theo nhu cầu y tế. | Cần xác nhận (Q5). Cập nhật theo R-07: mỗi lần sửa lưu lịch sử kèm lý do bắt buộc (BR-36) |
| US-04 | Medical Staff | **Là** nhân viên y tế, **tôi muốn** hủy một mục chờ khi bệnh nhân không còn nhu cầu, **để** hệ thống không mời người không cần khám. | Giảm đề xuất vô ích, slot được lấp nhanh hơn. | |
| US-05 | Medical Staff | **Là** nhân viên y tế, **tôi muốn** khi có slot trống hệ thống tự chọn bệnh nhân phù hợp nhất và gửi đề xuất, **để** tôi không phải rà danh sách và gọi điện từng người. | Giá trị cốt lõi: giảm thời gian điều phối, tăng tỷ lệ sử dụng lịch. **MVP.** | Thứ tự ưu tiên (Q4, BR-19), mức ưu tiên (Q5), ngưỡng 3 giờ (Q15, BR-21): Cần xác nhận |
| US-06 | Medical Staff | **Là** nhân viên y tế, **tôi muốn** hệ thống tự mời bệnh nhân kế tiếp khi người được mời từ chối hoặc hết hạn phản hồi, **để** slot không bị giữ hay bỏ trống. | Lấp slot liên tục, không cần can thiệp. **MVP.** | Hạn 30 phút: Cần xác nhận (Q13) |
| US-07 | Medical Staff | **Là** nhân viên y tế, **tôi muốn** xem danh sách đề xuất theo trạng thái (đang chờ, đã chấp nhận, từ chối, hết hạn, thu hồi, không lấp được), **để** biết slot nào đã lấp và slot nào cần tôi xử lý. | Nhân viên nắm kết quả điều phối; thay thế thông báo cho staff (BR-29). **MVP.** | |
| US-08 | Medical Staff | **Là** nhân viên y tế, **tôi muốn** thu hồi một đề xuất đang chờ, **để** dùng slot đó cho việc khác khi lịch bác sĩ thay đổi. | Nhân viên vẫn kiểm soát được ngoại lệ. | |
| US-17 | Medical Staff | **Là** nhân viên y tế, **tôi muốn** slot không lấp được qua danh sách chờ (không còn ứng viên phù hợp hoặc đã hết số lượt mời) được trả lại cho đặt lịch thường, **để** slot không bị giữ chỗ vô ích. | Slot vẫn được sử dụng dù danh sách chờ không lấp được (Q22, Q28, BR-26). **MVP.** | Dừng sớm khi slot còn dưới 3 giờ: Cần xác nhận (Q15) |
| US-18 | Medical Staff | **Là** nhân viên y tế, **tôi muốn** phân biệt được slot đang giữ cho đề xuất với slot đang chặn giờ trên lịch, **để** không xử lý nhầm slot đang chờ bệnh nhân phản hồi. | Tránh lệch trạng thái slot khi staff thao tác lịch (Q14, Q20, BR-22). | Cập nhật theo R-02: slot có nhãn không hiện thao tác sửa / chặn / mở, chỉ giải phóng qua Thu hồi (BR-34) |
| US-09 | Medical Staff | **Là** nhân viên y tế, **tôi muốn** đưa bệnh nhân có lịch bị hủy do bác sĩ / bệnh viện đổi lịch vào danh sách chờ với cờ "bị ảnh hưởng", **để** họ được xếp lại giờ trước người khác cùng mức ưu tiên. | Xử lý vế Rescheduling trong phạm vi v1 (BR-13); đây là story duy nhất phủ vế này nên cần cho MVP. **MVP.** | Phụ thuộc US-01 (dùng chung thao tác thêm mục chờ, chỉ thêm cờ). Thứ tự cờ "bị ảnh hưởng" sau mức ưu tiên y tế: Cần xác nhận (Q4). Cập nhật theo R-01, R-07: thực hiện qua chức năng "Hủy do bác sĩ / bệnh viện" (BR-33), không kích hoạt danh sách chờ cho slot đó; cờ không gán tay (BR-36); AC-09.1..09.5 |

## Patient

| ID | Actor | User Story | Business Value | Assumption / Open Question |
|---|---|---|---|---|
| US-10 | Patient | **Là** bệnh nhân, **tôi muốn** xem đề xuất lịch khám đang chờ phản hồi của mình, **để** biết mình được mời khám lúc nào và hạn trả lời. | Bệnh nhân biết có cơ hội khám sớm; đây là kênh thông báo duy nhất (BR-29). **MVP.** | |
| US-11 | Patient | **Là** bệnh nhân, **tôi muốn** chấp nhận đề xuất trong thời hạn và chọn hình thức khám, **để** có lịch khám sớm hơn mà không phải đặt lại từ đầu. | Hoàn tất mục tiêu: slot trống thành lịch khám. **MVP.** | Hạn 30 phút: Cần xác nhận (Q13) |
| US-12 | Patient | **Là** bệnh nhân, **tôi muốn** từ chối đề xuất không phù hợp mà vẫn giữ vị trí trong danh sách chờ, **để** chờ một khung giờ khác phù hợp hơn. | Công bằng, slot được nhường nhanh cho người khác. **MVP.** | |
| US-13 | Patient | **Là** bệnh nhân, **tôi muốn** xem trạng thái các mục chờ của mình, **để** biết yêu cầu chờ khám vẫn đang được xử lý. | Minh bạch, giảm cuộc gọi hỏi thăm. | Không hiện mức ưu tiên / vị trí (Q26, BR-31) |
| US-14 | Patient | **Là** bệnh nhân, **tôi muốn** tự hủy mục chờ của mình, **để** không nhận đề xuất khi tôi không còn nhu cầu. | Giảm đề xuất vô ích. | |
| US-19 | Patient | **Là** bệnh nhân, **tôi muốn** xem kết quả các đề xuất đã nhận (đã xếp lịch, hết hạn, đã thu hồi), **để** biết đề xuất nào không còn hiệu lực và lịch nào đã được xếp. | Bệnh nhân nắm kết quả mà không cần gọi hỏi nhân viên (Q21, BR-29). | |

## Doctor

Bác sĩ không đăng nhập hệ thống (BR-12) và v1 không có thông báo cho bác sĩ (BR-29, Q21). Story dưới đây đánh dấu [BỎ] khỏi backlog v1, giữ mã để truy vết; staff tiếp tục báo bác sĩ ngoài hệ thống (Q21).

| ID | Actor | User Story | Business Value | Assumption / Open Question |
|---|---|---|---|---|
| US-15 | Doctor | [BỎ] **Là** bác sĩ, **tôi muốn** biết khi một slot trong lịch của tôi được lấp lại, **để** chuẩn bị cho ca khám. | Đáp ứng BR-04. | Ngoài phạm vi v1 (Q21, BR-29): bỏ khỏi v1, xem lại ở phiên bản sau |

## System Administrator

Hệ thống không có vai trò Admin (BR-12, giả định G1). Tham số như hạn phản hồi được cấu hình bằng biến môi trường (Q13).

| ID | Actor | User Story | Business Value | Assumption / Open Question |
|---|---|---|---|---|
| US-16 | System Administrator | [BỎ] **Là** quản trị hệ thống, **tôi muốn** điều chỉnh hạn phản hồi đề xuất, **để** cân bằng cơ hội phản hồi của bệnh nhân và tốc độ lấp slot. | Linh hoạt vận hành. | Ngoài phạm vi v1: không có vai trò Admin (BR-12); Q13 đã chốt không làm màn hình cấu hình |

## Human Checkpoint

Người review: **agent đóng vai Human (AI), thay cho người làm bài; người làm bài cần xác nhận lại**. Vai trò đóng: trưởng nhóm BA, người phê duyệt.

- [x] Actor đã rõ ràng. Mỗi story có một actor; US-05, US-06, US-17 là hành vi tự động nhưng được viết từ góc nhìn Medical Staff, người hưởng lợi, nên chấp nhận được.
- [x] Nhu cầu không bị trộn với giải pháp kỹ thuật. Chỉ US-16 bản gốc có "trên giao diện", "cấu hình máy chủ": đã viết lại theo nhu cầu và đánh [BỎ]. Chi tiết giao dịch, khóa dòng, endpoint để ở AC / thiết kế.
- [x] Giá trị nghiệp vụ đã được thể hiện. Mọi story có cột Business Value gắn với pain point hoặc BR nguồn.
- [x] Không chứa Business Rule chưa được xác nhận. Không phát hiện rule bịa; mọi nội dung truy được về Q1..Q30 / BR-13..BR-32. Story phụ thuộc câu Assumed (Q4, Q5, Q13, Q15) đã đánh dấu: US-01, 03, 05, 06, 09, 11, 17. Sửa tham chiếu sai ở US-13 (BR-30 thành Q26, BR-31).
- [x] Có thể phát triển và kiểm thử độc lập. Đạt ở mức chấp nhận được: US-06, US-11, US-12, US-17 cần có đề xuất do US-05 tạo, US-09 dựa trên US-01; phụ thuộc dữ liệu kiểu này là tự nhiên, mỗi story vẫn kiểm thử riêng được bằng dữ liệu chuẩn bị sẵn. Đã ghi rõ phụ thuộc ở US-09.
- [x] Không trùng lặp với User Story khác. US-04 / US-14 cùng hành động hủy mục chờ nhưng khác actor và quyền (BR-27), giữ cả hai. US-02 (mục chờ) và US-07 (đề xuất) khác đối tượng. US-09 chồng một phần với US-01 nhưng có giá trị riêng (vế Rescheduling, cờ "bị ảnh hưởng"), giữ và ghi phụ thuộc.
- [x] Phù hợp với phạm vi của phiên bản hiện tại. US-15 (thông báo bác sĩ) và US-16 (Admin cấu hình) ngoài phạm vi v1 theo BR-12, Q13, Q21: đánh [BỎ], giữ mã để truy vết. Đã bổ sung story cho các quyết định chưa được phủ.
- [x] Phê duyệt User Story Backlog trước khi xây dựng AC (có điều kiện, xem kết luận).

Thay đổi đã thực hiện:

1. Thêm **US-17** (Medical Staff, MVP): trả slot không lấp được về đặt lịch thường. Phủ Q22, Q28, BR-26; bản gốc không story nào phủ, thiếu thì slot bị giữ chỗ vô thời hạn.
2. Thêm **US-18** (Medical Staff): phân biệt slot đang giữ cho đề xuất với slot chặn giờ. Phủ Q14, Q20, BR-22.
3. Thêm **US-19** (Patient): xem kết quả đề xuất đã nhận. Phủ phần "kết quả" cho bệnh nhân của Q21, BR-29 mà US-10 (chỉ đề xuất đang chờ) chưa phủ.
4. **US-09**: gắn nhãn **MVP** vì Q1 đưa vế Rescheduling vào v1 và đây là story duy nhất phủ vế này; ghi phụ thuộc US-01.
5. **US-05**: bổ sung tham chiếu Q5, BR-19, BR-21 ở cột Assumption.
6. **US-13**: sửa tham chiếu BR-30 (quy tắc hiển thị đề xuất) thành Q26, BR-31 (quyền xem mục chờ).
7. **US-15**: đánh [BỎ] khỏi v1 (Q21, BR-29), cập nhật ghi chú nhóm Doctor.
8. **US-16**: bỏ giải pháp kỹ thuật trong câu chữ, đánh [BỎ] (BR-12, Q13 không làm màn hình cấu hình).

Ghi chú chuyển sang Bước 4 (không cần story riêng, phải có trong AC): Q12 hủy mục chờ sau 3 lần không phản hồi (AC của US-06 / US-02); Q23 mục chờ hết hạn (AC của US-02, US-05); Q19 kiểm tra trùng giờ lúc chấp nhận (AC của US-11); Q6 lưu người sửa mức ưu tiên (AC của US-03); Q9, Q8 điều kiện và dữ liệu mục chờ (AC của US-01); Q10 danh sách sự kiện kích hoạt (AC của US-05).

MVP sau review: US-01, 02, 05, 06, 07, 09, 10, 11, 12, 17 (đề xuất, chốt ở Bước 6).

Kết luận: **Phê duyệt có điều kiện**. Điều kiện: (1) các story phụ thuộc câu Assumed (Q4, Q5, Q13, Q15) phải được stakeholder xác nhận trước khi chốt AC tương ứng; (2) người làm bài xác nhận lại các thay đổi trên, đặc biệt việc thêm US-17, US-18, US-19 và gắn MVP cho US-09.

Truy vết story → AC (cập nhật theo R-20, R-05): giữ nguyên các story, không gộp. US-05: AC-05.x; US-11: AC-11.x; US-06: AC-06.x; US-09: AC-09.x; US-10: AC-05.1 (một phần, phần hiển thị); US-12: AC-11.4, AC-06.1; US-17: AC-05.3, AC-05.5, AC-06.3, AC-06.6, AC-06.7; US-08: AC-11.6, AC-11.12 (một phần). Story MVP chưa có AC riêng: US-01, US-02, US-07, US-10, US-12, US-17; phải bổ sung AC trước khi lập task / viết test (điều kiện của Bước 5).
