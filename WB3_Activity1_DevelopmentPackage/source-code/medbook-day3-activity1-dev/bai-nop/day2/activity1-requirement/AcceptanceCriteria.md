# Output 4: Acceptance Criteria (03 User Stories chính, kèm US-04 bổ sung)

**Ba story được chọn** vì cùng tạo thành luồng chính từ lúc slot trống đến lúc có người nhận: **US-09** (chọn ứng viên và gửi đề xuất), **US-05** (chấp nhận), **US-10** (chuyển người kế tiếp).

**Quy ước**
- S: slot đang xét. P1, P2, P3: bệnh nhân trong danh sách chờ theo thứ tự BR-03. X: thời hạn phản hồi, 15 phút (Q-05).
- "Đề xuất còn hiệu lực": đã gửi, chưa được chấp nhận hay từ chối, chưa quá X.
- Cột cuối ghi quyết định (Q) mà AC dựa vào, tra ở `RequirementClarificationLog.md`. "Không cần" nghĩa là chỉ dựa trên quy tắc có sẵn.

> Các quyết định chốt ở mức workshop. Chưa có stakeholder bệnh viện thật xác nhận.

## US-09: Tự động xác định bệnh nhân phù hợp và gửi đề xuất

| AC ID | Loại tình huống | Given | When | Then | Business Rule | Quyết định áp dụng |
| --- | --- | --- | --- | --- | --- | --- |
| AC-09.1 | Happy Path | S đang có lịch hẹn. P1 khẩn cấp hơn P2 nhưng đăng ký sau P2; cả hai phù hợp với S | Lịch hẹn của S bị hủy | Lịch cũ `cancelled`. Đúng một đề xuất cho S được tạo, gửi P1, có đủ bác sĩ, ngày giờ khám và hạn phản hồi. P2 không có đề xuất cho S | BR-01, BR-03, BR-04, BR-E08 | Q-02, Q-04, Q-07 |
| AC-09.2 | Alternative | P1 và P2 cùng mức khẩn cấp, cùng phù hợp; P1 đăng ký trước | Lịch hẹn của S bị hủy | Đề xuất được gửi cho P1 | BR-03 | Q-02, Q-07 |
| AC-09.3 | Alternative | S bị nhân viên chặn giờ, không có lịch hẹn; P1 phù hợp | Nhân viên mở lại S | Đúng một đề xuất cho S được gửi P1 | BR-01, BR-E11 | Q-07 |
| AC-09.4 | Conflict (trùng giờ) | P1 có lịch hoạt động trùng giờ S; P2 phù hợp và không trùng | S trở nên khả dụng | P1 không nhận đề xuất; P2 nhận đề xuất | BR-06, BR-E02 | Q-13 |
| AC-09.5 | Exception (không có ứng viên) | Danh sách chờ rỗng, hoặc không ai phù hợp chuyên khoa/bác sĩ với S | S trở nên khả dụng | Không đề xuất nào được tạo; S vẫn `available` và đặt trực tiếp được | BR-02, BR-E07 | Q-04, Q-20 |
| AC-09.6 | Decline | P1 đã từ chối đề xuất cho S; P2 phù hợp | Hệ thống chọn lại ứng viên cho S | P1 không được chọn lại cho S; P2 được chọn | BR-05 | Q-11 |
| AC-09.7 | Timeout | Đề xuất cho S đã gửi P1 và còn hiệu lực | Chưa hết X | Không bệnh nhân nào khác có đề xuất còn hiệu lực cho S. Khi quá X, đề xuất của P1 không còn hiệu lực | BR-04, BR-05 | Q-05, Q-06 |
| AC-09.8 | Slot không còn khả dụng | S vừa trống nhưng đã được đặt trực tiếp trước khi đề xuất được tạo | Hệ thống xử lý S | Không tạo đề xuất cho S; lịch vừa đặt không bị thay đổi | BR-E03, BR-E07 | Không cần |
| AC-09.9 | Exception (sát giờ) | Còn 29 phút tới giờ khám của S, hoặc giờ khám đã qua; P1 phù hợp | S trở nên khả dụng | Không tạo đề xuất cho S | BR-01 | Q-19, Q-25 |
| AC-09.10 | Invalid data | Lượt chờ của P1 thiếu mức ưu tiên hoặc thiếu chuyên khoa; P2 hợp lệ | S trở nên khả dụng | Việc thiếu dữ liệu của P1 không làm dừng xử lý S; P1 bị bỏ qua và P2 nhận đề xuất | BR-02, BR-26 | Q-26 |
| AC-09.11 | Exception (lỗi nội bộ) | Bước chọn ứng viên gặp lỗi | Bệnh nhân hoặc nhân viên hủy lịch của S | Việc hủy vẫn thành công như hiện tại: lịch `cancelled`, S `available` | BR-E08 | Không cần |
| AC-09.12 | Alternative (nhiều slot) | P1 đang có đề xuất còn hiệu lực cho slot khác; P1 và P2 đều phù hợp với S | S trở nên khả dụng | P1 không nhận thêm đề xuất; P2 nhận đề xuất cho S | BR-18 | Q-14 |
| AC-09.13 | Alternative (người vừa hủy) | P1 ở danh sách chờ và vừa hủy chính lịch của S; P2 phù hợp | Hệ thống chọn ứng viên cho S | P1 không được đề xuất S; P2 nhận đề xuất | BR-16 | Q-11 |

