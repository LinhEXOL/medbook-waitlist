# Bước 6: Prioritization (MoSCoW)

Chức năng: **Dynamic Appointment Rescheduling & Waiting List Management** (MedBook)

Đầu vào: Requirement Package đã review ở Bước 5 (`BusinessProblem.md`, `BusinessRules.md`, `UserStories.md`, `AcceptanceCriteria.md`, `RequirementReview.md`).

Tiêu chí AI dùng để đề xuất: Business Value; mức cần thiết với luồng nghiệp vụ chính; phụ thuộc giữa các story; rủi ro nếu không triển khai; khả năng tận dụng API / Service hiện có; độ phức tạp ước tính.

**AI chỉ đề xuất, không quyết định.** Cột "Human quyết định" do Human điền. Cột "Cần Human xem xét" nêu chỗ AI không tự đánh giá được.

## Prioritized Backlog

| User Story | AI đề xuất | Human quyết định | Lý do (AI) | Độ phức tạp (ước tính) | Cần Human xem xét |
|---|---|---|---|---|---|
| US-01 Staff thêm bệnh nhân vào danh sách chờ | Must | Must | Không có danh sách chờ thì không có ứng viên; mọi story khác phụ thuộc. Human: đồng ý; số mức ưu tiên lưu dạng tham số để đổi khi Q5 được xác nhận. | Thấp | Thang ưu tiên 3 mức còn chờ bác sĩ xác nhận (Q5) |
| US-02 Staff xem danh sách chờ | Must | Must | Staff cần thấy dữ liệu để vận hành và kiểm tra kết quả; tận dụng mẫu danh sách hiện có. | Thấp | |
| US-03 Staff sửa mức ưu tiên | Should | Should | Quan trọng cho công bằng khi tình trạng bệnh thay đổi, nhưng v1 có thể hủy mục chờ và tạo lại. Human: đồng ý. Chấp nhận tạm "hủy rồi tạo lại" cho MVP (lần gán mức khi tạo vẫn được lưu theo BR-36, mục cũ còn ở trạng thái đã hủy); nhược điểm là mất thời điểm vào danh sách (tiêu chí 4, BR-19). Làm ngay sau MVP, sau khi Q5 được xác nhận. | Thấp | Có chấp nhận tạm "hủy rồi tạo lại" không, khi mỗi lần sửa cần lưu lịch sử (R-07) |
| US-04 Staff hủy mục chờ | Should | Must | Giảm đề xuất vô ích; không chặn luồng chính vì mục chờ tự hết hạn theo "đến ngày" (BR-28). Human: nâng Must. Quyết định R-12 (BR-38) là staff thấy cảnh báo bệnh nhân đã có lịch cùng chuyên khoa và **staff quyết định hủy**: thiếu US-04 thì cảnh báo không có hành động đi kèm, bệnh nhân vẫn nhận đề xuất tới 30 ngày, có thể giữ hai lịch cho một nhu cầu và chiếm slot của người khác. US-03 cũng dựa vào US-04 cho cách tạm "hủy rồi tạo lại". Độ phức tạp thấp. | Thấp | |
| US-05 Tự chọn bệnh nhân và gửi đề xuất | Must | Must | Giá trị cốt lõi của chức năng; trực tiếp đáp ứng Business Goal "tự động xác định bệnh nhân phù hợp". Human: đồng ý; thiết kế xếp hạng và ngưỡng không cố định giá trị (điều kiện 3 của Bước 5) cho tới khi Q4, Q15 được xác nhận. | Cao | Thứ tự xếp hạng (Q4) và ngưỡng 3 giờ (Q15) chưa xác nhận |
| US-06 Tự mời người kế tiếp khi từ chối / hết hạn | Must | Must | Không có thì slot bị giữ và quay lại cách làm thủ công. Human: đồng ý; 30 phút là tham số cấu hình (BR-21), mốc 1 phút là yêu cầu đã chốt (BR-23). | Cao | Hạn 30 phút và mốc xử lý 1 phút (Q13, Q34) |
| US-07 Staff xem danh sách đề xuất theo trạng thái | Must | Must | Là kênh thông báo duy nhất cho staff (BR-29); không có thì slot không lấp được mà không ai biết. | Trung bình | |
| US-08 Staff thu hồi đề xuất | Should | Must | Cần khi lịch bác sĩ thay đổi giữa chừng; có cách xử lý tạm là chờ hết hạn. Human: nâng Must. Theo R-02 (BR-34) slot đang giữ **chỉ** được giải phóng qua Thu hồi và giao diện ẩn sửa / chặn / mở cho slot đó; thiếu US-08 thì khi bác sĩ nghỉ đột xuất staff không có cách hợp lệ nào lấy lại slot, phải chờ tới khoảng 155 phút (5 lượt × 30 phút + 1 phút mỗi lượt, R-09) trong khi bệnh nhân vẫn chấp nhận được một giờ bác sĩ không làm việc. Cách tạm "chờ hết hạn" không còn đúng sau R-02. AC đã có: AC-11.6, AC-11.12. | Trung bình | Theo R-02, thu hồi là cách duy nhất giải phóng slot đang giữ: có nên nâng lên Must không |
| US-09 Đưa bệnh nhân bị ảnh hưởng vào danh sách chờ với cờ ưu tiên | Should | Must | Phủ vế Rescheduling, nhưng vẫn làm được tạm bằng US-01 với mức ưu tiên cao. Human: nâng Must. Q1 (Business Owner) đưa vế Rescheduling vào v1 và US-09 là story duy nhất phủ vế này. Cách tạm bằng US-01 không còn dùng được: hủy qua chức năng cũ kích hoạt BR-17 nên hệ thống mời bệnh nhân khác vào chính slot bác sĩ không làm việc (R-01); chỉ chức năng "Hủy do bác sĩ / bệnh viện" (BR-33) chuyển slot sang chặn giờ. Ngoài ra mức ưu tiên là dữ liệu y tế, nâng mức để thay cờ là sai dữ liệu và trái R-07 (cờ không gán tay, BR-36). AC đã có: AC-09.1..09.5. | Trung bình | Q1 đưa vế Rescheduling vào v1; giá trị nghiệp vụ của cờ so với mức ưu tiên do Human đánh giá |
| US-10 Bệnh nhân xem đề xuất | Must | Must | Không thấy đề xuất thì không phản hồi được; là kênh thông báo duy nhất cho bệnh nhân. | Thấp | |
| US-11 Bệnh nhân chấp nhận đề xuất | Must | Must | Hoàn tất mục tiêu: slot trống thành lịch khám; tận dụng logic tạo lịch hiện có. | Cao | |
| US-12 Bệnh nhân từ chối đề xuất | Must | Must | Không có thì luồng chỉ dựa vào hết hạn, chậm 30 phút mỗi lượt. | Thấp | |
| US-13 Bệnh nhân xem trạng thái mục chờ | Could | Could | Tăng minh bạch, không ảnh hưởng luồng chính. | Thấp | |
| US-14 Bệnh nhân tự hủy mục chờ | Could | Could | Staff có thể hủy thay (US-04). Human: đồng ý, vì US-04 đã lên Must. | Thấp | |
| US-17 Slot không lấp được trả về đặt lịch thường | Must | Must | Không có thì slot bị bỏ trống khi hết ứng viên; trái Business Goal "tăng tỷ lệ sử dụng lịch". | Thấp | |
| US-18 Phân biệt slot đang giữ với slot chặn giờ | Should | Must | Tránh staff xử lý nhầm; rủi ro tăng khi R-02 chưa chặn hẳn thao tác sửa slot cũ. Human: nâng Must. Quyết định R-02 (BR-34) dựa trên nhãn "đang giữ cho đề xuất" để ẩn sửa / chặn / mở; không có nhãn thì staff không phân biệt được slot giữ chỗ với slot chặn giờ (cùng hình dạng dữ liệu), có thể bấm "Chặn giờ" lên slot đang giữ (slot vẫn `booked`, không lịch, đúng giờ nên bệnh nhân vẫn chấp nhận được) và không biết slot nào cần Thu hồi (US-08). | Thấp | Có nên Must vì liên quan an toàn dữ liệu (R-02) không |
| US-19 Bệnh nhân xem kết quả đề xuất | Could | Could | Hữu ích nhưng bệnh nhân vẫn thấy lịch mới trong "Lịch của tôi". | Thấp | |
| US-15 [BỎ] Bác sĩ nhận thông báo | Won't (Current Release) | Won't (Current Release) | Bác sĩ không đăng nhập (BR-12); ngoài phạm vi v1 (Q21). | | |
| US-16 [BỎ] Admin cấu hình tham số | Won't (Current Release) | Won't (Current Release) | Không có vai trò Admin (BR-12); tham số cấu hình bằng biến môi trường (Q13). | | |

