# Bước 5.1: Security and Reliability Review

**Đầu vào:** Requirement Context (BR, AC ở `activity1-requirement/`), Design Context (`03-architecture-decision.md`, `04-architecture-blueprint.md`)

> Các quyết định chốt ở mức workshop.

Không thay đổi Business Rule. Rủi ro chưa đủ thông tin được ghi là Open Question.

## 1. Ba tình huống bắt buộc

### SR-01: Hai bệnh nhân chấp nhận cùng một slot gần như đồng thời

- **Phân tích:** DC-1 chỉ cho phép một đề xuất `pending` mỗi slot, nên hai bệnh nhân không thể cùng có đề xuất hợp lệ cho S. Tình huống thực tế là: (a) P1 gửi chấp nhận hai lần; (b) P1 chấp nhận trong khi P2 đặt trực tiếp S (BR-15 không giữ slot); (c) P1 chấp nhận đề xuất cũ đã bị thay bằng đề xuất của P2.
- **Cơ chế:** API-05 khóa vacancy → đề xuất → slot (DC-7). (a) Lần thứ hai thấy đề xuất đã `accepted` nên 409. (b) Đặt trực tiếp khóa slot; ai giữ khóa trước thắng, bên sau thấy slot `booked` nên 409. (c) Đề xuất cũ không còn `pending` nên 409. Lớp cuối: `one_active_appointment_per_slot` (DC-5).
- **Kết luận:** S luôn có đúng một lịch hoạt động; bên thua nhận 409 tiếng Việt, không phải 500 (AC-05.9).

### SR-02: Thông báo gửi thất bại nhưng đề xuất vẫn đang đếm thời gian