## US-05: Bệnh nhân chấp nhận đề xuất

| AC ID | Loại tình huống | Given | When | Then | Business Rule | Quyết định áp dụng |
| --- | --- | --- | --- | --- | --- | --- |
| AC-05.1 | Happy Path | P1 có đề xuất còn hiệu lực cho S, S chưa có lịch hoạt động, P1 không có lịch trùng giờ | P1 chấp nhận | Đúng một lịch hẹn `booked` của P1 ở S; S chuyển `booked`; lịch xuất hiện trong "Lịch của tôi", hình thức khám đúng lựa chọn của P1 (mặc định trực tiếp); đề xuất không dùng lại được; lượt chờ của P1 kết thúc | BR-04, BR-E08, BR-E10 | Q-27, Q-28 |
| AC-05.2 | Alternative | Như AC-05.1, còn 1 giây tới hạn | P1 chấp nhận và hệ thống nhận được trước hạn | Kết quả như AC-05.1 | BR-04 | Q-05, Q-06 |
| AC-05.3 | Alternative | P1 có lịch hoạt động khác **không** trùng giờ S | P1 chấp nhận | Lịch mới được tạo như AC-05.1. Lịch cũ giữ nguyên | BR-E02, BR-19 | Q-15 |
| AC-05.4 | Exception (sai chủ) | Đề xuất còn hiệu lực thuộc P1 | P2 gửi chấp nhận đề xuất đó | Từ chối vì không đủ quyền; không tạo lịch; đề xuất của P1 giữ nguyên hiệu lực | BR-E09 (áp dụng nguyên tắc chỉ thao tác dữ liệu của mình) | Không cần |
| AC-05.5 | Decline | P1 đã từ chối đề xuất cho S | P1 gửi chấp nhận chính đề xuất đó | Từ chối, báo đề xuất không còn hiệu lực; không tạo lịch cho P1 | BR-05 | Không cần |
| AC-05.6 | Timeout | Đề xuất của P1 đã quá X | P1 gửi chấp nhận | Từ chối, báo đề xuất đã hết hạn; không tạo lịch cho P1, kể cả khi S vẫn trống | BR-04, BR-05 | Q-05 |
| AC-05.7 | Slot không còn khả dụng | Đề xuất của P1 chưa quá X nhưng S đã có lịch hoạt động của người khác hoặc bị nhân viên chặn giờ | P1 chấp nhận | Từ chối, báo khung giờ không còn; không tạo lịch; lịch của người kia và trạng thái S không đổi | BR-06, BR-E03, BR-E07 | Q-09 |
| AC-05.8 | Conflict (trùng giờ) | Sau khi nhận đề xuất, P1 tự đặt lịch khác trùng giờ S | P1 chấp nhận đề xuất | Từ chối, báo trùng giờ; không tạo lịch ở S; lịch vừa đặt giữ nguyên | BR-06, BR-E02 | Không cần |
| AC-05.9 | Conflict (đồng thời) | Đề xuất còn hiệu lực cho S | Hai yêu cầu giành S đến gần như cùng lúc (P1 gửi hai lần, hoặc P1 chấp nhận và người khác đặt trực tiếp) | S có đúng một lịch hoạt động; yêu cầu còn lại nhận thông báo từ chối rõ ràng, không phải lỗi hệ thống | BR-E03, HT-BR-08 | Không cần |
| AC-05.10 | Invalid data | P1 đã đăng nhập | P1 gửi chấp nhận với mã đề xuất thiếu, sai định dạng hoặc không tồn tại; hoặc hình thức khám không thuộc `in_person` / `online`; hoặc nội dung gửi lên không đọc được | Từ chối bằng thông báo tiếng Việt, không lộ chi tiết kỹ thuật; không dữ liệu nào thay đổi | Quy ước thông báo lỗi (`context/boi-canh-chung/10-nguyen-tac-va-rang-buoc.md`) | Không cần |
| AC-05.11 | Exception (slot bị sửa giờ) | Đề xuất của P1 còn trong hạn; nhân viên đã sửa giờ của S | P1 chấp nhận | Từ chối, báo khung giờ đã thay đổi; không tạo lịch | BR-23 | Q-21 |

