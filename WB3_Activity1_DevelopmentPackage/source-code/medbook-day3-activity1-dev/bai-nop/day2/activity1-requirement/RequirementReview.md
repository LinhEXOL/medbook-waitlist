# Output 6: Requirement Review Report

Phạm vi rà soát: Business Problem Canvas, Clarification Log, Business Rules, User Story Backlog, Acceptance Criteria, MoSCoW, hiện trạng MedBook và API hiện có. Report chỉ nêu vấn đề và đề xuất câu hỏi, **không tự sửa Business Rule hay Requirement**; cách xử lý nằm ở cột Human quyết định.

> Các quyết định chốt ở mức workshop. Chưa có stakeholder bệnh viện thật xác nhận.

## 1. Kiểm tra tính đầy đủ

| Thành phần | Kết quả | Nhận xét |
| --- | --- | --- |
| Business Problem Canvas | Đủ các mục | Ngưỡng là mục tiêu thử nghiệm, chưa có số liệu nền (Q-23) |
| Clarification Log | 28 câu | 2 Answered, 26 Decided, 0 Open |
| Business Rules | Đủ nguồn | 3 quy tắc đề nói có nhưng hệ thống không có (BR-E02, BR-E04, BR-E05) |
| User Story Backlog | 18 story, 4 actor | US-17, US-18 thuộc actor chưa tồn tại trong hệ thống |
| Acceptance Criteria | 34 AC cho 3 story | Đủ 8 loại tình huống ở cả 3 story; 15 story còn lại chưa có AC |
| MoSCoW | 18/18 story | 7 Must, 5 Should, 2 Could, 4 Won't |
| Yêu cầu phi chức năng | Một phần | Có độ trễ và ngưỡng đo; tải và độ sẵn sàng chuyển Activity 2 (R-15) |

## 2. Các gap, mâu thuẫn, giả định

