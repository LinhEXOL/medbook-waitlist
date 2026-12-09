# Output 3: User Story Backlog

Nhóm theo 4 actor của đề. Doctor và System Administrator **chưa phải vai trò trong hệ thống** (BR-E12). Theo Q-24 không thêm vai trò, nên US-17 và US-18 chỉ ghi nhận nhu cầu.

> Các quyết định chốt ở mức workshop. Chưa có stakeholder bệnh viện thật xác nhận.

Phạm vi: `MVP` = cần cho luồng chính; `Sau MVP` = có ích nhưng luồng chính chạy được khi thiếu; `Ngoài phiên bản này` = Won't theo quyết định MoSCoW. Mức ưu tiên chính thức ở `PrioritizedBacklog.md`.

## Patient

| ID | Actor | User Story | Mục tiêu / Business Value | Phạm vi | Business Goal | Business Rule | Assumption / Open Question |
| --- | --- | --- | --- | --- | --- | --- | --- |
| US-01 | Patient | Là bệnh nhân, tôi muốn đăng ký vào danh sách chờ theo chuyên khoa hoặc bác sĩ mong muốn, để có cơ hội được khám khi có khung giờ trống | Bệnh nhân không phụ thuộc việc gọi điện | Sau MVP | BG-5 | BR-02 | Đã chốt: Q-08, Q-26 |
| US-02 | Patient | Là bệnh nhân, tôi muốn xem trạng thái lượt chờ của mình, để biết mình còn đang chờ hay không | Giảm bất định khi chờ | Sau MVP | BG-5 | BR-07 | Đã chốt: Q-22, Q-28 |
| US-03 | Patient | Là bệnh nhân, tôi muốn rời danh sách chờ khi không còn nhu cầu, để không nhận đề xuất không cần thiết | Không lãng phí lượt đề xuất | Sau MVP | BG-4, BG-5 | BR-02 | Đã chốt: Q-28 |
| US-04 | Patient | Là bệnh nhân, tôi muốn nhận được đề xuất khung giờ kèm bác sĩ, thời gian khám và hạn phản hồi, để kịp quyết định | Bệnh nhân biết có slot sớm hơn | MVP | BG-2, BG-5 | BR-04, BR-07, BR-20, BR-24 | Đã chốt: Q-05, Q-06, Q-17, Q-22, Q-27 |
| US-05 | Patient | Là bệnh nhân, tôi muốn chấp nhận đề xuất trong thời hạn, để có lịch khám ở khung giờ đó | Slot trống được lấp, bệnh nhân được khám | MVP | BG-4, BG-5 | BR-04, BR-06 | Đã chốt: Q-05, Q-09, Q-15, Q-27, Q-28 |
| US-06 | Patient | Là bệnh nhân, tôi muốn từ chối đề xuất không phù hợp, để khung giờ được chuyển cho người khác sớm | Không phải chờ hết X phút | MVP | BG-4 | BR-05 | Đã chốt: Q-11 |
| US-07 | Patient | Là bệnh nhân, tôi muốn được báo khi đề xuất của tôi không còn hiệu lực, để không hiểu nhầm là mình có lịch | Tránh bệnh nhân đến khám nhầm | Sau MVP | BG-5 | BR-07 | Đã chốt: Q-17, Q-18 |
| US-08 | Patient | Là bệnh nhân đã có lịch hẹn, tôi muốn chuyển sang khung giờ sớm hơn khi được đề xuất, để rút ngắn thời gian chờ | Rút ngắn thời gian chờ | Ngoài phiên bản này | BG-2, BG-5 | BR-E06 (mâu thuẫn), BR-19 | Đã chốt: Q-15, Q-16 |

## Medical Staff

