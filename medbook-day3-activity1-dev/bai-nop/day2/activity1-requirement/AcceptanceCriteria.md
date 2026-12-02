# Bước 4: Acceptance Criteria

Chức năng: **Dynamic Appointment Rescheduling & Waiting List Management** (MedBook)

Đầu vào: `UserStories.md` (đã phê duyệt có điều kiện), `BusinessRules.md` (BR-13 đến BR-32).

**3 User Story được chọn** (tạo thành luồng chính: slot trống → đề xuất → phản hồi):
- **US-05** Hệ thống tự chọn bệnh nhân phù hợp nhất và gửi đề xuất
- **US-11** Bệnh nhân chấp nhận đề xuất
- **US-06** Tự mời bệnh nhân kế tiếp khi từ chối / hết hạn

Quy ước:
- Chỉ dùng Business Rule đã có trong `BusinessRules.md`.
- AC dựa trên quy tắc chưa xác nhận được ghi **Open Question** ngay trong dòng (con số có thể đổi).
- Ký hiệu: S là slot; P0 là bệnh nhân có lịch ở S; P1, P2, P3 là bệnh nhân trong danh sách chờ.

## User Story ID: US-05

"Là nhân viên y tế, tôi muốn khi có slot trống hệ thống tự chọn bệnh nhân phù hợp nhất và gửi đề xuất, để tôi không phải rà danh sách và gọi điện từng người."

