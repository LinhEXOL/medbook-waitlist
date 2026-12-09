# Bước 3: Architecture Evaluation and Decision

**Đầu vào:** `01-impact-analysis.md`, `02-architecture-alternatives.md`

> Các quyết định chốt ở mức workshop. Chưa có Software Architect thật phê duyệt.

## 1. Tiêu chí có ý nghĩa cho bài toán này

| Tiêu chí | Vì sao quan trọng ở đây | Trọng số |
| --- | --- | ---: |
| Độ tin cậy | Hết hạn phải xảy ra đúng giờ khi không ai thao tác (AC-10.2); không được hai người cùng có slot (BR-E03); chịu được khởi động lại (AC-10.8) | 20 |
| Phù hợp kiến trúc hiện tại | NT-I (không phá hợp đồng), NT-II (không thêm dependency), NT-III (phân lớp) là ràng buộc cứng | 15 |
| Độ đơn giản triển khai | Đội học viên, thời gian Day 3 có hạn | 10 |
| Khả năng bảo trì | Code dạy học, phải đọc được | 10 |
| Security & Privacy | Mức ưu tiên là dữ liệu sức khỏe (BR-24); xác thực demo yếu | 10 |
| Khả năng rollback | Tính năng mới không được kéo đổ luồng đặt, hủy lịch đang chạy | 10 |
| Thời gian triển khai | Phải xong trong Day 3 | 10 |
| Khả năng mở rộng | Bản demo một bệnh viện, tải thấp nên trọng số thấp | 5 |
| Chi phí vận hành | Chạy bằng `docker compose up` | 5 |
| Mức độ phù hợp với đội ngũ | Đội quen Node, SQL thuần | 5 |

Không dùng tiêu chí hiệu năng riêng: không có yêu cầu tải nào (Activity 1, R-15), nên gộp vào "Khả năng mở rộng".

## 2. Phân tích từng phương án

| | Option A | Option B | Option C |
| --- | --- | --- | --- |
| Điểm mạnh | Ít thành phần nhất; dễ hiểu | Luồng cũ gần như không đổi; hết hạn đúng giờ; trạng thái trong DB nên khởi động lại không mất; không thêm dependency | Mở rộng, cô lập lỗi tốt; sẵn sàng cho SMS/email |
| Hạn chế | Không đáp ứng AC-10.2, AC-10.8; logic mới đẩy vào service cũ, dễ thành service gọi service (NT-III) | Thêm tác vụ nền đầu tiên của hệ thống; độ trễ bằng chu kỳ quét | Vi phạm NT-II; thêm hạ tầng; giao dịch phân tán khi chấp nhận đề xuất |
| Trade-off quan trọng | Đơn giản đổi lấy sai requirement | Thêm một vòng lặp nền đổi lấy độ tin cậy | Khả năng mở rộng chưa cần đổi lấy chi phí lớn |
| Căn cứ | AC-10.2, AC-09.11; D-2 | D-1, D-2, D-4; NT-V | NT-II; HT-CMP-28 (một lệnh chạy) |
| Risk / Assumption | Deadlock do khóa thêm trong giao dịch hủy | Giả định một tiến trình; nhiều bản sao vẫn đúng nhờ `skip locked` và chỉ mục duy nhất | Đội phải vận hành broker |

## 3. Trade-off Matrix

Điểm 1–5 cho mỗi tiêu chí. Tổng = Σ(điểm × trọng số) / 5, thang 100.

| Tiêu chí | Trọng số | Phương án A | Phương án B | Phương án C |
| --- | ---: | ---: | ---: | ---: |
| Phù hợp kiến trúc hiện tại | 15 | 4 | 5 | 1 |
| Độ đơn giản triển khai | 10 | 4 | 3 | 1 |
| Khả năng bảo trì | 10 | 3 | 4 | 3 |
| Khả năng mở rộng | 5 | 2 | 3 | 5 |
| Độ tin cậy | 20 | 1 | 4 | 4 |
| Security & Privacy | 10 | 4 | 4 | 3 |
| Chi phí vận hành | 5 | 5 | 5 | 1 |
| Khả năng rollback | 10 | 3 | 4 | 2 |
| Mức độ phù hợp với đội ngũ | 5 | 5 | 4 | 2 |
| Thời gian triển khai | 10 | 4 | 3 | 1 |
| **Tổng điểm** | **100** | **64** | **79** | **47** |

**AI recommendation:** Option B. Đây là phương án duy nhất đáp ứng đủ AC-10.2 và AC-10.8 mà không vi phạm NT-II, và luồng hủy lịch, mở lại slot chỉ thêm một lệnh ghi.

## 4. Phản biện độc lập (Architecture Reviewer)

