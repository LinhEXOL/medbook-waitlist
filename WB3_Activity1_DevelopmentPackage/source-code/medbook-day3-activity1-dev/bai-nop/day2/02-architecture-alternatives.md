# Bước 2: Architecture Exploration

**Đầu vào:** Task-specific Context và Impact Analysis ở `01-impact-analysis.md`
Bước này chỉ mở rộng không gian thiết kế, **không chọn phương án** (chọn ở `03-architecture-decision.md`).

Ba phương án khác nhau ở **cách phối hợp** giữa luồng nghiệp vụ hiện có và Offer Engine, không chỉ khác chi tiết code:

- **A. Đồng bộ trong request:** mọi việc xảy ra bên trong request HTTP đang chạy.
- **B. Outbox trong database và tác vụ nền cùng tiến trình:** luồng cũ chỉ ghi một sự kiện; một vòng lặp nền trong cùng ứng dụng xử lý.
- **C. Dịch vụ riêng qua message broker:** tách Waitlist thành tiến trình riêng, giao tiếp bằng hàng đợi.

## 1. Bảng so sánh

| | Option A: Đồng bộ trong request | Option B: Outbox + tác vụ nền cùng tiến trình | Option C: Dịch vụ riêng + message broker |
| --- | --- | --- | --- |
| **Ý tưởng chính** | Hủy lịch hoặc mở lại slot thì chọn ứng viên và tạo đề xuất ngay trong cùng request. Hết hạn được phát hiện "lười" khi có request đọc tới đề xuất | Luồng hủy, mở lại slot chỉ ghi một bản ghi "slot trống" trong cùng giao dịch (outbox). Một vòng lặp nền trong tiến trình Node, chạy định kỳ, đọc outbox, chọn ứng viên, xử lý hết hạn. Database là nguồn sự thật duy nhất | Waitlist Service là tiến trình hoặc container riêng. MedBook phát sự kiện "slot trống" lên broker (Redis/RabbitMQ). Waitlist Service tiêu thụ, chọn ứng viên, hẹn giờ hết hạn bằng hàng đợi trễ |
| **Reuse** | `appointmentService`, `slotService`, repository slot, lịch hẹn, xác thực, giao dịch `getClient` | Như A, cộng mẫu giao dịch khóa dòng và câu lệnh có điều kiện sẵn có | Xác thực, repository slot, lịch hẹn (phía MedBook) |
| **Extend / New** | Extend 2 service cũ với logic chọn ứng viên (hoặc thêm module chung); New: bảng danh sách chờ, đề xuất, thông báo; endpoint đề xuất | Extend: 2 service cũ chỉ thêm một lệnh ghi outbox; `migrate.js`; `server.js` khởi động vòng lặp. New: 4 bảng, 4 repository, 2 service, 1 module tác vụ nền, 1 router | New: broker, tiến trình worker, cơ chế phát sự kiện tin cậy, cấu hình triển khai; vẫn cần các bảng như B |
| **Integration Approach** | Gọi trực tiếp trong giao dịch hủy lịch | Ghi outbox trong giao dịch, xử lý bất đồng bộ qua database | Phát sự kiện qua mạng, xử lý ở tiến trình khác |
| **Thay đổi API / data** | Thêm endpoint đề xuất; hợp đồng cũ giữ được nhưng thời gian phản hồi hủy lịch dài hơn | Thêm endpoint; hợp đồng và thời gian phản hồi cũ giữ nguyên; thêm 4 bảng | Thêm endpoint ở service mới; thêm hạ tầng; thêm 4 bảng hoặc CSDL riêng |
| **Requirement chính giải quyết** | US-09, US-05, US-06 · AC-09.1 → 09.6 · BR-01 → 03 | US-09, US-10, US-05, US-06, US-04, US-11, US-13 · toàn bộ AC-09, AC-05, AC-10 · BR-01 → 28 | Như B |
| **Requirement không đáp ứng tốt** | **AC-10.2, AC-10.8, BR-12**: không có request thì không ai chuyển người khi hết hạn. **AC-09.11**: lỗi chọn ứng viên có thể làm hỏng giao dịch hủy | AC-10.8 chỉ đáp ứng khi tiến trình chạy lại (chấp nhận) | Không, nhưng vi phạm NT-II |
| **Ưu điểm** | Đơn giản nhất, ít thành phần mới, không cần tác vụ nền | Luồng cũ gần như không đổi; hết hạn chạy đúng giờ; chịu được khởi động lại vì trạng thái nằm trong DB; không thêm dependency; tắt được bằng một cờ | Tách biệt, mở rộng độc lập, hợp nhiều kênh thông báo, khối lượng lớn |
| **Hạn chế** | Hết hạn không đúng giờ; hủy lịch chậm hơn; logic mới nằm trong service cũ, dễ vi phạm NT-III (service gọi service) | Thêm tác vụ nền (chưa từng có); độ trễ bằng chu kỳ quét; DB bị hỏi định kỳ | Thêm dependency runtime và hạ tầng, vi phạm NT-II và cam kết chạy bằng một lệnh; nhất quán giữa DB và broker khó |
| **Trade-off** | Đơn giản ↔ không đáp ứng hết hạn | Độ tin cậy, ít xâm lấn ↔ thêm một tác vụ nền và độ trễ vài giây | Khả năng mở rộng ↔ chi phí vận hành, vi phạm ràng buộc |
| **Risk / Assumption** | Rủi ro cao nhất: lỗi engine làm hủy lịch thất bại; deadlock vì khóa thêm trong giao dịch hủy | Giả định chạy một tiến trình ứng dụng; nếu chạy nhiều bản sao phải dùng `for update skip locked` (đã có trong thiết kế) | Giả định đội ngũ vận hành được broker; không phù hợp bản demo dạy học |