| AC ID | Loại tình huống | Given | When | Then | BR |
|---|---|---|---|---|---|
| AC-05.1 | Happy Path | S của bác sĩ A (chuyên khoa Tim mạch) có lịch của P0; giờ bắt đầu S còn ít nhất 3 giờ (**Open Question: ngưỡng 3 giờ, Q15**); P1 là mục chờ phù hợp duy nhất: trạng thái "chờ", chuyên khoa Tim mạch, khoảng ngày chứa ngày của S, không có lịch `booked` / `confirmed` giao giờ với S, không giữ đề xuất khác | P0 hủy lịch | Tạo đúng 1 đề xuất "đang chờ" cho P1 với hạn phản hồi bằng thời điểm tạo cộng 30 phút (**Open Question: 30 phút, Q13**); S ở trạng thái `booked`, không có lịch hẹn, không xuất hiện trong danh sách slot trống, staff thấy nhãn "đang giữ cho đề xuất"; mục chờ của P1 chuyển "đang được đề xuất"; khu vực "Đề xuất lịch khám" của P1 hiển thị bác sĩ, chuyên khoa, phòng, ngày, giờ bắt đầu và kết thúc, hạn phản hồi, lựa chọn hình thức khám, và không hiển thị mức ưu tiên hay vị trí trong danh sách; phản hồi API đề xuất của P1 không chứa trường mức ưu tiên, cờ "bị ảnh hưởng", vị trí, ghi chú (cập nhật theo R-17) | BR-17, 18, 20, 22, 23, 29, 30 |
| AC-05.2 | Alternative (thứ tự mức ưu tiên) | P1 (mức 2), P2 (mức 1), P3 (mức 2) đều phù hợp với S (**Open Question: số mức ưu tiên, Q5**) | S trở thành trống | Đề xuất được tạo cho P2; P1 và P3 không nhận đề xuất cho S | BR-19 |
| AC-05.3 | Exception | Không có mục chờ nào phù hợp với S | S trở thành trống | Không tạo đề xuất; S trở lại `available` và xuất hiện trong danh sách slot trống; staff thấy S với kết quả "không lấp được qua danh sách chờ" | BR-26 |
| AC-05.4 | Trường hợp bệnh nhân từ chối | P1 đã từ chối đề xuất cho S trong lần trống trước; S được đặt lại rồi lại trở thành trống; P1 vẫn có mục chờ trạng thái "chờ" phù hợp với S và là ứng viên phù hợp duy nhất của slot S2 khác | S trở thành trống, sau đó S2 trở thành trống | Không tạo đề xuất cho P1 ở S; mức ưu tiên và thời điểm vào danh sách của P1 không đổi; đề xuất cho S2 được tạo cho P1; số lượt mời của lần trống mới của S bắt đầu lại từ 0 (cập nhật theo R-11, Q43: loại khỏi S vĩnh viễn, lượt mời đếm theo lần trống) | BR-18, 21, 25 |
| AC-05.5 | Slot không còn khả dụng (sát giờ) | Giờ bắt đầu S chỉ còn dưới 3 giờ (**Open Question: Q15**) | S trở thành trống | Không tạo đề xuất; S trở lại `available` cho đặt lịch thường | BR-21 |
| AC-05.6 | Conflict (trùng giờ) | P2 mức 1 nhưng đã có lịch `booked` hoặc `confirmed` khác giao giờ với S (khác bác sĩ); P1 mức 2 phù hợp | S trở thành trống | Không tạo đề xuất cho P2; đề xuất được tạo cho P1 | BR-18 |
| AC-05.7 | Conflict (bệnh nhân đang giữ đề xuất khác) | P1 đứng đầu theo BR-19 nhưng đang có 1 đề xuất "đang chờ" cho slot khác; P3 phù hợp kế tiếp | S trở thành trống | Không tạo đề xuất thứ hai cho P1; đề xuất được tạo cho P3 | BR-20 |
| AC-05.8 | Dữ liệu không hợp lệ (mục chờ đã hết hiệu lực) | Mục chờ của P1 có "đến ngày" nhỏ hơn ngày hiện tại (UTC+7), các điều kiện khác phù hợp với S; P3 phù hợp | S trở thành trống | Không tạo đề xuất cho P1; mục chờ của P1 hiển thị trạng thái "hết hạn" trên danh sách chờ của staff; đề xuất được tạo cho P3 | BR-18, 28, 32 |
| AC-05.9 | Alternative (cờ "bị ảnh hưởng") | P1 (mức 2, vào danh sách trước) và P3 (mức 2, vào sau P1, có cờ "bị ảnh hưởng") đều phù hợp với S; không có ứng viên mức 1 | S trở thành trống | Đề xuất được tạo cho P3, không phải P1 (**Open Question: thứ tự cờ "bị ảnh hưởng" sau mức ưu tiên, Q4**) | BR-19 |
| AC-05.10 | Alternative (hòa) | P1 và P4 cùng mức ưu tiên, cùng không có cờ, cùng chỉ định chuyên khoa; mục chờ của P1 được tạo sớm hơn | S trở thành trống | Đề xuất được tạo cho P1; chạy lại cùng dữ liệu luôn cho cùng kết quả (**Open Question: Q4** vì BR-19 còn chờ xác nhận) | BR-19 |
| AC-05.11 | Trường hợp bệnh nhân không phản hồi đúng hạn | Mục chờ của P1 ở trạng thái "đã hủy" với lý do "không phản hồi" (sau 3 lần không phản hồi liên tiếp); P3 phù hợp | S trở thành trống | Không tạo đề xuất cho P1; đề xuất được tạo cho P3 | BR-18, 25 |
| AC-05.12 | Conflict (đồng thời, hai slot cùng chọn một bệnh nhân) | S và S2 cùng phù hợp với P1 (đứng đầu cả hai); P3 phù hợp kế tiếp với cả hai | S và S2 trở thành trống gần như cùng lúc | P1 có đúng 1 đề xuất "đang chờ" (cho slot bắt đầu sớm hơn); slot còn lại có đề xuất cho P3; không có lỗi 500 (thêm theo R-14) | BR-20, 40 |

## User Story ID: US-11

"Là bệnh nhân, tôi muốn chấp nhận đề xuất trong thời hạn và chọn hình thức khám, để có lịch khám sớm hơn mà không phải đặt lại từ đầu."

