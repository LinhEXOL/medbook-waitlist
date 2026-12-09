# Business Rules

Danh mục quy tắc để User Stories và Acceptance Criteria trích dẫn. Mọi dòng đều có nguồn: đề bài, yêu cầu thô, hoặc quyết định Q-xx đã chốt.

> Các quyết định chốt ở mức workshop. Chưa có stakeholder bệnh viện thật xác nhận.

## 1. Quy tắc hiện có theo đề bài, đối chiếu hệ thống thật

| ID | Quy tắc [WB2] | Hệ thống thật | Dẫn chứng |
| --- | --- | --- | --- |
| BR-E01 | Một lịch khám chỉ thuộc 1 bác sĩ | Có (qua slot) | HT-GAP-21 |
| BR-E02 | Một bệnh nhân không được đặt hai lịch trùng giờ | **Không thực thi** | HT-GAP-03 |
| BR-E03 | Một slot tối đa một bệnh nhân | Có | HT-BR-07 |
| BR-E04 | Lịch đã xác nhận phải thông báo cho bác sĩ | **Không có thông báo** | HT-GAP-21 |
| BR-E05 | Nhân viên có thể đổi lịch | **Không có chức năng** | HT-GAP-21 |
| BR-E06 | Bệnh nhân chỉ có thể huỷ lịch | Có (không có đổi lịch) | HT-GAP-21 |
| BR-E07 | Chỉ đặt slot `available`; slot đã đặt bị từ chối (409) | Có | HT-BR-05 |
| BR-E08 | Đặt thành công: lịch `booked`, slot `booked`. Hủy: lịch `cancelled`, slot `available` | Có | HT-BR-06, HT-BR-09 |
| BR-E09 | Bệnh nhân chỉ hủy lịch của mình; nhân viên hủy lịch bất kỳ | Có | HT-BR-09 |
| BR-E10 | Chỉ nhân viên xác nhận (`booked` → `confirmed`); `cancelled` là trạng thái cuối | Có | HT-BR-10 |
| BR-E11 | Không mở lại slot đang có lịch hoạt động | Có | HT-BR-15 |
| BR-E12 | Chỉ 2 vai trò `patient`, `staff`; bác sĩ không đăng nhập | Có | HT-BR-03 |

## 2. Quy tắc của chức năng mới, có trong nguồn

| ID | Quy tắc | Nguồn | Chi tiết hóa bởi |
| --- | --- | --- | --- |
| BR-01 | Khi một slot trở nên khả dụng, hệ thống tự động xác định bệnh nhân phù hợp nhất trong danh sách chờ | [YC] | Q-07, Q-21 |
| BR-02 | Tiêu chí: mức ưu tiên y tế, thời gian chờ, sự phù hợp chuyên khoa/bác sĩ | [YC] | Q-02, Q-04 |
| BR-03 | Thứ tự: mức độ khẩn cấp trước, rồi thời gian đăng ký | [WB2] mẫu Q1 | Q-03 |
| BR-04 | Hệ thống gửi đề xuất; bệnh nhân phản hồi trong X phút | [YC] | Q-05, Q-06 |
| BR-05 | Từ chối hoặc không phản hồi thì chuyển sang bệnh nhân tiếp theo | [YC] | Q-11, Q-12 |
| BR-06 | Phải xử lý xung đột lịch (áp dụng BR-E02, BR-E03) | [YC] | Q-09, Q-13, Q-15 |
| BR-07 | Thông báo đầy đủ cho tất cả các bên | [YC] | Q-17, Q-18 |

## 3. Quy tắc chốt từ Requirement Clarification

| ID | Quy tắc | Nguồn quyết định |
| --- | --- | --- |
| BR-08 | 3 mức urgent > high > normal, nhân viên gán theo chỉ định chuyên môn | Q-02 |
| BR-09 | Hòa tuyệt đối thì theo id lượt chờ tăng dần | Q-03 |
| BR-10 | Chuyên khoa và bác sĩ đã chọn là điều kiện lọc | Q-04 |
| BR-11 | X = 15 phút, cấu hình được | Q-05 |
| BR-12 | X tính từ lúc đề xuất hiển thị trong ứng dụng; chuyển người trễ tối đa 60 giây | Q-06 |
| BR-13 | Kích hoạt khi hủy lịch hoặc mở lại slot từ `booked`; slot mới tạo hay vốn đã trống không kích hoạt | Q-07 |
| BR-14 | MVP: nhân viên thêm bệnh nhân vào danh sách chờ | Q-08 |
| BR-15 | Không giữ slot khi chờ phản hồi | Q-09 |
| BR-16 | Từ chối hoặc hết hạn: giữ vị trí chờ, không đề xuất lại đúng slot đó; người vừa hủy slot cũng vậy | Q-11, Q-12 |
| BR-17 | Ứng viên trùng giờ bị bỏ qua, kiểm tra lại khi chấp nhận | Q-13 |
| BR-18 | Mỗi bệnh nhân tối đa một đề xuất còn hiệu lực; slot trống trước xử lý trước | Q-14 |
| BR-19 | Chấp nhận đề xuất không tự hủy lịch cũ | Q-15, Q-16 |
| BR-20 | Thông báo trong ứng dụng cho bệnh nhân và nhân viên; bác sĩ do nhân viên báo | Q-17, Q-18 |
| BR-21 | Không đề xuất khi còn dưới 30 phút tới giờ khám | Q-19 |
| BR-22 | Hết ứng viên: slot giữ `available`, báo nhân viên | Q-20 |
| BR-23 | Không duyệt trước; nhân viên dừng bằng chặn giờ; slot bị sửa giờ thì đề xuất không chấp nhận được | Q-21 |
| BR-24 | Chỉ nhân viên thấy mức ưu tiên; lưu vết gán mức và phản hồi | Q-22 |
| BR-25 | Múi giờ chuẩn Asia/Ho_Chi_Minh | Q-25 |
| BR-26 | Lượt chờ bắt buộc có bệnh nhân, chuyên khoa, mức ưu tiên; thiếu thì bị bỏ qua | Q-26 |
| BR-27 | Bệnh nhân chọn hình thức khám khi chấp nhận, mặc định trực tiếp | Q-27 |
| BR-28 | Lượt chờ kết thúc khi chấp nhận thành công | Q-28 |

Q-01 đã là BR-03; Q-10 theo BR-E08 và BR-E10; Q-23 (ngưỡng đo) và Q-24 (không thêm vai trò, BR-E12) không tạo quy tắc mới.

## 4. Human checkpoint

- [x] Xác nhận cách hiểu BR-01 đến BR-07
- [x] BR-E02: thực thi trong luồng đề xuất (BR-17), không sửa luồng đặt trực tiếp ở MVP
- [x] BR-E04, BR-E05: không thực hiện trong hệ thống ở MVP (Q-18, Q-16)
- [x] Duyệt BR-08 đến BR-28 ở mức workshop; BR-08 và BR-24 cần chuyên môn y tế, pháp chế duyệt khi chạy thật