## 2. Chi tiết từng phương án

### Option A: Đồng bộ trong request
- `cancelAppointment` sau khi trả slot về `available` gọi luôn bước chọn ứng viên và ghi đề xuất trong cùng giao dịch.
- `GET /my-offers` và chấp nhận đề xuất kiểm tra `expires_at`; nếu quá hạn thì đánh dấu hết hạn và chọn người kế tiếp ngay trong request đó.
- **Lỗ hổng:** nếu không ai gọi API sau khi hết hạn, slot đứng yên. Không đáp ứng "chuyển người kế tiếp không cần nhân viên thao tác" (AC-10.2).

### Option B: Outbox + tác vụ nền cùng tiến trình
- Giao dịch hủy lịch và mở lại slot ghi thêm một dòng "slot trống" (vacancy).
- Một vòng lặp `setInterval` trong tiến trình Node mỗi vài giây: (1) đánh dấu đề xuất quá hạn bằng câu lệnh có điều kiện, (2) với mỗi slot trống chưa có đề xuất còn hiệu lực, khóa bằng `for update skip locked`, chọn ứng viên, tạo đề xuất.
- Chấp nhận, từ chối là endpoint mới, chạy trong giao dịch có khóa dòng.
- Thông báo là bảng trong DB; giao diện hỏi định kỳ.

### Option C: Dịch vụ riêng + message broker
- MedBook phát sự kiện `SlotVacated` lên broker sau commit (cần outbox hoặc chấp nhận mất sự kiện).
- Waitlist Service tiêu thụ, chọn ứng viên, đặt tin nhắn trễ X phút cho hết hạn.
- Chấp nhận đề xuất phải gọi lại MedBook để tạo lịch, nên cần API nội bộ hoặc giao dịch phân tán.

## 3. Cần xác nhận theo phương án

| Phương án | Phụ thuộc | Trạng thái |
| --- | --- | --- |
| A | Có chấp nhận hết hạn không đúng giờ không? | Trái AC-10.2 đã duyệt, coi như không chấp nhận |
| B | Chu kỳ quét bao nhiêu giây để đáp ứng BR-12 (≤ 60 giây)? | Chốt ở bước 3 |
| C | Có được thêm dependency runtime không? | Trái NT-II, cần Human quyết |

## 4. Human checkpoint

- [x] Ba phương án khác nhau về cách tổ chức (đồng bộ / bất đồng bộ qua DB / bất đồng bộ qua broker)
- [x] Mỗi phương án được đối chiếu với Requirement quan trọng; A hụt AC-10.2, AC-10.8
- [x] Không bỏ sót khả năng Reuse: cả ba dùng lại xác thực, repository, mẫu giao dịch
- [x] Thành phần mới chưa cần thiết: broker và worker riêng ở C
- [x] Phương án thay đổi quá lớn so với Requirement: C
- [x] Assumption ảnh hưởng tính khả thi: số bản sao ứng dụng (B), dependency (C)