| AC ID | Loại tình huống | Given | When | Then | BR |
|---|---|---|---|---|---|
| AC-11.1 | Happy Path | P1 có đề xuất "đang chờ" cho S, còn 10 phút trước hạn; P1 không có lịch giao giờ với S | P1 chấp nhận và chọn hình thức "online" | Tạo đúng 1 lịch hẹn của P1 ở S, trạng thái `booked`, hình thức `online`; S vẫn `booked`; đề xuất "đã chấp nhận"; mục chờ "đã xếp lịch"; lịch xuất hiện trong danh sách lịch hẹn của P1; danh sách đề xuất của staff hiển thị đề xuất ở trạng thái "đã chấp nhận" | BR-24, 29 |
| AC-11.2 | Alternative (giữ hình thức mặc định) | P1 có đề xuất "đang chờ" cho S; mục chờ của P1 có hình thức mong muốn `in_person` | P1 chấp nhận và không đổi lựa chọn hình thức khám mặc định | Lịch hẹn được tạo với hình thức `in_person`; các kết quả khác như AC-11.1; màn hình chọn sẵn `in_person`, và yêu cầu chấp nhận không gửi hình thức cũng cho lịch `in_person` (cập nhật theo R-10, Q38) | BR-24, 37 |
| AC-11.3 | Exception (không đúng chủ) | Đề xuất cho S thuộc về P1 | P2 gửi yêu cầu chấp nhận đề xuất đó | Yêu cầu bị từ chối với "Không đủ quyền" (403, theo quy ước hiện có của hệ thống khi thao tác trên dữ liệu người khác); đề xuất vẫn "đang chờ"; S và lịch hẹn không đổi; P2 không thấy đề xuất của P1 trong khu vực đề xuất của mình | BR-31 |
| AC-11.4 | Trường hợp bệnh nhân từ chối | P1 có đề xuất "đang chờ" cho S | P1 chọn Từ chối thay vì Chấp nhận | Không tạo lịch hẹn; đề xuất "đã từ chối"; đề xuất không còn nằm trong mục đang chờ của P1. Việc mời người kế tiếp kiểm thử ở AC-06.1 | BR-25 |
| AC-11.5 | Trường hợp bệnh nhân không phản hồi đúng hạn | Đề xuất của P1 đã quá 30 phút kể từ lúc tạo (**Open Question: Q13**) | P1 bấm Chấp nhận | Báo "Đề xuất đã hết hạn"; không tạo lịch hẹn; đề xuất ở trạng thái "hết hạn" | BR-23 |
| AC-11.6 | Slot không còn khả dụng (đề xuất bị thu hồi) | Staff đã thu hồi đề xuất của P1 cho S | P1 bấm Chấp nhận | Báo "Khung giờ không còn khả dụng"; không tạo lịch hẹn; đề xuất vẫn "đã thu hồi" | BR-24, 27 |
| AC-11.7 | Conflict (lịch trùng giờ) | Sau khi nhận đề xuất, P1 tự đặt qua luồng thường một lịch khác (`booked`) giao giờ với S | P1 bấm Chấp nhận | Báo "Khung giờ không còn khả dụng"; không tạo lịch hẹn ở S; P1 chỉ có 1 lịch hoạt động trong khoảng giờ đó; đề xuất của P1 "đã từ chối" với lý do "trùng giờ"; S được mời ngay cho người phù hợp kế tiếp (cập nhật theo R-10, Q39) | BR-24, 18, 37 |
| AC-11.8 | Conflict (đồng thời) | P1 có đề xuất "đang chờ" cho S | Hai yêu cầu chấp nhận của P1 đến gần như cùng lúc | Chỉ đúng 1 lịch hẹn được tạo; yêu cầu còn lại nhận phản hồi lỗi nghiệp vụ, không phải lỗi hệ thống (500); S có đúng 1 lịch hoạt động | BR-24, BR-03 |
| AC-11.9 | Dữ liệu không hợp lệ | P1 có đề xuất "đang chờ" | (a) P1 gửi chấp nhận với mã đề xuất không tồn tại; (b) P1 gửi chấp nhận với hình thức khám khác `in_person` / `online` | (a) 404 "Không tìm thấy đề xuất"; (b) 400 "Hình thức khám không hợp lệ", không đổi âm thầm thành `in_person`. Cả hai: không tạo lịch hẹn; đề xuất của P1 vẫn "đang chờ" (cập nhật theo R-10, Q40) | BR-24, 37 |
| AC-11.10 | Alternative (staff xác nhận lịch từ đề xuất) | P1 đã chấp nhận đề xuất (AC-11.1) | Staff xác nhận lịch hẹn của P1 | Lịch hẹn chuyển `confirmed`; P1 hủy được lịch này như lịch thường | BR-10 (Q29) |
| AC-11.11 | Slot không còn khả dụng (staff sửa slot) | Trong lúc đề xuất của P1 "đang chờ", staff dùng chức năng sửa slot hiện có (a) mở lại S (S thành `available`), hoặc (b) chỉ đổi giờ bắt đầu / kết thúc của S | P1 bấm Chấp nhận đề xuất cũ | Báo "Khung giờ không còn khả dụng"; không tạo lịch hẹn từ đề xuất cũ; đề xuất cũ "đã thu hồi" với lý do "slot bị sửa". (a) S được xét như một lần trống mới, không bao giờ có hai đề xuất đang chờ cho S; (b) không tạo đề xuất mới cho S (cập nhật theo R-02, Q32) | BR-24, 34 |
| AC-11.12 | Conflict (đồng thời chấp nhận và thu hồi) | P1 có đề xuất "đang chờ" cho S | P1 chấp nhận đúng lúc staff thu hồi đề xuất đó | Đúng một thao tác thành công: hoặc có 1 lịch hẹn và đề xuất "đã chấp nhận", hoặc không có lịch hẹn và đề xuất "đã thu hồi"; thao tác còn lại nhận lỗi nghiệp vụ, không phải 500 (thêm theo R-14) | BR-24, 27, 40 |