## US-04: Bệnh nhân xem đề xuất của mình

Bổ sung khi hiện thực T5: API-05 chỉ dùng được khi bệnh nhân thấy được đề xuất, nên làm kèm API-04 và khu "Đề xuất cho tôi" (phần tối thiểu của T7, T9). AC bám Blueprint API-04, CMP-13 và các quy tắc đã chốt, không thêm quy tắc mới.

| AC ID | Loại tình huống | Given | When | Then | Business Rule | Quyết định áp dụng |
| --- | --- | --- | --- | --- | --- | --- |
| AC-04.1 | Happy Path | P1 có đề xuất còn hiệu lực cho S | P1 mở ứng dụng | Đề xuất hiện ở đầu trang của P1, không phải tìm trong menu; có bác sĩ, chuyên khoa, phòng, ngày và giờ khám, hạn phản hồi theo giờ Việt Nam kèm thời gian còn lại, lựa chọn hình thức khám (mặc định trực tiếp) và nút Nhận. Giao diện tự hỏi lại định kỳ nên đề xuất mới hiện ra mà không phải tải lại trang | BR-04, BR-20, BR-25, BR-27 | Q-05, Q-17, Q-27 |
| AC-04.2 | Exception (dữ liệu nhạy cảm) | Như AC-04.1, lượt chờ của P1 có mức ưu tiên `urgent` | P1 xem đề xuất của mình | Không thấy mức ưu tiên, thứ hạng, mã lượt chờ hay bất kỳ thông tin nào của bệnh nhân khác | BR-24 | Q-22 |
| AC-04.3 | Exception (quyền) | Đề xuất còn hiệu lực thuộc P1; P2 không có đề xuất | P2 xem đề xuất của mình; nhân viên gọi chức năng xem đề xuất của bệnh nhân | P2 thấy danh sách rỗng, không thấy đề xuất của P1; nhân viên bị từ chối vì không đủ quyền | BR-E09, BR-E12 | Không cần |
| AC-04.4 | Alternative (không có, hoặc đã đóng) | (a) P1 không có đề xuất nào; (b) đề xuất của P1 đã quá X nhưng lượt quét chưa chạy; (c) P1 vừa chấp nhận đề xuất | P1 xem đề xuất của mình | (a) Báo "Chưa có đề xuất nào cho bạn". (b) Đề xuất hiện là "đã hết hạn", không còn nút Nhận. (c) Đề xuất hiện là "đã nhận" và cho biết lịch đã có trong "Lịch của tôi" | BR-04, BR-28 | Q-05, Q-28 |

## US-10: Tự chuyển sang bệnh nhân kế tiếp