| ID | Actor | User Story | Mục tiêu / Business Value | Phạm vi | Business Goal | Business Rule | Assumption / Open Question |
| --- | --- | --- | --- | --- | --- | --- | --- |
| US-09 | Medical Staff | Là nhân viên, tôi muốn bệnh nhân phù hợp nhất được tự động xác định và nhận đề xuất khi có khung giờ trống, để không phải rà soát và so sánh thủ công | Bỏ việc rà soát, giảm sai sót | MVP | BG-1, BG-2, BG-3 | BR-01, BR-02, BR-03 | Đã chốt: Q-02, Q-03, Q-04, Q-07, Q-09, Q-13, Q-14, Q-19, Q-20, Q-21 |
| US-10 | Medical Staff | Là nhân viên, tôi muốn khung giờ tự chuyển cho bệnh nhân kế tiếp khi người trước từ chối hoặc không phản hồi, để không phải gọi lần lượt từng người | Giảm thời gian điều phối | MVP | BG-3, BG-4 | BR-05 | Đã chốt: Q-05, Q-06, Q-11, Q-12, Q-20 |
| US-11 | Medical Staff | Là nhân viên, tôi muốn thêm bệnh nhân vào danh sách chờ kèm nhu cầu khám và mức ưu tiên y tế, để bệnh nhân được xét khi có khung giờ trống | Có dữ liệu để chọn ứng viên | MVP | BG-1 | BR-02 | Đã chốt: Q-02, Q-08, Q-26 |
| US-12 | Medical Staff | Là nhân viên, tôi muốn cập nhật mức ưu tiên y tế của bệnh nhân đang chờ, để thứ tự phản ánh đúng tình trạng hiện tại | Thứ tự chọn chính xác, an toàn | Sau MVP | BG-1 | BR-02, BR-03 | Đã chốt: Q-02 |
| US-13 | Medical Staff | Là nhân viên, tôi muốn theo dõi danh sách chờ và tiến trình đề xuất của từng khung giờ, để nắm tình hình và giải đáp bệnh nhân | Giữ khả năng giám sát của con người | MVP | BG-3 | BR-07 | Đã chốt: Q-21, Q-22 |
| US-14 | Medical Staff | Là nhân viên, tôi muốn được báo khi một khung giờ không còn ứng viên phù hợp, để xử lý thủ công kịp thời | Slot không bị bỏ quên | Sau MVP | BG-4 | BR-07 | Đã chốt: Q-18, Q-20 |
| US-15 | Medical Staff | Là nhân viên, tôi muốn xem kết quả lấp khung giờ trống, để đánh giá hiệu quả điều phối | Đo được Success Criteria | Sau MVP | BG-3, BG-4 | Không có | Đã chốt: Q-23 |
| US-16 | Medical Staff | Là nhân viên, tôi muốn đổi lịch hẹn của bệnh nhân sang khung giờ khác, để xử lý khi bác sĩ hoặc bệnh viện thay đổi lịch | Không phải hủy rồi đặt lại | Ngoài phiên bản này | BG-3 | BR-E05 (hệ thống chưa có) | Đã chốt: Q-16 |

## Doctor

| ID | Actor | User Story | Mục tiêu / Business Value | Phạm vi | Business Goal | Business Rule | Assumption / Open Question |
| --- | --- | --- | --- | --- | --- | --- | --- |
| US-17 | Doctor | Là bác sĩ, tôi muốn được biết khi khung giờ của mình có bệnh nhân mới, để chuẩn bị ca khám | Bác sĩ không bị bất ngờ | Ngoài phiên bản này | BG-5 | BR-07, BR-E04 | Đã chốt: Q-18, Q-24 |

## System Administrator

| ID | Actor | User Story | Mục tiêu / Business Value | Phạm vi | Business Goal | Business Rule | Assumption / Open Question |
| --- | --- | --- | --- | --- | --- | --- | --- |
| US-18 | System Administrator | Là quản trị viên, tôi muốn điều chỉnh thời hạn phản hồi X, để phù hợp với thực tế vận hành | Cân bằng tốc độ lấp slot và quyền lợi bệnh nhân | Ngoài phiên bản này | BG-3, BG-5 | BR-04 | Đã chốt: Q-05, Q-24 |

## Human checkpoint

- [x] Actor rõ ràng; US-17, US-18 ngoài phiên bản này
- [x] Nhu cầu không trộn giải pháp kỹ thuật; giá trị nghiệp vụ rõ
- [x] Không chứa Business Rule chưa xác nhận
- [x] Phát triển và kiểm thử độc lập được
- [x] Không trùng lặp trong MVP: giữ US-11 và US-05, US-01 làm sau, US-08 loại (R-14)
- [x] Phù hợp phạm vi phiên bản; phê duyệt trước khi dùng AC