**Must Have cho MVP:** US-01, US-02, US-04, US-05, US-06, US-07, US-08, US-09, US-10, US-11, US-12, US-17, US-18 (13 story). Should: US-03. Could: US-13, US-14, US-19. Won't (Current Release): US-15, US-16.

## Câu hỏi thảo luận

1. AI và Human có lựa chọn mức ưu tiên khác nhau không?
2. Nếu có, nguyên nhân khác biệt là gì?
3. Quyết định ưu tiên nào phụ thuộc vào giá trị nghiệp vụ mà AI khó tự xác định?
4. Có User Story nào AI đánh giá cao nhưng nhóm cho rằng chưa nên triển khai không?

**Trả lời của Human:**

1. **Có.** Khác ở 4 story: US-04, US-08, US-09, US-18, cả 4 đều từ Should lên Must. Không story nào bị hạ mức. 13 story còn lại giữ nguyên đề xuất của AI.
2. **Nguyên nhân:** AI đánh giá từng story theo "có cách xử lý tạm hay không" (chờ hết hạn, dùng US-01 với mức cao, hủy mục chờ tự hết hạn), nhưng các cách tạm đó dựa trên requirement trước Bước 5. Các quyết định ở Bước 5 đã loại bỏ cách tạm: R-02 / BR-34 biến Thu hồi thành cách duy nhất giải phóng slot đang giữ (US-08) và cần nhãn để ẩn thao tác cũ (US-18); R-01 / BR-33 cho thấy hủy qua chức năng cũ sẽ mời người khác vào slot bác sĩ nghỉ (US-09); R-12 / BR-38 giao cho staff quyết định hủy mục chờ (US-04). Nói cách khác, AI xếp hạng story riêng lẻ, còn Human xếp hạng theo các quyết định đã chốt và các phụ thuộc giữa chúng.
3. **Phụ thuộc giá trị nghiệp vụ AI khó tự xác định:** (a) US-09 và cờ "bị ảnh hưởng": bệnh viện có cam kết xếp lại giờ cho bệnh nhân bị hủy do phía bệnh viện không là cam kết dịch vụ của Business Owner (Q1), không suy ra từ dữ liệu; (b) US-03: chấp nhận mất thời điểm vào danh sách khi "hủy rồi tạo lại" là đánh đổi công bằng do bác sĩ / Medical Staff chịu trách nhiệm, còn phụ thuộc Q5 chưa xác nhận; (c) US-13, US-19: mức minh bạch cần có cho bệnh nhân (giảm cuộc gọi hỏi thăm) chỉ đo được khi có số liệu nền, mà Q27 còn Open.
4. **Không có story nào AI đề xuất Must mà nhóm cho là chưa nên triển khai.** Story AI đánh giá cao nhất về độ phức tạp là US-05, US-06, US-11 (Cao) vẫn là Must vì là luồng đầu cuối tối thiểu; điều nhóm hoãn là **giá trị tham số**, không phải story: thứ tự xếp hạng Q4, mức ưu tiên Q5, bộ 30 phút / 3 giờ / 5 lượt (Q13, Q15) chưa chốt nên thiết kế phải để cấu hình được và chưa viết test cho các AC phụ thuộc. Gần nhất với câu hỏi là US-03: AI xếp Should, nhóm đồng ý không đưa vào MVP dù có giá trị công bằng, vì Q5 chưa xác nhận và có cách tạm.