## User Story ID: US-06

"Là nhân viên y tế, tôi muốn hệ thống tự mời bệnh nhân kế tiếp khi người được mời từ chối hoặc hết hạn phản hồi, để slot không bị giữ hay bỏ trống."

| AC ID | Loại tình huống | Given | When | Then | BR |
|---|---|---|---|---|---|
| AC-06.1 | Happy Path (bệnh nhân từ chối) | P1 có đề xuất "đang chờ" cho S; P3 là người phù hợp kế tiếp theo BR-19; giờ bắt đầu S còn ít nhất 3 giờ | P1 từ chối | Đề xuất của P1 "đã từ chối"; tạo đề xuất "đang chờ" mới cho P3 với hạn bằng thời điểm tạo cộng 30 phút (**Open Question: Q13**); S vẫn `booked` với nhãn "đang giữ cho đề xuất", không xuất hiện trong danh sách slot trống; mục chờ của P1 về "chờ", mức ưu tiên và thời điểm vào danh sách không đổi; không có đề xuất mới nào cho P1 ở S | BR-17, 18, 20, 22, 25 |
| AC-06.2 | Alternative (bệnh nhân hủy mục chờ khi đang có đề xuất) | P1 có đề xuất "đang chờ" cho S; P3 phù hợp kế tiếp | P1 tự hủy mục chờ của mình | Mục chờ của P1 "đã hủy"; đề xuất của P1 "đã từ chối"; tạo đề xuất "đang chờ" cho P3 | BR-27, 25 |
| AC-06.3 | Exception | P1 từ chối; không còn ai phù hợp với S | Hệ thống chọn người kế tiếp | Không tạo đề xuất mới; S trở lại `available` và xuất hiện trong danh sách slot trống; staff thấy kết quả "không lấp được qua danh sách chờ" | BR-26 |
| AC-06.4 | Trường hợp bệnh nhân không phản hồi đúng hạn | P1 có đề xuất "đang chờ" cho S; P3 là người kế tiếp | Đã quá 30 phút mà P1 không phản hồi (**Open Question: Q13**) và không có ai truy cập đề xuất / danh sách đề xuất | Chậm nhất 1 phút sau hạn: đề xuất của P1 "hết hạn"; mục chờ của P1 về "chờ"; tạo đề xuất "đang chờ" cho P3; khi P1 mở ứng dụng thấy kết quả "hết hạn" (cập nhật theo R-04, Q34) | BR-23, 25, 29 |
| AC-06.5 | Trường hợp bệnh nhân không phản hồi đúng hạn (lần thứ 3) | Hai đề xuất gần nhất của P1 đều "hết hạn" (không có phản hồi nào xen giữa) | Đề xuất thứ 3 của P1 hết hạn | Mục chờ của P1 chuyển "đã hủy" với lý do "không phản hồi", hiển thị trên danh sách chờ của staff; S được mời cho người phù hợp kế tiếp | BR-25 |
| AC-06.6 | Slot không còn khả dụng (sát giờ) | Khi cần mời người kế tiếp, giờ bắt đầu S còn dưới 3 giờ (**Open Question: Q15**); vẫn còn ứng viên phù hợp | P1 từ chối | Không tạo đề xuất mới; S trở lại `available`; staff thấy kết quả "không lấp được qua danh sách chờ (sát giờ)" (cập nhật theo R-10, Q41) | BR-21, 26 |
| AC-06.7 | Exception (hết lượt mời) | Trong lần trống hiện tại, S đã có 4 lượt mời kết thúc bằng từ chối / hết hạn; lượt thứ 5 đang chờ P5; vẫn còn ứng viên phù hợp khác | P5 từ chối hoặc đề xuất của P5 hết hạn | Không tạo đề xuất thứ 6; S trở lại `available`; staff thấy kết quả "không lấp được qua danh sách chờ" | BR-21, 26 |
| AC-06.8 | Dữ liệu không hợp lệ (đề xuất không còn đang chờ) | Đề xuất của P1 đã ở trạng thái "đã chấp nhận" hoặc "đã thu hồi" | P1 gửi yêu cầu từ chối | Yêu cầu bị từ chối, trạng thái đề xuất không đổi; không tạo đề xuất mới cho S; lịch hẹn (nếu đã chấp nhận) không đổi; phản hồi 409 "Đề xuất không còn chờ phản hồi" (cập nhật theo R-10, Q42) | BR-25, 37 |
| AC-06.9 | Dữ liệu không hợp lệ (từ chối sau hạn) | Đề xuất của P1 đã quá 30 phút (**Open Question: Q13**) | P1 gửi yêu cầu từ chối | Báo "Đề xuất đã hết hạn"; đề xuất "hết hạn" (không phải "đã từ chối"); chỉ có đúng 1 đề xuất mới được tạo cho người kế tiếp | BR-23, 25 |
| AC-06.10 | Conflict (đồng thời xử lý hết hạn) | Đề xuất của P1 cho S đã quá hạn; P3 là người kế tiếp | Hai lần xử lý hết hạn (cơ chế định kỳ và một truy cập, hoặc hai lần định kỳ) chạy gần như cùng lúc | Đề xuất của P1 "hết hạn" đúng một lần; đúng 1 đề xuất "đang chờ" mới cho P3; chuỗi không phản hồi của P1 chỉ tăng 1 (thêm theo R-14) | BR-20, 23, 40 |