| AC ID | Loại tình huống | Given | When | Then | Business Rule | Quyết định áp dụng |
| --- | --- | --- | --- | --- | --- | --- |
| AC-10.1 | Happy Path (Decline) | P1 có đề xuất còn hiệu lực cho S; P2 là người kế tiếp phù hợp | P1 từ chối | Đề xuất của P1 đóng ở trạng thái từ chối; P2 nhận đề xuất mới cho S với thời hạn X đầy đủ; nhân viên không phải thao tác | BR-05 | Q-05, Q-11 |
| AC-10.2 | Timeout | P1 có đề xuất cho S và không phản hồi; P2 phù hợp | Quá X | Đề xuất của P1 hết hạn; P2 nhận đề xuất mới chậm nhất 60 giây sau hạn; nhân viên không phải thao tác | BR-04, BR-05, BR-12 | Q-05, Q-06 |
| AC-10.3 | Alternative | P2 đã có lịch trùng giờ S; P3 phù hợp | P1 từ chối hoặc hết hạn | P2 bị bỏ qua; P3 nhận đề xuất | BR-05, BR-06 | Q-13 |
| AC-10.4 | Exception (hết ứng viên) | P1 là ứng viên phù hợp duy nhất | P1 từ chối | Không tạo đề xuất mới; S vẫn `available` và đặt trực tiếp được | BR-05, BR-E07 | Q-11, Q-20 |
| AC-10.5 | Exception (hết hạn, một ứng viên) | P1 là ứng viên phù hợp duy nhất và không phản hồi | Quá X | Đề xuất của P1 hết hạn. S không được đề xuất lại cho P1, vẫn `available`; nhân viên được báo khi có US-14 | BR-05, BR-16, BR-22 | Q-12 |
| AC-10.6 | Slot không còn khả dụng | S đã có lịch hoạt động hoặc bị chặn giờ; P2 phù hợp | P1 từ chối hoặc hết hạn | Không tạo đề xuất cho P2; trạng thái S không đổi | BR-E03, BR-E07 | Q-09 |
| AC-10.7 | Conflict (đồng thời) | Đề xuất của P1 vừa chạm hạn | P1 chấp nhận đúng lúc hệ thống cho hết hạn | Chỉ một kết quả: P1 có lịch và không ai nhận đề xuất mới, hoặc đề xuất hết hạn và P2 nhận đề xuất. Không bao giờ xảy ra cả hai | BR-05, BR-E03 | Không cần |
| AC-10.8 | Exception (gián đoạn) | P1 có đề xuất còn hiệu lực; hệ thống dừng và chạy lại sau khi quá X | Hệ thống hoạt động trở lại | Đề xuất của P1 được coi là hết hạn và S được chuyển đúng một lần, chậm nhất 60 giây sau khi hoạt động lại | BR-05 | Q-05, Q-06 |
| AC-10.9 | Exception (sát giờ) | Khi P1 hết hạn, S còn dưới 30 phút tới giờ khám | Hệ thống xét người kế tiếp | Không tạo đề xuất mới; S giữ `available` | BR-05 | Q-19, Q-20 |
| AC-10.10 | Invalid data | Đề xuất không tồn tại, không thuộc P1, hoặc đã đóng | P1 gửi từ chối | Từ chối yêu cầu bằng thông báo rõ ràng; không chuyển người kế tiếp; không dữ liệu nào thay đổi | BR-05, BR-E09 | Không cần |

## Bảng độ phủ theo yêu cầu đề bài

| Tình huống bắt buộc | US-09 | US-05 | US-10 |
| --- | --- | --- | --- |
| Happy Path | AC-09.1 | AC-05.1 | AC-10.1 |
| Alternative Flow | AC-09.2, AC-09.3, AC-09.12, AC-09.13 | AC-05.2, AC-05.3 | AC-10.3 |
| Exception | AC-09.5, AC-09.9, AC-09.11 | AC-05.4, AC-05.11 | AC-10.4, AC-10.5, AC-10.8, AC-10.9 |
| Bệnh nhân từ chối | AC-09.6 | AC-05.5 | AC-10.1 |
| Không phản hồi đúng hạn | AC-09.7 | AC-05.6 | AC-10.2 |
| Khung giờ không còn khả dụng | AC-09.8 | AC-05.7 | AC-10.6 |
| Dữ liệu không hợp lệ | AC-09.10 | AC-05.10 | AC-10.10 |
| Conflict | AC-09.4 | AC-05.8, AC-05.9 | AC-10.7 |

US-04 (bổ sung khi hiện thực T5) nằm ngoài bảng trên vì bảng chỉ xét ba story của luồng chính: Happy Path AC-04.1; Exception AC-04.2 (dữ liệu nhạy cảm), AC-04.3 (quyền); Alternative AC-04.4 (chưa có đề xuất, đề xuất đã đóng).

## Human checkpoint

- [x] Mỗi AC quan sát và kiểm thử được
- [x] Nhất quán với User Story, Business Rule, Business Goal
- [x] Không AC nào còn phụ thuộc Open Question
- [x] Phê duyệt trước khi sang Architecture Design