| ID | Loại vấn đề | Mô tả | Mức độ | Đề xuất xử lý | Human quyết định |
| --- | --- | --- | --- | --- | --- |
| R-01 | Conflict | Tên chức năng có "Rescheduling", Business Goal và [YC] chỉ nói danh sách chờ; đề nói hệ thống đã có đổi lịch nhưng code không có (HT-GAP-21) | High | Hỏi Q-16 | ☑ MVP chỉ làm danh sách chờ (Q-16) |
| R-02 | Conflict | BR-E02 cấm trùng giờ, hệ thống không thực thi (HT-GAP-03). AC-05.8 chặn khi nhận đề xuất, nhưng đặt trực tiếp vẫn trùng được | High | Quyết định có sửa luồng đặt trực tiếp không, lưu ý nguyên tắc I (không đổi hợp đồng API) | ☑ Chặn trùng giờ trong luồng đề xuất (BR-17); không sửa đặt trực tiếp ở MVP |
| R-03 | Conflict | BR-E06 (bệnh nhân chỉ được hủy) đụng US-08: nhận slot sớm hơn và bỏ lịch cũ chính là đổi lịch | High | Hỏi Q-15 | ☑ Giữ lịch cũ, loại US-08 (BR-19) |
| R-04 | Missing | Không rõ slot có bị giữ khi chờ phản hồi. Slot chỉ có `available`/`booked`; nếu giữ bằng `booked` thì lẫn với slot bị chặn giờ (HT-BR-16) | High | Hỏi Q-09 trước khi thiết kế trạng thái | ☑ Không giữ slot (BR-15); chấp nhận rủi ro mất slot |
| R-05 | Conflict | Đề nêu actor Admin và Doctor, BR-E12 nói chỉ 2 vai trò | Medium | Hỏi Q-24 | ☑ Giữ 2 vai trò (Q-24) |
| R-06 | Conflict | BR-07 và BR-E04 đòi thông báo cho bác sĩ, nhưng bác sĩ không đăng nhập và hệ thống không có thông báo | High | Hỏi Q-18; US-17 đề xuất Won't | ☑ Nhân viên báo bác sĩ ngoài hệ thống (BR-20) |
| R-07 | Ambiguous | "Mức ưu tiên y tế" không có định nghĩa, hồ sơ bệnh nhân không có dữ liệu y tế (HT-ENT-01) | High | Hỏi Q-02; chuyên môn y tế phải phê duyệt | ☑ 3 mức theo chỉ định chuyên môn (BR-08) |
| R-08 | Ambiguous | X phút không nói tính từ lúc nào, thông báo lỗi thì đồng hồ có chạy không | High | Hỏi Q-05, Q-06 | ☑ 15 phút từ lúc hiển thị (BR-11, BR-12) |
| R-09 | Missing | Không rõ người hết hạn có được đề xuất lại cùng slot; nếu có, danh sách một người sẽ lặp mãi | High | Hỏi Q-12 (AC-10.5) | ☑ Không đề xuất lại đúng slot (BR-16) |
| R-10 | Missing | Nhiều slot trống cùng lúc: một người có thể nhận nhiều đề xuất | High | Hỏi Q-14 | ☑ Tối đa một đề xuất mỗi người (BR-18) |
| R-11 | Ambiguous | "Slot trở nên khả dụng" chưa rõ. Giả định bỏ qua slot mới tạo, trong khi đề nói slot trống cũng do bác sĩ/bệnh viện đổi lịch | Medium | Hỏi Q-07; gồm cả hủy lịch `confirmed` (HT-GAP-19) | ☑ Theo BR-13; slot mới tạo chưa thuộc MVP |
| R-12 | Assumption | 11 câu trả lời lấy giá trị từ ví dụ [HD-B5], cần phê duyệt trước khi dùng | High | Duyệt từng dòng trong `BusinessRules.md` mục 3 | ☑ Duyệt, chuyển thành BR trong mục 3 |
| R-13 | Assumption | Thông báo trong ứng dụng cộng X = 15 phút: người không mở ứng dụng gần như chắc chắn mất lượt | High | Xem lại Q-05 và Q-17 cùng nhau | ☑ Chấp nhận ở MVP; theo dõi tỷ lệ hết hạn, rà lại sau 4 tuần |
| R-14 | Overlap | US-01 và US-11 cùng đưa người vào danh sách; US-08 chồng lên US-05 | Medium | Quyết theo Q-08, Q-15 | ☑ Giữ US-11, US-05; US-01 làm sau, US-08 loại |
| R-15 | Missing (NFR) | Chưa có chỉ tiêu: độ trễ từ lúc slot trống đến lúc gửi đề xuất, độ trễ chuyển người, độ sẵn sàng, khối lượng danh sách chờ | Medium | Hỏi Q-06, Q-23 | ☑ Chuyển người ≤ 60 giây; ngưỡng ở Canvas mục 6. Khối lượng tải và độ sẵn sàng chuyển Activity 2 |
| R-16 | Edge case | Người vừa hủy slot đang ở danh sách chờ cùng chuyên khoa có thể được đề xuất lại chính slot vừa hủy | Medium | Bổ sung câu hỏi vào Q-11 | ☑ Loại người vừa hủy (BR-16, AC-09.13) |
| R-17 | Edge case | Hủy lịch của ngày đã qua vẫn trả slot về `available`; mở lại slot vốn đã `available` có thể kích hoạt lần hai | Medium | AC-09.9 phủ phần quá giờ; phần kích hoạt trùng hỏi trong Q-07 | ☑ Chỉ kích hoạt khi đổi từ `booked` (BR-13, AC-09.9) |
| R-18 | Edge case | Nhân viên sửa giờ hoặc chặn slot khi đề xuất đang chờ | Medium | AC-05.7 phủ chặn giờ; sửa giờ hỏi trong Q-21 | ☑ Đề xuất không chấp nhận được (BR-23, AC-05.11) |
| R-19 | System mismatch | Hệ thống không có tác vụ nền, không có thông báo, sửa slot không có giao dịch (HT-GAP-10) | High | Đưa vào Impact Analysis của Activity 2 | ☑ Đưa vào Impact Analysis Activity 2 |
| R-20 | System mismatch | Múi giờ UTC làm lệch hạn phản hồi và điều kiện sát giờ (HT-GAP-23) | High | Hỏi Q-25 trước khi thiết kế | ☑ Chuẩn Asia/Ho_Chi_Minh (BR-25) |
| R-21 | System mismatch | Khởi động lại ghi đè dữ liệu mẫu và có thể làm ứng dụng không lên (HT-GAP-01, HT-GAP-02), đụng AC-10.8 | High | Xử lý trước khi kiểm thử gián đoạn | ☑ Sửa trước khi kiểm thử gián đoạn; đưa vào Activity 2 |
| R-22 | Security | Xác thực demo giả mạo được qua header (HT-GAP-12): có thể nhận hoặc từ chối hộ người khác | High nếu chạy thật | Chấp nhận trong phạm vi bài tập; kiểm tra chủ sở hữu ở tầng service (AC-05.4) | ☑ Chấp nhận trong phạm vi bài tập, kèm AC-05.4 |
| R-23 | Privacy | Mức ưu tiên là dữ liệu sức khỏe; chưa rõ ai xem, lưu vết gì, thông báo chứa gì; lỗi 500 lộ chi tiết CSDL (HT-GAP-06) | High | Hỏi Q-22 | ☑ BR-24; lỗi mới không lộ chi tiết (AC-05.10) |
| R-24 | Fairness | Người mức thấp có thể chờ mãi; người ít dùng ứng dụng bị thiệt; nhân viên có thể gán ưu tiên cảm tính mà không có lưu vết | High | Hỏi Q-02, Q-22; theo dõi thời gian chờ theo mức | ☑ BR-08, BR-24; đo thời gian chờ theo mức. Rủi ro chờ lâu còn lại |
| R-25 | Missing | Chưa rõ người hay hệ thống chịu trách nhiệm cuối cho lựa chọn bệnh nhân, nhân viên có được dừng không | High | Hỏi Q-21 | ☑ Nhân viên giám sát và dừng được (BR-23); US-13 lên Must. Bệnh viện chịu trách nhiệm cuối |
| R-26 | Missing | Hình thức khám, thời điểm kết thúc lượt chờ và dữ liệu bắt buộc chưa có | Medium | Hỏi Q-26, Q-27, Q-28 | ☑ BR-26, BR-27, BR-28. Tự đặt lịch khác phải gỡ lượt chờ bằng tay |