## User Story ID: US-09 (thêm theo R-01, R-05)

"Là nhân viên y tế, tôi muốn đưa bệnh nhân có lịch bị hủy do bác sĩ / bệnh viện đổi lịch vào danh sách chờ với cờ "bị ảnh hưởng", để họ được xếp lại giờ trước người khác cùng mức ưu tiên."

| AC ID | Loại tình huống | Given | When | Then | BR |
|---|---|---|---|---|---|
| AC-09.1 | Happy Path | P0 có lịch `booked` ở S (bác sĩ A, Tim mạch); P1 có mục chờ Tim mạch phù hợp với S; P0 chưa có mục chờ Tim mạch | Staff dùng "Hủy do bác sĩ / bệnh viện" cho lịch của P0, nhập khoảng ngày và mức ưu tiên | Lịch của P0 `cancelled`; S `booked` không lịch hẹn, không có nhãn "đang giữ cho đề xuất", không xuất hiện trong danh sách slot trống; không tạo đề xuất nào cho S (P1 không được mời); P0 có mục chờ "chờ" Tim mạch với cờ "bị ảnh hưởng" gắn mã lịch vừa hủy | BR-13, 17, 33, 36 |
| AC-09.2 | Alternative (đã có mục chờ cùng chuyên khoa) | P0 đã có mục chờ "chờ" Tim mạch, tạo lúc T0, không có cờ | Staff dùng "Hủy do bác sĩ / bệnh viện" cho lịch Tim mạch của P0 | Không tạo mục chờ thứ hai; mục chờ hiện có được gắn cờ "bị ảnh hưởng" gắn mã lịch vừa hủy, thời điểm vào danh sách vẫn là T0 | BR-15, 33, 40 |
| AC-09.3 | Alternative (hủy qua chức năng cũ) | Như AC-09.1 | Staff hủy lịch của P0 bằng chức năng hủy hiện có | S trở thành trống và tạo đề xuất cho P1 như AC-05.1; P0 không được thêm vào danh sách chờ; phản hồi của endpoint hủy không đổi so với hiện nay | BR-17, 35 |
| AC-09.4 | Exception (lịch không còn hoạt động) | Lịch của P0 đã `cancelled` | Staff dùng "Hủy do bác sĩ / bệnh viện" cho lịch đó | Yêu cầu bị từ chối với lỗi nghiệp vụ tiếng Việt; không tạo / sửa mục chờ; S không đổi | BR-10, 33 |
| AC-09.5 | Exception (không gán cờ tay) | P1 có mục chờ không có cờ | Staff gửi yêu cầu sửa mục chờ để bật cờ "bị ảnh hưởng" | Cờ không được bật; mục chờ không đổi (cờ chỉ gán qua BR-33) | BR-36 |