| Phản biện | Đánh giá | Xử lý |
| --- | --- | --- |
| Giả định "một tiến trình" chưa chắc đúng khi triển khai thật | Hợp lý | Thiết kế B dùng `for update skip locked` và chỉ mục duy nhất nên vẫn đúng với nhiều bản sao |
| Tác vụ nền chết lặng lẽ nếu một lần chạy ném lỗi | Rủi ro bị bỏ sót | Mỗi lần chạy bọc try/catch, ghi log, không dừng vòng lặp (SR-07) |
| Quét DB định kỳ tốn tài nguyên | Thấp ở quy mô demo | Truy vấn có chỉ mục theo trạng thái; chu kỳ 10 giây |
| Ghi outbox trong giao dịch hủy làm hủy lịch phụ thuộc bảng mới | Hợp lý | Chỉ là một lệnh INSERT đơn giản; lỗi chọn ứng viên xảy ra sau, ngoài giao dịch hủy, nên AC-09.11 vẫn đúng |
| Khi nào C tốt hơn? | | Khi cần SMS/email có thử lại, nhiều cơ sở bệnh viện, hoặc tách đội phát triển. Khi đó outbox của B là bước đệm: chỉ cần thêm bộ phát lên broker |
| Khi nào A đủ? | | Nếu bệnh viện chấp nhận nhân viên tự bấm "chuyển người kế tiếp". Trái US-10 đã duyệt |
| Câu hỏi cho Architect | | (1) Có cần tắt nhanh tính năng không? (2) Độ trễ gửi đề xuất bao nhiêu là chấp nhận được? (3) Có chạy nhiều bản sao ứng dụng không? |

## 5. Chốt các điểm Cần xác nhận từ bước 1

| # | Quyết định |
| --- | --- |
| C-1 | Mỗi bệnh nhân tối đa **một lượt chờ đang hoạt động cho mỗi chuyên khoa**; thêm trùng trả 409. Chặn bằng chỉ mục duy nhất từng phần |
| C-2 | Slot trống được xử lý chậm nhất **một chu kỳ quét (10 giây)**; cùng giới hạn 60 giây với BR-12 |
| C-3 | Thông báo lưu vĩnh viễn trong phạm vi demo, **không** có trạng thái đã đọc ở MVP |

## 6. Architecture Decision

| Nội dung | Quyết định của nhóm |
| --- | --- |
| Phương án AI đề xuất cao nhất | Option B (79/100) |
| Phương án nhóm lựa chọn | **Option B: Transactional outbox trong PostgreSQL + Offer Engine chạy nền trong cùng tiến trình Node** |
| Lý do lựa chọn | Đáp ứng đủ US-09, US-10, US-05 và các AC hết hạn; giữ nguyên 16 endpoint và 14 test (NT-I); không thêm dependency (NT-II); DB là nguồn sự thật nên chịu được khởi động lại; tận dụng mẫu giao dịch khóa dòng sẵn có (ADR-004) |
| Trade-off chấp nhận | Thêm tác vụ nền đầu tiên của hệ thống; đề xuất đến chậm tối đa 10 giây; DB bị quét định kỳ; không mở rộng độc lập được như C |
| Rủi ro còn lại | Tiến trình chết thì đề xuất ngừng chạy đến khi khởi động lại (không có chính sách restart, `context/boi-canh-chung/07-phi-chuc-nang-va-cau-hinh.md` §2); seed ghi đè có thể đụng slot đang có đề xuất (HT-GAP-01); thông báo chỉ trong ứng dụng nên người không mở ứng dụng mất lượt (Activity 1, R-13) |
| Giả định cần theo dõi | Một tiến trình ứng dụng; tải thấp; X = 15 phút luôn nhỏ hơn 30 phút sát giờ (BR-21) |
| Cờ tắt tính năng | `WAITLIST_ENGINE_ENABLED=false` dừng tác vụ nền; luồng đặt, hủy lịch không bị ảnh hưởng |

**Nguyên tắc thiết kế kèm theo quyết định**
1. Offer Engine là một module tác vụ nền, chỉ gọi xuống repository; không service nào gọi service khác (NT-III).
2. Luồng cũ chỉ ghi outbox trong giao dịch sẵn có; chọn ứng viên luôn chạy ngoài giao dịch hủy lịch.
3. Không giữ trạng thái nghiệp vụ trong bộ nhớ; mọi trạng thái nằm trong DB.
4. Thứ tự khóa cho code mới: `slot_vacancies` → `slot_offers` → `slots` → `appointments`.

## 7. Human checkpoint

- [x] Đã rà soát kết quả đánh giá của AI và phần phản biện
- [x] Đã thảo luận trade-off giữa ba phương án
- [x] Đã xét nguồn lực (đội học viên), thời gian (Day 3), ngân sách (không hạ tầng mới), chiến lược (outbox mở đường sang C)
- [x] Đã chọn phương án cuối cùng: B
- [x] Đã ghi rủi ro chấp nhận và giả định cần theo dõi