- **Phân tích:** Theo thiết kế, thông báo là một dòng ENT-04 ghi **trong cùng giao dịch** tạo đề xuất (EVT-02), nên không có trường hợp "tạo đề xuất xong mà ghi thông báo lỗi". BR-12 tính X từ lúc đề xuất hiển thị trong ứng dụng, tức lúc commit. Rủi ro còn lại nằm ở phía người dùng: bệnh nhân không mở ứng dụng, hoặc trình duyệt mất mạng, nên không thấy đề xuất trong 15 phút.
- **Tác động:** Bệnh nhân mất lượt dù không có lỗi hệ thống; slot vẫn được chuyển tiếp nên không bị bỏ trống.
- **Cơ chế giảm:** BR-16 giữ vị trí chờ cho người hết hạn; giao diện hỏi lại 15 giây một lần và hiện đồng hồ đếm ngược; nhân viên thấy đề xuất hết hạn ở API-03 để gọi điện nếu cần.
- **Open Question:** Có cần kênh SMS/email cho mức `urgent` không? (đã chốt Won't ở Q-17, ghi lại để rà sau 4 tuần đo)

### SR-03: Bệnh nhân chấp nhận sau khi đề xuất đã hết hạn

- **Phân tích:** Có hai khoảng: (a) quá hạn và tác vụ nền đã đánh dấu `expired`; (b) quá hạn nhưng lượt quét chưa chạy (tối đa 10 giây).
- **Cơ chế:** API-05 kiểm `expires_at > now()` **sau khi khóa** đề xuất. (a) Trạng thái đã khác `pending` nên 409. (b) Thời gian đã quá nên 409 và đánh dấu `expired` luôn trong giao dịch đó. Nếu chấp nhận và hết hạn tranh nhau đúng một thời điểm, khóa dòng bảo đảm chỉ một kết quả (AC-10.7, DC-6).
- **Kết luận:** Không bao giờ tạo lịch từ đề xuất quá hạn (AC-05.6).

## 2. Top Risk Review

| ID | Góc nhìn | Tình huống rủi ro | Thành phần / luồng | Tác động | Mức | Mitigation đề xuất | Human cần quyết định? |
| --- | --- | --- | --- | --- | :---: | --- | --- |
| SR-01 | Concurrency | Hai yêu cầu giành cùng slot | API-05, HT-API-12 | Hai lịch trên một slot | High | Khóa theo DC-7, chỉ mục DC-1, DC-5, test đồng thời | Không: đã xử lý trong thiết kế |
| SR-02 | Failure | Bệnh nhân không thấy đề xuất trong thời hạn | EVT-02, CMP-13 | Mất lượt, trải nghiệm kém | Medium | Ghi thông báo cùng giao dịch, giữ vị trí chờ, đếm ngược, nhân viên giám sát | **Có:** đã chấp nhận rủi ro, rà lại sau 4 tuần |
| SR-03 | Concurrency | Chấp nhận sau khi hết hạn | API-05, CMP-08 | Tạo lịch trái quy tắc | High | Kiểm hạn sau khi khóa; câu lệnh hết hạn có điều kiện | Không |
| SR-04 | Security | Giả mạo header để chấp nhận, từ chối hộ người khác (HT-GAP-12) | API-05, API-06 | Người khác mất slot | High nếu chạy thật | Kiểm chủ sở hữu ở CMP-07 (AC-05.4); chấp nhận xác thực demo trong bài tập | **Có:** chấp nhận ở phạm vi demo, phải thay xác thực thật trước khi dùng thật |
| SR-05 | Privacy | Lộ mức ưu tiên (dữ liệu sức khỏe) cho bệnh nhân | API-04, API-07, ENT-04 | Vi phạm BR-24 | High | API-04 và nội dung thông báo không chứa mức ưu tiên; API-02, API-03 chỉ staff; test kiểm khóa trả về | Không |
| SR-06 | Privacy | Lỗi 500 lộ thông báo PostgreSQL (HT-GAP-06) | CMP-09 | Lộ cấu trúc bảng | Medium | Kiểm tra đầu vào ở service trước khi chạm SQL; dùng `httpError` cho mọi lỗi dự kiến. Khi hiện thực T5 bổ sung CMP-16 `featureErrorHandler` cho đường dẫn mới: body JSON hỏng, lỗi DB ngoài dự kiến cũng chỉ trả thông báo tiếng Việt | Không |
| SR-07 | Failure | Tác vụ nền ném lỗi và dừng hẳn | CMP-08 | Không ai chuyển người, slot đứng | High | Mỗi lượt bọc try/catch, ghi log, giao dịch riêng cho mỗi vacancy; lượt sau thử lại | Không |
| SR-08 | Failure | Tiến trình chết, không có chính sách tự khởi động lại | CMP-12, `docker-compose.yml` | Đề xuất ngừng đến khi chạy lại | Medium | Khi chạy lại, lượt quét đầu xử lý bù (AC-10.8, DC-9). Đề xuất thêm `restart: unless-stopped` | **Có:** đổi cấu hình compose là thay đổi vận hành |
| SR-09 | Consistency | Hủy lịch lặp hoặc mở lại slot nhiều lần tạo nhiều vacancy | CMP-10, CMP-11 | Đề xuất trùng | Medium | DC-3 một vacancy `open` mỗi slot, ghi `on conflict do nothing` | Không |
| SR-10 | Consistency | Deadlock giữa luồng mới và luồng hủy lịch cũ (khóa lịch → slot) | CMP-07, CMP-08, CMP-10 | Giao dịch bị hủy, người dùng thấy lỗi | Medium | Thứ tự khóa DC-7; CMP-10 chỉ INSERT outbox, không khóa đề xuất; PostgreSQL tự phát hiện deadlock và lượt quét thử lại | Không |
| SR-11 | Consistency | Seed ghi đè lịch mẫu khi khởi động lại (HT-GAP-01) | `seed.js` | Slot mẫu có hai lịch, ứng dụng không lên | Medium | Kiểm thử luồng mới trên slot không phải slot mẫu 1–12; sửa seed là việc riêng | **Có:** có sửa seed trong phạm vi Day 3 không |
| SR-12 | Consistency | Lệch múi giờ làm đề xuất slot đã qua hoặc sát giờ (HT-GAP-23) | CMP-08 | Mời bệnh nhân không kịp đến | High | DC-8 so giờ theo `Asia/Ho_Chi_Minh` trong SQL; test với slot cách 29 và 31 phút | Không |
| SR-13 | Business | Người mức `normal` chờ mãi | CMP-08, BR-03 | Không công bằng | Medium | Đo thời gian chờ theo mức (Success Criteria); API-02 cho nhân viên thấy | **Có:** có thêm luật nâng mức theo thời gian chờ không (cần Business Rule mới) |
| SR-14 | Business | Nhân viên gán mức ưu tiên sai hoặc cảm tính, không ai kiểm | API-01 | Sai thứ tự điều trị | High | Lưu `created_by`; bảng lưu vết khi làm US-12 (BR-24) | **Có:** quy trình kiểm tra chéo mức ưu tiên ngoài hệ thống |
| SR-15 | Business | Đề xuất đến lúc đêm, X = 15 phút | CMP-08 | Mất lượt hàng loạt | Medium | Đã chấp nhận ở Q-06; theo dõi tỷ lệ hết hạn theo giờ | **Có:** đã chấp nhận, rà lại sau 4 tuần |
| SR-16 | Failure | Bệnh nhân không có kết nối khi chấp nhận, bấm lại nhiều lần | API-05 | Yêu cầu lặp | Low | Lần lặp thấy `accepted` nên 409 "Đề xuất không còn hiệu lực"; giao diện khóa nút và đổi chữ thành "Đang gửi..." khi đang gửi (đã hiện thực ở CMP-13) | Không |

**Thống kê:** 16 rủi ro: 7 High (tính cả SR-04 "High nếu chạy thật"), 8 Medium, 1 Low. 7 rủi ro cần Human quyết, tất cả đã có quyết định ở cột cuối hoặc mục 3.

## 3. Quyết định của Human

| Rủi ro | Quyết định |
| --- | --- |
| SR-02, SR-15 | Chấp nhận ở MVP; rà lại sau 4 tuần cùng Q-05, Q-17 |
| SR-04 | Chấp nhận trong phạm vi demo; ghi điều kiện bắt buộc trước khi dùng thật |
| SR-08 | Đề xuất thêm `restart: unless-stopped` cho `app` trong Day 3 |
| SR-11 | Không sửa seed trong tính năng này; test tránh slot mẫu. Ghi nhận sửa seed là việc riêng |
| SR-13 | Không thêm luật mới ở MVP; dùng số đo để quyết sau |
| SR-14 | Quy trình kiểm tra chéo ngoài hệ thống; lưu vết làm cùng US-12 |

## 4. Human checkpoint

- [x] Đã xác nhận mức độ từng rủi ro
- [x] Đã chấp nhận hoặc từ chối từng rủi ro cần Human quyết (mục 3)
- [x] Đã chọn biện pháp xử lý
- [x] Đã quyết các trade-off liên quan chi phí, vận hành, trải nghiệm (SR-02, SR-08, SR-15)