## Human Checkpoint

Người review: **agent đóng vai Human (AI), thay cho người làm bài; người làm bài cần xác nhận lại**. Vai trò đóng: trưởng nhóm BA kiêm QA lead, người phê duyệt.

- [x] Rà soát và hoàn thiện Acceptance Criteria do AI đề xuất. Chọn US-05, US-11, US-06 là hợp lý: cả ba là MVP và tạo thành luồng cốt lõi slot trống → đề xuất → phản hồi; US-12 (từ chối) được phủ qua AC-11.4 và AC-06.1. Đã bổ sung loại tình huống còn thiếu: US-05 thiếu "bệnh nhân không phản hồi đúng hạn" (thêm AC-05.11); nhãn "Timeout" ở AC-05.5 thực chất là sát giờ, đã đổi nhãn.
- [x] Kiểm tra mỗi AC có thể kiểm thử và quan sát được. Đã thay các cụm không kiểm được ("thấy đề xuất trong ứng dụng", "S vẫn được giữ", "giữ nguyên vị trí", "vẫn được xét") bằng trạng thái, nhãn và trường hiển thị cụ thể.
- [x] Loại bỏ các tiêu chí mơ hồ hoặc không đo lường được. Bỏ "(hoặc thông báo trùng giờ)" ở AC-11.7; tách các Then có điều kiện "nếu ... thì" (AC-05.2) và Given gộp hai tình huống (AC-11.6); sửa AC-06.7 có Given và When mâu thuẫn (đã có 5 lượt kết thúc rồi lại "lượt thứ 5 kết thúc").
- [x] Kiểm tra sự nhất quán với User Story, Business Rules và Business Goal. Gỡ các mã lỗi không có trong log (409 ở AC-06.8; 400 kèm "nêu trường sai" ở AC-05.8); 403 ở AC-11.3 giữ theo quy ước hiện có của hệ thống. AC-05.8 cũ kiểm thử việc tạo mục chờ, thuộc US-01, đã thay bằng mục chờ hết hiệu lực (BR-28). AC-06.2 cũ trùng AC-05.4, đã thay bằng tình huống hủy mục chờ khi đang có đề xuất (BR-27).
- [x] Đánh dấu các AC còn phụ thuộc vào Open Question hoặc Assumption. Bổ sung đánh dấu Q5 (AC-05.2), Q13 (AC-06.1, AC-06.9), Q4 (AC-05.10) và các Open Question mới (xem danh sách dưới).
- [ ] Phê duyệt AC trước khi chuyển sang Architecture Design. Chưa phê duyệt hoàn toàn: còn 4 câu Assumed và một số Open Question mới cần stakeholder trả lời (xem kết luận).