**Thống kê:** 26 vấn đề: 18 High (gồm R-22 "High nếu chạy thật"), 8 Medium.

## 3. Ba gap quan trọng nhất

| Gap | Vì sao | Cách xử lý đề xuất | Quyết định của nhóm |
| --- | --- | --- | --- |
| R-04 Giữ slot khi chờ | Đổi mô hình trạng thái và mọi luồng xung đột | Chốt Q-09 trước khi vẽ phương án kiến trúc | Không giữ slot; chấp nhận rủi ro, rà lại sau 4 tuần |
| R-01 + R-03 Phạm vi Rescheduling | Quyết định nửa phạm vi; mâu thuẫn BR-E06 | Đề xuất MVP chỉ làm danh sách chờ, ghi rõ để stakeholder xác nhận | MVP chỉ làm danh sách chờ; giữ lịch cũ |
| R-07 + R-24 Ưu tiên y tế và công bằng | Liên quan an toàn người bệnh | Chuyên môn y tế định nghĩa mức và căn cứ gán | 3 mức theo chỉ định chuyên môn, lưu vết, US-13 lên Must |

## 4. Giả định cần stakeholder thật xác nhận

Đã chốt để làm bài, nhưng chạy thật phải xác nhận lại: Q-02 (chuyên môn y tế), Q-22 (pháp chế/bảo mật), Q-09 và Q-16 (lãnh đạo), Q-05 và Q-17 (bệnh nhân, nhân viên), Q-23 (số liệu nền).

## 5. Đề xuất cải thiện

1. Viết AC cho bốn story Must còn lại (US-04, US-06, US-11, US-13) trước khi phát triển.
2. Bổ sung chỉ tiêu tải và độ sẵn sàng khi thiết kế (R-15).
3. Sau 4 tuần đo, rà lại Q-05, Q-09 và Q-17: đây là ba quyết định ảnh hưởng nhất tới tỷ lệ chấp nhận.

Trạng thái khi hiện thực T5: đề xuất 1 đã làm cho US-04 (AC-04.1 → AC-04.4), còn US-06, US-11, US-13. Đề xuất 2 đã gom thành bảng NFR-01 → NFR-15 ở `../04-architecture-blueprint.md` mục 7; độ sẵn sàng vẫn chưa có chỉ tiêu.

## 6. Trạng thái sẵn sàng cho Activity 2

**Sẵn sàng**, với rủi ro còn lại được ghi nhận.

| Phần việc | Sẵn sàng? | Điều kiện / rủi ro còn lại |
| --- | --- | --- |
| Impact Analysis (Bước 1) | Có | Mang theo R-19 đến R-21 làm ràng buộc |
| Architecture Exploration (Bước 2) | Có | Theo BR-13, BR-15, BR-16, BR-18, BR-19 |
| Architecture Decision (Bước 3) | Có | Bổ sung chỉ tiêu tải, độ sẵn sàng; chấp nhận R-04, R-13, R-22 |

## 7. AI và Human

| Bước | AI hỗ trợ tốt | Human phải quyết |
| --- | --- | --- |
| Bước 1, 2 | Tổng hợp, đối chiếu đề với code, phát hiện gap | Xác nhận bối cảnh, trả lời câu hỏi |
| Bước 3, 4 | Cấu trúc story, liệt kê ngoại lệ | Phê duyệt ý định nghiệp vụ, duyệt giả định |
| Bước 5, 6 | Chỉ ra phụ thuộc, mâu thuẫn | Mức ưu tiên cuối, chấp nhận rủi ro, quy tắc ưu tiên y tế |

**AI hỗ trợ tốt nhất** ở làm rõ yêu cầu và rà soát: đối chiếu đề bài với code phát hiện được 3 quy tắc "có trên giấy". **Human bắt buộc quyết** ở quy tắc ưu tiên y tế, phạm vi Rescheduling và MoSCoW.

## 8. Human checkpoint

- [x] Yêu cầu mơ hồ, mâu thuẫn đều đã có quyết định; BR-E04 và BR-E05 chấp nhận chưa đáp ứng
- [x] Assumptions và Open Questions đã xử lý (0 Open), phần cần xác nhận thật ở mục 4
- [x] User Stories và Acceptance Criteria nhất quán
- [x] Đã xem xét yêu cầu phi chức năng; tải và độ sẵn sàng chuyển Activity 2 (R-15)
- [x] Đã đánh giá rủi ro Security, Privacy, Fairness (R-22 đến R-24)
- [x] Phù hợp API hiện có (không sửa endpoint cũ); R-19 đến R-21 xử lý ở Activity 2
- [x] Sẵn sàng thiết kế kiến trúc (mục 6)
