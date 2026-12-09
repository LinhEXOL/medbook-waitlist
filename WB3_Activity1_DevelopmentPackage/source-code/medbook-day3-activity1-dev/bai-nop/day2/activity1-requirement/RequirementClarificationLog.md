# Output 2: Requirement Clarification Log

**Trạng thái trả lời**
- `Answered`: có câu trả lời ngay trong đề bài.
- `Decided`: đã chốt ở mức workshop; cột ghi chú nêu nguồn hoặc đánh đổi.

> Các quyết định chốt ở mức workshop. Chưa có stakeholder bệnh viện thật xác nhận.

**Tổng:** 28 câu: 2 Answered, 26 Decided, 0 Open.

## 1. Danh sách câu hỏi

| ID | Category | Thông tin còn thiếu | Câu hỏi cần làm rõ | Lý do cần làm rõ | Stakeholder | Câu trả lời / Quyết định | Status | Ghi chú / giả định |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Q-01 | Business Rule | Thứ tự chọn bệnh nhân | Nhiều bệnh nhân cùng phù hợp thì ưu tiên theo tiêu chí nào? | Quyết định ai được khám trước | Medical Staff | Theo mức độ khẩn cấp, sau đó theo thời gian đăng ký | Answered | [WB2] dòng mẫu Q1 |
| Q-02 | Business Rule, Data | Mức ưu tiên y tế | Có mấy mức, ai gán, căn cứ nào, có được đổi không? | Ảnh hưởng an toàn người bệnh và công bằng; hệ thống chưa có dữ liệu y tế [HT-ENT-01] | Medical Staff, lãnh đạo chuyên môn | 3 mức urgent > high > normal. Nhân viên gán theo chỉ định của bác sĩ/chuyên môn và được cập nhật khi tình trạng thay đổi | Decided | [HD-B5], bổ sung căn cứ gán. Cần chuyên môn y tế duyệt khi chạy thật |
| Q-03 | Business Rule | Hòa tuyệt đối | Cùng mức khẩn cấp và cùng thời gian đăng ký thì chọn ai? | Kết quả phải xác định, kiểm thử được | Medical Staff | Theo id lượt chờ tăng dần | Decided | [HD-B5] |
| Q-04 | Business Rule | Cách dùng chuyên khoa/bác sĩ | Phù hợp chuyên khoa/bác sĩ là điều kiện lọc hay chỉ là tiêu chí xếp hạng? | Đổi hẳn tập ứng viên | Medical Staff | Điều kiện lọc: đúng chuyên khoa; nếu đã chọn bác sĩ thì phải đúng bác sĩ | Decided | [HD-B5] |
| Q-05 | Business Rule | Giá trị X | Bệnh nhân có bao nhiêu phút để phản hồi? | Ngắn quá thì mất lượt, dài quá thì slot bỏ trống | Medical Staff, Patient | 15 phút, cấu hình được khi triển khai | Decided | [HD-B5] |
| Q-06 | Process | Mốc tính X | X tính từ lúc tạo, gửi hay đọc đề xuất? Thông báo gửi lỗi hoặc gửi ban đêm thì sao? Chuyển người được trễ tối đa bao lâu? | Bệnh nhân có thể mất lượt mà chưa hề biết có đề xuất | Medical Staff, Patient | Tính từ lúc đề xuất được tạo và hiển thị trong ứng dụng; không tạo được đề xuất thì không tính giờ. Chuyển người trễ tối đa 60 giây sau hạn. MVP không giới hạn khung giờ gửi | Decided | Rủi ro gửi ban đêm được chấp nhận vì người hết hạn vẫn giữ vị trí chờ (Q-12) |
| Q-07 | Business Rule | Sự kiện kích hoạt | Sự kiện nào làm slot được coi là "trở nên khả dụng"? | Xác định phạm vi tính năng | Medical Staff | Hủy lịch (`booked` hoặc `confirmed`) hoặc nhân viên đổi slot từ `booked` sang `available`. Slot mới tạo, hoặc slot vốn đã `available`, không kích hoạt | Decided | [HD-B5], làm rõ hủy lịch `confirmed` (HT-GAP-19) |
| Q-08 | Process | Cách vào danh sách chờ | Bệnh nhân tự đăng ký, nhân viên thêm hộ, hay cả hai? | Quyết định US-01 và US-11 cái nào thuộc MVP | Medical Staff, Patient | MVP: nhân viên thêm bệnh nhân. Tự đăng ký (US-01) làm sau | Decided | [HD-B5] |
| Q-09 | Business Rule | Giữ chỗ khi chờ | Trong lúc chờ phản hồi, người khác có đặt trực tiếp slot đó được không? | Không giữ thì đề xuất có thể vô hiệu; giữ thì slot bị khóa tới X phút mỗi lượt. Slot hiện chỉ có 2 trạng thái | Medical Staff, lãnh đạo | Không giữ slot. Đề xuất là lời mời: slot vẫn `available` và đặt trực tiếp được, ai hoàn tất trước thì có lịch | Decided | Giữ đúng BR-E08 và không sửa API cũ. Đánh đổi: bệnh nhân ưu tiên có thể mất slot |
| Q-10 | Business Rule | Trạng thái lịch sau khi nhận | Lịch tạo từ đề xuất là `booked` hay `confirmed`? | Ảnh hưởng luồng xác nhận | Medical Staff | `booked`, nhân viên xác nhận sau | Answered | Theo BR-E08 và BR-E10 [WB2] |
| Q-11 | Business Rule | Sau khi từ chối | Bệnh nhân còn ở danh sách không, giữ vị trí không, có được đề xuất lại slot đó không? | Công bằng, tránh lặp vô hạn | Medical Staff | Vẫn ở danh sách, giữ nguyên thời gian đăng ký, không đề xuất lại đúng slot đó. Người vừa hủy lịch của slot cũng không được đề xuất lại slot đó | Decided | [HD-B5], bổ sung vị trí chờ và R-16 |
| Q-12 | Business Rule | Sau khi hết hạn | Người không phản hồi có được đề xuất lại chính slot đó không? Nhiều lần không phản hồi thì sao? | [HD-B5] chỉ nói về từ chối; nếu cho lại thì có thể lặp mãi một người | Medical Staff | Như từ chối: vẫn ở danh sách, giữ vị trí, không đề xuất lại đúng slot đó; MVP không phạt người không phản hồi | Decided | Tránh vòng lặp một người |
| Q-13 | Business Rule | Ứng viên trùng giờ | Ứng viên đã có lịch trùng giờ thì bỏ qua hay vẫn hỏi? | Quy tắc cấm trùng giờ có trong đề nhưng hệ thống không thực thi [HT-GAP-03] | Medical Staff | Bỏ qua, xét người kế tiếp; kiểm tra lại lúc chấp nhận | Decided | [HD-B5], BR-E02 |
| Q-14 | Business Rule | Nhiều slot cùng trống | Một bệnh nhân có thể giữ nhiều đề xuất cùng lúc không? Slot nào xử lý trước? | Một người có thể chặn nhiều slot | Medical Staff | Mỗi bệnh nhân tối đa một đề xuất còn hiệu lực; slot trống trước xử lý trước; người đang có đề xuất bị bỏ qua cho slot khác | Decided | Một người không chặn nhiều slot |
| Q-15 | Business Rule | Lịch cũ của người nhận | Bệnh nhân đã có lịch muộn hơn mà nhận slot sớm hơn thì lịch cũ có bị hủy không, ai hủy? | Không hủy thì chiếm 2 slot; tự hủy thì thành đổi lịch, đụng BR-E06 | Medical Staff, lãnh đạo | Giữ nguyên lịch cũ; hệ thống không tự hủy. Bệnh nhân tự hủy nếu muốn | Decided | Đúng BR-E06. Đánh đổi: có thể tạm chiếm 2 slot |
| Q-16 | Scope | Nghĩa của "Rescheduling" | Phiên bản này có gồm đổi lịch hẹn đã có không, hay chỉ lấp slot từ danh sách chờ? | Tên chức năng có, [YC] không có, hệ thống chưa có đổi lịch | Lãnh đạo, Medical Staff | MVP chỉ lấp lại slot trống từ danh sách chờ; không đổi lịch hẹn đã có | Decided | US-08, US-16 là Won't; cần báo rõ với lãnh đạo |
| Q-17 | Notification | Kênh thông báo | Thông báo qua kênh nào? | Quyết định bệnh nhân có kịp phản hồi không | Patient, Medical Staff | Trong ứng dụng, không SMS/email | Decided | [HD-B5]. Rủi ro R-13 |
| Q-18 | Notification | "Tất cả các bên" | Gồm những ai, sự kiện nào, bác sĩ nhận bằng cách nào khi không đăng nhập? | [YC] yêu cầu thông báo đầy đủ | Doctor, Medical Staff | Bệnh nhân: có đề xuất, kết quả. Nhân viên: tiến trình đề xuất, hết ứng viên. Bác sĩ: nhân viên báo ngoài hệ thống như hiện nay | Decided | US-17 là Won't, BR-E04 chưa được hệ thống đáp ứng |
| Q-19 | Business Rule | Slot sát giờ khám | Còn bao lâu tới giờ khám thì ngừng đề xuất? Hạn phản hồi có được vượt giờ khám không? | Bệnh nhân không kịp đến | Medical Staff, Doctor | Không tạo đề xuất nếu còn dưới 30 phút tới giờ khám. Với X = 15 phút, hạn phản hồi luôn trước giờ khám | Decided | [HD-B5]. Nếu cấu hình X từ 30 phút trở lên phải xem lại |
| Q-20 | Exception | Hết ứng viên | Không còn ai phù hợp thì slot và nhân viên xử lý thế nào? | Tránh slot bị bỏ quên | Medical Staff | Slot giữ `available` bình thường, nhân viên được báo (US-14) | Decided | [HD-B5], bổ sung báo nhân viên |
| Q-21 | Process | Vai trò con người | Nhân viên có phải duyệt trước khi gửi đề xuất, có được dừng hoặc chỉ định thủ công không? | Ưu tiên y tế ảnh hưởng an toàn; cần người chịu trách nhiệm | Medical Staff, lãnh đạo | Không cần duyệt trước khi gửi. Nhân viên giám sát (US-13) và dừng bằng chức năng chặn giờ sẵn có; không chỉ định thủ công. Nếu giờ của slot bị sửa thì đề xuất đang chờ không chấp nhận được | Decided | Dùng lại HT-BR-16 |
| Q-22 | Privacy, Security | Quyền xem và lưu vết | Ai xem được mức ưu tiên và danh sách chờ? Bệnh nhân có thấy thứ hạng không? Lưu vết gì, bao lâu? | Mức ưu tiên là dữ liệu sức khỏe; hệ thống chưa có audit | Lãnh đạo, pháp chế/bảo mật | Nhân viên xem danh sách và mức ưu tiên; bệnh nhân chỉ xem lượt của mình, không thấy thứ hạng hay mức ưu tiên. Nội dung đề xuất không chứa mức ưu tiên. Lưu vết ai gán/đổi mức và mọi phản hồi | Decided | Thời hạn lưu: suốt thời gian thử nghiệm; chạy thật phải hỏi pháp chế |
| Q-23 | Success | Chỉ tiêu | Số liệu nền và ngưỡng mục tiêu là gì? | Không có thì không kết luận được thành công | Lãnh đạo | Ngưỡng thử nghiệm tại `BusinessProblem.md` mục 6, rà lại sau 4 tuần đo | Decided | Chưa có số liệu nền |
| Q-24 | Actor | Vai trò Admin, Doctor | Đề nêu Admin và Doctor nhưng BR-E12 nói chỉ 2 vai trò. Có bổ sung không? | Quyết định US-17, US-18 | Lãnh đạo | Không thêm vai trò, giữ 2 vai trò theo BR-E12 | Decided | US-17, US-18 là Won't |
| Q-25 | Data | Múi giờ | Giờ slot hiểu theo múi giờ nào? | Máy chủ UTC, lệch 7 giờ sẽ làm sai Q-05, Q-19 [HT-GAP-23] | Medical Staff, IT | Asia/Ho_Chi_Minh (UTC+7) cho mọi phép so giờ khám | Decided | Xử lý HT-GAP-23 |
| Q-26 | Data | Dữ liệu danh sách chờ | Danh sách hiện lưu ở đâu, có chuyển vào không? Trường nào bắt buộc, có hạn hiệu lực không? | MedBook chưa có bảng danh sách chờ | Medical Staff | Danh sách mới trong MedBook, nhân viên nhập lại danh sách cũ. Bắt buộc: bệnh nhân, chuyên khoa, mức ưu tiên; bác sĩ tùy chọn; thời gian đăng ký tự ghi; MVP không có hạn hiệu lực. Lượt thiếu dữ liệu bị bỏ qua | Decided | Không chuyển dữ liệu tự động |
| Q-27 | Data | Hình thức khám | Đề xuất là trực tiếp hay online, ai chọn? | Lịch hẹn cần `type`, slot thì không có | Medical Staff, Patient | Bệnh nhân chọn trực tiếp hoặc online lúc chấp nhận; mặc định trực tiếp | Decided | Theo HT-BR-06 |
| Q-28 | Business Rule | Kết thúc lượt chờ | Sau khi nhận slot hoặc tự đặt được lịch, lượt chờ có kết thúc không? | Tránh tiếp tục đề xuất cho người đã có lịch | Medical Staff | Kết thúc khi chấp nhận đề xuất thành công. Tự đặt lịch khác không tự kết thúc lượt chờ; nhân viên hoặc bệnh nhân gỡ (US-03) | Decided | MVP: xem R-26 |

## 2. Ba câu hỏi quan trọng nhất

1. **Q-09** Giữ slot khi chờ phản hồi: chốt **không giữ**, vì BR-E08 yêu cầu slot về `available` và không được sửa API cũ.
2. **Q-15 + Q-16** Phạm vi đổi lịch: chốt MVP **chỉ làm danh sách chờ**, lịch cũ giữ nguyên.
3. **Q-02** Mức ưu tiên y tế: chốt **3 mức, nhân viên gán theo chỉ định chuyên môn**; vẫn cần chuyên môn y tế duyệt khi chạy thật.

## 3. Human checkpoint

- [x] Đã rà soát: 28 câu phủ đủ 11 khía cạnh đề gợi ý
- [x] Đã chốt 26 câu, gồm 11 câu lấy giá trị từ [HD-B5]
- [x] Đã xác định stakeholder cho từng câu. Chưa phỏng vấn thật; chốt ở mức workshop
- [x] Đồng ý chuyển sang xây dựng User Stories