Thay đổi đã thực hiện:

1. **AC-05.1**: "hơn 3 giờ" sửa thành "ít nhất 3 giờ" theo Q15; Then cụ thể hóa hạn phản hồi, nhãn "đang giữ cho đề xuất" (BR-22) và các trường hiển thị cho bệnh nhân (BR-30); thêm BR-30 vào cột BR.
2. **AC-05.2**: tách thành hai AC; AC-05.2 chỉ còn thứ tự mức ưu tiên, đánh dấu Q5. Thêm **AC-05.9** (cờ "bị ảnh hưởng", Q4) và **AC-05.10** (hòa, Q16, đánh dấu Q4 vì BR-19 còn chờ xác nhận).
3. **AC-05.4**: viết lại thành lần trống mới của S, Then quan sát được qua slot S2; thêm Open Question về phạm vi loại trừ.
4. **AC-05.5**: đổi nhãn "Timeout" thành "Slot không còn khả dụng (sát giờ)". **AC-05.6**: đổi nhãn, thêm `confirmed`, nêu rõ người nhận đề xuất. **AC-05.7**: nêu rõ người nhận đề xuất.
5. **AC-05.8**: thay kiểm tra dữ liệu tạo mục chờ (thuộc US-01, mã 400 không có trong log) bằng mục chờ đã hết hiệu lực (BR-28, BR-32).
6. Thêm **AC-05.11** (bệnh nhân không phản hồi đúng hạn: mục chờ đã hủy do 3 lần không phản hồi không được xét).
7. **AC-11.1**: thêm điều kiện không trùng giờ và kết quả trên danh sách đề xuất của staff. **AC-11.2**: thay bằng chấp nhận với hình thức mặc định (Q3) kèm Open Question; nội dung staff xác nhận cũ chuyển thành **AC-11.10**, sửa trích dẫn thành BR-10 (Q29).
8. **AC-11.3**: thêm trạng thái không đổi và P2 không thấy đề xuất; ghi rõ 403 lấy theo quy ước hệ thống. **AC-11.4**: bỏ phần mời người kế tiếp (trùng AC-06.1), chỉ dẫn chiếu. **AC-11.5**: đổi nhãn thành "bệnh nhân không phản hồi đúng hạn".
9. **AC-11.6**: chỉ còn trường hợp đề xuất bị thu hồi; trường hợp staff sửa slot tách thành **AC-11.11** kèm Open Question. **AC-11.7**: bỏ "hoặc thông báo trùng giờ", thêm Open Question. **AC-11.8**: "bị từ chối" cụ thể hóa thành lỗi nghiệp vụ, không phải 500. **AC-11.9**: tách (a) / (b), mở rộng Open Question sang cả mã 404 / 400.
10. **AC-06.1**: thêm điều kiện đủ 3 giờ, đánh dấu Q13, cụ thể hóa trạng thái S và mục chờ, gộp ý "không mời lại P1"; thêm BR-18, BR-22. **AC-06.2**: thay AC trùng AC-05.4 bằng hủy mục chờ khi đang có đề xuất (BR-27).
11. **AC-06.3**: thêm "không tạo đề xuất mới" và S xuất hiện trong danh sách trống. **AC-06.4**: đổi nhãn, thêm mục chờ về "chờ", kiểm tra cơ chế xử lý khi có truy cập, thêm BR-29. **AC-06.5**: làm rõ "liên tiếp", thêm việc mời người kế tiếp.
12. **AC-06.6**: thêm Open Question về kết quả hiển thị cho staff khi dừng vì sát giờ. **AC-06.7**: sửa Given / When mâu thuẫn, đổi nhãn thành Exception. **AC-06.8**: bỏ mã 409 tự đặt, đánh dấu Open Question; trường hợp "hết hạn" tách thành **AC-06.9** theo thông báo của BR-23.