## Human Checkpoint

Người review: **agent đóng vai Human (AI), thay cho người làm bài; người làm bài cần xác nhận lại**. Vai trò đóng: trưởng nhóm, Product Owner, người quyết định ưu tiên.

Số story Human quyết định khác AI: **4 / 19** (US-04, US-08, US-09, US-18; đều Should lên Must). Story AI đánh dấu "Cần Human xem xét" đã có quyết định: US-01, US-05, US-06 (giữ Must, tham số để cấu hình), US-03 (giữ Should, chấp nhận "hủy rồi tạo lại"), US-08, US-09, US-18 (lên Must).

Kết luận: **Phê duyệt backlog MVP 13 Must** (US-01, 02, 04, 05, 06, 07, 08, 09, 10, 11, 12, 17, 18) làm phạm vi cho Activity 2. Điều kiện: (1) người làm bài xác nhận 4 quyết định nâng mức; (2) Q4, Q5, Q13, Q15 được stakeholder xác nhận trước khi viết test cho AC phụ thuộc; (3) bổ sung AC cho các story Must chưa có AC riêng (US-01, 02, 04, 07, 10, 12, 17, 18) trước khi lập task; (4) nếu thời gian MVP không đủ, ứng viên hạ mức đầu tiên là US-04 (staff vẫn có thể chờ mục chờ hết hạn, chấp nhận rủi ro R-12), không hạ US-08, US-09, US-18 vì gắn với an toàn dữ liệu slot.