AC phụ thuộc Open Question / Assumption:

| Nguồn | AC |
|---|---|
| Q4 (Assumed, thứ tự chọn, BR-19) | AC-05.9, AC-05.10 |
| Q5 (Assumed, số mức ưu tiên, BR-16) | AC-05.2 |
| Q13 (Assumed, hạn 30 phút, BR-23) | AC-05.1, AC-11.5, AC-06.1, AC-06.4, AC-06.9 |
| Q15 (Assumed, ngưỡng 3 giờ, BR-21) | AC-05.1, AC-05.5, AC-06.6 |
| Open Question mới: phạm vi loại trừ sau khi từ chối (BR-18 và BR-21) | AC-05.4 |
| Open Question mới: ý nghĩa "mặc định theo mục chờ" (Q3) | AC-11.2 |
| Open Question mới: trạng thái đề xuất và việc mời tiếp khi chấp nhận thất bại vì trùng giờ | AC-11.7 |
| Open Question mới: mã lỗi 404 / 400, không đổi âm thầm hình thức khám (HT-GAP-09) | AC-11.9 |
| Open Question mới: staff sửa slot đang giữ chỗ qua chức năng sửa slot hiện có (Q20) | AC-11.11 |
| Open Question mới: kết quả hiển thị cho staff khi dừng vì sát giờ (Q28 và BR-26) | AC-06.6 |
| Open Question mới: mã lỗi khi phản hồi đề xuất không còn đang chờ | AC-06.8 |

**Cập nhật theo Bước 5 (RequirementReview.md):** các Open Question mới ở bảng trên đã vào Clarification Log và được quyết định: AC-05.4 (Q43, R-11), AC-11.2 (Q38), AC-11.7 (Q39), AC-11.9 (Q40), AC-06.6 (Q41), AC-06.8 (Q42) theo R-10; AC-11.11 (Q32, R-02). AC-06.4 đổi theo R-04 (Q34). Thêm AC đồng thời AC-05.12, AC-11.12, AC-06.10 (R-14) và AC của US-09 (AC-09.1..09.5, R-01, R-05). Còn phụ thuộc Assumed: Q4, Q5, Q13, Q15 như bảng trên.

Ghi chú trùng lặp chấp nhận được: AC-05.3 / AC-06.3 và AC-05.5 / AC-06.6 cùng kết quả nhưng khác sự kiện kích hoạt (lần mời đầu và mời người kế tiếp), giữ cả hai. AC-05.6 (lọc ứng viên) và AC-11.7 (kiểm tra lại lúc chấp nhận) cùng quy tắc trùng giờ nhưng khác thời điểm, giữ cả hai.

Kết luận: **Phê duyệt có điều kiện**. Điều kiện: (1) stakeholder xác nhận Q4, Q5, Q13, Q15 trước khi chốt các AC tương ứng; (2) các Open Question mới ở trên được bổ sung vào Clarification Log ở `BusinessRules.md` và được trả lời trước khi viết test cho AC-05.4, AC-11.2, AC-11.7, AC-11.9, AC-11.11, AC-06.6, AC-06.8; (3) người làm bài xác nhận lại các thay đổi, đặc biệt việc thay AC-05.8 và AC-06.2.
