# Bước 3: Architecture Evaluation and Decision

Chức năng: **Dynamic Appointment Rescheduling & Waiting List Management** (MedBook). Vai trò: Software Architect (AI), chỉ phân tích và khuyến nghị; quyết định cuối cùng thuộc Human (Software Architect của nhóm).

## Phạm vi

- Input: `ImpactAnalysis.md` (Task-specific Context, ma trận dòng 1..35, RK-1..RK-14, OQ-01..OQ-13 kèm quyết định Human), `ArchitectureAlternatives.md` (Option A, B, C, 14 điểm chung bắt buộc, Human Checkpoint "Duyệt có điều kiện" và 8 câu hỏi mang sang Bước 3), Requirement Context Activity 1 (BR-13..BR-44, Q51 Open, R-01..R-20). Current System Context chỉ tra khi cần: file 10 (nguyên tắc I..VIII), file 07 (vận hành), file 01 (không có tác vụ nền), ADR-006, `slotService.js`, `server.js`.
- Đối tượng đánh giá: ba phương án đúng như đã duyệt ở Bước 2. **Không** đánh giá lại các điểm chung 1..14 (giữ chỗ bằng `booked` theo BR-22, không đổi `slotSelect`, `updateSlot` vào giao dịch, sửa `seed.js`, múi giờ, tham số env, update có điều kiện, chọn bệnh nhân Reuse HT-API-02...) vì chúng giống nhau ở cả ba phương án và không làm thay đổi thứ hạng.
- Điều kiện từ Human Checkpoint Bước 2 được xử lý ở đây: câu hỏi 1 (ngoại lệ nguyên tắc III cho A), 2 (Q51 và quét bù của A / B), 3 (định nghĩa "slot trống chưa được xét" của BR-39) được xét **trước** khi chấm A và B (mục 2.1, 2.2); câu hỏi 4..8 được trả lời dưới dạng khuyến nghị ở mục 4.
- Không thêm Requirement hay BR. Chỗ thiếu thông tin ghi **Cần xác nhận**.

---

## 1. Tiêu chí đánh giá

### 1.1 Cách chọn tiêu chí

Một tiêu chí chỉ được giữ nếu (a) nó gắn với một Requirement, nguyên tắc bất biến hoặc rủi ro cụ thể của bài toán, và (b) ba phương án **khác nhau đáng kể** theo tiêu chí đó. Tiêu chí mà ba phương án giống hệt nhau thì không giúp quyết định, nên đặt trọng số 0% (vẫn chấm để giữ đúng template đề bài).

Quan sát định hướng từ Bước 1, 2: cả ba phương án đều phủ 13 story Must (Human Checkpoint Bước 2, câu 2), dùng cùng endpoint mới, cùng dữ liệu nghiệp vụ, cùng cơ chế giữ chỗ. Khác biệt thật nằm ở **cơ chế phối hợp** (gọi trực tiếp / bus trong bộ nhớ / hàng đợi bền), **mô hình tiến trình** và **độ bền của sự kiện "slot vừa trống"**. Vì vậy trọng số dồn vào các tiêu chí chịu ảnh hưởng của ba khác biệt này.

### 1.2 Tiêu chí được chọn và trọng số đề xuất

| # | Tiêu chí (ánh xạ hàng template) | Nội dung đo trong bối cảnh MedBook | Trọng số | Lý do chọn và mức trọng số |
|---|---|---|---|---|
| 1 | **Độ tin cậy** (Reliability và Data Consistency) | BR-39 (slot trống chưa xét được phát hiện và xét lại, dữ liệu còn sau restart), BR-23 (hết hạn ≤ 1 phút, không phụ thuộc truy cập), BR-35 (lỗi chức năng mới không hoàn tác thao tác gốc), BR-27 / BR-17 (không mời vào slot đã thu hồi, Q51), AC-06.10 và BR-40 (xử lý trùng chỉ một lần thắng), RK-1 (deadlock) | **25%** | Cao nhất vì đây là chỗ ba phương án khác nhau nhiều nhất và là rủi ro nghiệp vụ trực tiếp: mời sai người, giữ slot vô hạn, bỏ sót slot trống đều làm hỏng mục tiêu "lấp slot trống" của BusinessProblem. Human Checkpoint Bước 2 chỉ ra Q51 / BR-39 có thể làm A, B mời vào slot vừa thu hồi |
| 2 | **Phù hợp kiến trúc hiện tại** (gộp: mức thay đổi hệ thống hiện tại, Reuse, backward compatibility) | Nguyên tắc I (16 endpoint, 14 test), II (không dependency), III (service không gọi service), ADR-006 (khuôn mẫu tầng), mức xâm lấn vào `appointmentService`, `slotService` | **20%** | File 10 là ràng buộc **bất biến**, có hiệu lực cao hơn mọi tài liệu khác; vi phạm phải có lý do và nêu vì sao bỏ phương án đơn giản hơn. A vi phạm III theo nghĩa đen (Bước 2 đã xác nhận). Không để 30% vì cả ba đều giữ I, II; chỉ III và mức xâm lấn khác nhau |
| 3 | **Khả năng bảo trì** (gộp khả năng kiểm thử) | Một thành phần chịu trách nhiệm duy nhất cho BR-17..BR-27 (nguyên tắc VI), đọc được luồng (mục tiêu dạy học, ADR-006 lý do 1), test tất định từ AC và test đồng thời (nguyên tắc VIII) | **15%** | MedBook là bản demo dạy học: "người học cần thấy đâu là nghiệp vụ" (ADR-006). Phụ thuộc ngầm và test bất đồng bộ là chi phí lâu dài thật |
| 4 | **Khả năng mở rộng** (hiểu hẹp theo NFR thật) | BR-41 (endpoint cũ chậm thêm ≤ 1 giây ở 500 mục chờ hoạt động), OQ-06 (an toàn khi chạy nhiều tiến trình), thêm loại sự kiện sau này | **10%** | Không xét "scale lớn" chung chung vì hệ thống là demo 6 bảng; chỉ giữ phần có Requirement đo được (BR-41, AC-06.10 / OQ-06) |
| 5 | **Độ đơn giản triển khai** | Số thành phần mới, số điểm sửa vào code cũ, số cơ chế kỹ thuật dễ sai (bus hoãn + bắt lỗi, `skip locked`, nạp lại hẹn giờ) | **10%** | Có ý nghĩa vì người làm là nhóm học viên và nguyên tắc I coi "hỏng 14 test là chưa xong"; nhưng không nên trội hơn độ tin cậy vì độ phức tạp ở đây vẫn ở mức vài file |
| 6 | **Chi phí vận hành** | Số tiến trình phải chạy / giám sát, tương tác với `docker compose up` một lệnh, compose không có `restart` policy và không kiểm sức khỏe `app` (file 07) | **10%** | Khác biệt rõ (C thêm tiến trình thứ hai) và gắn với rủi ro "worker chết âm thầm" làm vỡ BR-23 / BR-41 |
| 7 | **Khả năng rollback** | Tắt được chức năng mới nhanh mà không ảnh hưởng 16 endpoint cũ; mức phải hoàn tác code trong service cũ | **5%** | Có lý do (file 10: "không có môi trường thử riêng; hỏng hệ thống đang chạy là hỏng buổi học"), nhưng cả ba chỉ thêm bảng mới, không đổi `slots`, `appointments`, nên chênh lệch nhỏ |
| 8 | **Mức độ phù hợp với đội ngũ** | Mức quen thuộc với khuôn mẫu đang có (giao dịch đồng bộ ADR-004) so với khái niệm mới (bất đồng bộ trong Node, outbox, `skip locked`) | **5%** | Có ảnh hưởng nhưng **thiếu dữ liệu** về năng lực thực tế của nhóm (Cần xác nhận), và phần lớn đã phản ánh trong "Độ đơn giản" và "Bảo trì", nên chỉ 5% |
| 9 | **Security & Privacy** | BR-30 (API bệnh nhân không lộ ưu tiên / ghi chú), BR-31 (kiểm sở hữu ở service), R-08 (xác thực demo đã chấp nhận), lỗi tiếng Việt không lộ SQL (BR-41) | **0%** | Giữ hàng theo template nhưng **không phân biệt**: cả ba có cùng tập endpoint mới, cùng `demoAuth` / `requireRole`, cùng kiểm sở hữu ở service, cùng cách dịch lỗi DB (OQ-03). Cơ chế phối hợp nội bộ không lộ ra ngoài. Đây là yêu cầu bắt buộc phải đạt ở Bước 4, không phải yếu tố lựa chọn |
| 10 | **Thời gian triển khai** | Công sức ước lượng để hoàn tất | **0%** | Giữ hàng theo template nhưng **trùng lặp** với "Độ đơn giản triển khai" (cùng động lực: số thành phần, số điểm sửa), cộng thêm sẽ đếm hai lần. Ngoài ra **không có thông tin hạn chót** trong Requirement Context (Cần xác nhận). Nếu Human có hạn chót cứng, xem kịch bản độ nhạy ở mục 3.3 |
| | **Tổng** | | **100%** | |

### 1.3 Tiêu chí trong danh sách gợi ý bị bỏ hoặc gộp

| Tiêu chí gợi ý | Xử lý | Lý do |
|---|---|---|
| Mức độ đáp ứng Requirement | **Bỏ khỏi ma trận như tiêu chí riêng** | Cả ba phủ đủ 13 Must, US-03, US-13, US-14, US-19 (Bước 2, mục 3 và Human Checkpoint câu 2). Phần khác nhau thật là NFR (BR-23, BR-35, BR-39, BR-41) và BR-27 / Q51, đã được đo trong "Độ tin cậy" và "Khả năng mở rộng". Chấm riêng sẽ đếm hai lần |
| Mức độ thay đổi hệ thống hiện tại; Reuse và backward compatibility | **Gộp** vào "Phù hợp kiến trúc hiện tại" | Cùng gốc là nguyên tắc I, III và mức xâm lấn service cũ; Reuse repository / middleware / frontend giống nhau ở cả ba (Bước 2, bảng mục 3) |
| Maintainability và Scalability | **Tách** thành hai hàng template "Khả năng bảo trì", "Khả năng mở rộng" | Hai khía cạnh có trọng lượng khác nhau (15% và 10%) |
| Implementation và Operational Complexity | **Tách** thành "Độ đơn giản triển khai" và "Chi phí vận hành" | C đơn giản về logic nhưng nặng về vận hành; gộp lại sẽ che mất trade-off này |
| Testability | **Gộp** vào "Khả năng bảo trì" | Nguyên tắc VIII là một phần của bảo trì lâu dài; không đủ khác biệt để thành hàng riêng (A tất định tự nhiên, B và C cần hook `drain()` / `tick()`) |

---

## 2. Phân tích từng phương án

### 2.0 Xử lý trước ba câu hỏi điều kiện của Bước 2

| Câu hỏi Bước 2 | Phân tích của AI | Hệ quả cho việc chấm |
|---|---|---|
| (1) Có chấp nhận ngoại lệ nguyên tắc III cho `vacancyCore` (A) không? | Đoạn cuối file 10 cho phép vi phạm **nếu** giải thích lý do và nêu vì sao phương án đơn giản hơn bị bỏ. Ở đây có hai phương án **không** vi phạm (B, C) với độ phức tạp cùng cỡ, nên lý do "không có cách nào khác" không đứng được. ADR-006 cũng ghi "service bắt đầu gọi lẫn nhau nhiều là dấu hiệu ranh giới đang sai" | AI chấm A theo giả định **chưa có ngoại lệ** (điểm thấp ở "Phù hợp kiến trúc"). Kịch bản độ nhạy (mục 3.3) tính lại nếu Human chấp nhận ngoại lệ. Quyết định chấp nhận hay không: **Human** |
| (2) Q51 Open: nếu slot sau thu hồi là `available`, A / B có cách nào để quét bù không mời lại slot đã thu hồi / không lấp được, khi không đổi cấu trúc `slots`, `appointments`? | `slots` không có cột thời điểm thay đổi, `appointments` không có thời điểm hủy (Bước 2). Cách duy nhất để A / B phân biệt "hủy mới chưa xét" với "đã thu hồi / không lấp được" là **ghi một dấu "cần xét" ngay trong giao dịch gốc** vào bảng mới. Làm vậy thì A / B có đúng thành phần lõi của C (outbox), chỉ khác nơi tiêu thụ. Nói cách khác, để đạt BR-39 + BR-27 bất kể Q51, A và B phải **hội tụ về C** | AI chấm A, B theo đúng mô tả đã duyệt (không có dấu bền), nên "Độ tin cậy" thấp. Biến thể "A / B + dấu bền" không được chấm riêng vì nó chính là C với cách tiêu thụ khác |
| (3) Định nghĩa "slot trống chưa được xét" (BR-39) | Với A / B phải suy luận từ trạng thái hiện tại (slot `available`, ≥ ngưỡng sát giờ, có mục chờ phù hợp, không có lần trống đang mở), dễ bao trùm cả slot không lấp được và slot thu hồi. Với C có định nghĩa vận hành rõ: "**sự kiện có `processed_at` rỗng**" | Định nghĩa của C đề xuất cho Human xác nhận (mục 4.4). A, B giữ trạng thái **Cần xác nhận** và bị trừ điểm tin cậy |

### 2.1 Option A: Mở rộng tại chỗ, xử lý đồng bộ trong request

**Điểm mạnh**

- Ít thành phần nhất: không event bus, không bảng hàng đợi, không vòng nền ngoài hẹn giờ (Bước 2, A "Extend / New"). Đội quen mẫu giao dịch đồng bộ ADR-004 đọc được ngay.
- Kiểm thử tất định tự nhiên: test gọi HT-API-16 rồi kiểm đề xuất ngay, phù hợp nguyên tắc VIII cho AC-05.x, AC-06.x mà không cần hook.
- Đề xuất xuất hiện gần như tức thì, vượt yêu cầu "trong 1 phút" của BR-41 (vế 1).
- Chạy một tiến trình, không đổi `docker-compose.yml`: chi phí vận hành thấp nhất.

**Hạn chế**

- **Vi phạm nguyên tắc III theo nghĩa đen** (Bước 2, mục 4.1): `vacancyCore` chứa BR-18..BR-22 và mở giao dịch, được 4 service import. Chỉ khả thi khi có ADR ngoại lệ, mà lý do ngoại lệ yếu vì B, C tồn tại (mục 2.0).
- **Xâm lấn sâu nhất vào code cũ**: thêm tx2 vào `cancelAppointment`, `createSlot`, `updateSlot`; rủi ro hồi quy 14 test cao nhất (nguyên tắc I).
- **BR-41 vế 2 chưa chứng minh được**: HT-API-10, 11, 16 chậm thêm đúng bằng thời gian chọn ứng viên, tỷ lệ với số mục chờ phù hợp; chưa có cách đo ở 500 mục chờ (R-15, RK-12).
- **BR-39 yếu**: khoảng hở giữa commit tx1 và tx2; lỗi tx2 bị nuốt thì slot chỉ được xét lại ở lần khởi động sau (không có vòng thử lại). Quét bù khi `start()` dựa trên suy luận, có thể mời lại slot "không lấp được" (US-17) hoặc slot vừa thu hồi nếu Q51 = `available` (trái BR-27).
- RK-1 cao nhất: tx2 chạy trong nhiều request song song, tăng cạnh tranh khóa slot / đề xuất / mục chờ.

**Trade-off quan trọng**: đổi **đơn giản, tất định, tức thì** lấy **vi phạm III + độ trễ endpoint cũ + độ bền sự kiện yếu**. Điểm mạnh lớn nhất (đơn giản) bị bào mòn khi phải thêm dấu bền để sửa BR-39 (mục 2.0 câu 2).

**Risk / Assumption ảnh hưởng quyết định**

- Assumption: Human chấp nhận ADR ngoại lệ III. Nếu không, A bị loại về ràng buộc, bất kể điểm.
- Assumption: thời gian chọn ứng viên ở 500 mục chờ < 1 giây (chưa đo, R-15).
- Risk: `setTimeout` không `unref()` giữ `node --test` sống tới 30 phút (Bước 2).
- Risk: Q51 = `available` làm quét bù trái BR-27.

**Thông tin còn thiếu cần Human xác nhận**: quyết định ngoại lệ III; cách đo và kết quả đo BR-41; Q51; định nghĩa BR-39.

### 2.2 Option B: Service mới cùng tiến trình, event bus trong bộ nhớ, quét định kỳ

**Điểm mạnh**

- Service cũ gần như không đổi (1 dòng emit sau commit), rủi ro 14 test thấp; endpoint cũ không chậm thêm (BR-41 vế 2 gần như chắc chắn đạt).
- Một chủ sở hữu duy nhất cho BR-17..BR-27 (`offerService`), đúng nguyên tắc VI; không vi phạm III theo nghĩa đen.
- Vòng quét `setInterval` vừa xử lý hết hạn (BR-23) vừa tự sửa sai cho lần trống bị bỏ sót trong một chu kỳ (tốt hơn A, nơi chỉ sửa khi khởi động).
- Rollback dễ: không đăng ký listener và không chạy `setInterval` là tắt chức năng, service cũ emit vào khoảng không.

**Hạn chế**

- **Phụ thuộc ngầm**: đọc `cancelAppointment` không thấy ai xử lý tiếp; đi ngược mục tiêu dạy học của ADR-006. Bước 2 ghi **Cần xác nhận** Architect có chấp nhận event bus như cơ chế phối hợp không.
- **Sự kiện không bền**: mất khi tiến trình chết hoặc handler lỗi trước khi ghi lần trống. Vòng quét phải suy luận "slot trống chưa xét" **mỗi chu kỳ**, nên lỗi suy luận (mời lại slot không lấp được; mời vào slot vừa thu hồi nếu Q51 = `available`) xảy ra thường xuyên hơn A, không chỉ khi khởi động.
- **Bẫy kỹ thuật dễ sai**: `EventEmitter.emit` gọi listener đồng bộ; bus phải hoãn bằng `setImmediate` và bắt cả lỗi đồng bộ lẫn promise bị từ chối, nếu không có thể trả 500 cho thao tác đã commit (trái BR-35, nguyên tắc I) hoặc dừng tiến trình Node 20.
- Test bất đồng bộ cần `drain()` / `sweep()`; phải cẩn thận để không thành "test từ code" (nguyên tắc VIII).

**Trade-off quan trọng**: đổi **độ trễ endpoint cũ và mức xâm lấn** (thắng A) lấy **phụ thuộc ngầm và độ bền sự kiện yếu** (thua C). B tốt hơn A ở "phù hợp kiến trúc" và "mở rộng" nhưng **không giải quyết được** vấn đề cốt lõi BR-39 / Q51 mà Human Checkpoint Bước 2 nêu.

**Risk / Assumption ảnh hưởng quyết định**

- Assumption: Architect chấp nhận event bus trong bộ nhớ là cơ chế phối hợp hợp lệ theo ADR-006.
- Assumption: Q51 = chặn giờ và BR-39 được định nghĩa hẹp; nếu không, vòng quét có nguy cơ trái BR-27 mỗi chu kỳ.
- Risk: chu kỳ quét phải < 1 phút (BR-23, BR-41); OQ-06 nhiều tiến trình chỉ chậm hơn, vẫn đúng nhờ BR-40.

**Thông tin còn thiếu cần Human xác nhận**: chấp nhận event bus; Q51; định nghĩa BR-39; chu kỳ quét.

### 2.3 Option C: Outbox trong DB và worker

**Điểm mạnh**

- **Tuân thủ nguyên tắc III và ADR-006 rõ nhất**: service cũ → repository (ghi sự kiện); worker là entry point gọi `offerService`, giống vai trò route; không phụ thuộc ngầm (Bước 2, mục 4.1).
- **Độ bền sự kiện cao nhất, giải quyết BR-39 mà không cần suy luận**: sự kiện ghi cùng giao dịch gốc nên "slot trống" và "sự kiện cần xét" không lệch nhau; "chưa xét" = `processed_at` rỗng. **Độc lập với Q51**: thu hồi không ghi sự kiện nên slot thu hồi không bao giờ bị mời lại dù Q51 chọn `available` hay chặn giờ; slot "không lấp được" đã có sự kiện xử lý xong nên cũng không bị xét lại (US-17, BR-27, BR-17).
- BR-41 vế 2: endpoint cũ chỉ thêm 1 câu INSERT. BR-23: hết hạn không phụ thuộc truy cập web. AC-06.10, BR-40: `skip locked` + update có điều kiện + chỉ mục duy nhất; thiết kế sẵn cho OQ-06.
- RK-1 thấp nhất: một worker xử lý tuần tự, request web chỉ còn chấp nhận / từ chối / thu hồi / BR-33 cạnh tranh khóa.
- Test tất định qua `worker.tick()`, không cần chờ.
- Bảng sự kiện đã xử lý là dấu vết đo lường bổ trợ cho BR-44.

**Hạn chế**

- **Chi phí vận hành cao nhất ở bản mặc định**: thêm tiến trình thứ hai và service compose, trong khi compose không có `restart` policy và không kiểm sức khỏe `app` (file 07); worker chết âm thầm thì không có hết hạn, không có đề xuất, vỡ BR-23 / BR-41 mà không ai biết. Hai tiến trình cùng khởi động phải xử lý thứ tự migrate.
- **Nhiều thành phần nhất**: bảng `vacancy_events`, `vacancyEventRepository`, `worker.js`, thêm giao dịch cho `createSlot` (hiện chỉ gọi `query` của pool) và `updateSlot`.
- **BR-35 cần diễn giải**: INSERT sự kiện nằm trong giao dịch gốc; nếu INSERT lỗi thì thao tác gốc bị hoàn tác. BR-35 nói "tạo đề xuất là giao dịch tách", ghi sự kiện không phải tạo đề xuất, nhưng có thể bị xem là lệch tinh thần. Rủi ro thực tế thấp (INSERT một dòng không có ràng buộc nghiệp vụ), nhưng vẫn **Cần xác nhận**.
- Độ trễ tạo đề xuất = chu kỳ poll (phải < 1 phút), cộng với frontend không tự làm mới (RK-13).

**Trade-off quan trọng**: đổi **độ tin cậy, tuân thủ phân lớp, độc lập với Q51** lấy **chi phí vận hành và số thành phần**. Trade-off vận hành có thể giảm mạnh bằng **biến thể triển khai đã nêu ở Bước 2**: chạy vòng lặp worker trong `start()` của tiến trình web (gọi là **C'**). C' giữ nguyên kiến trúc hàng đợi bền, chỉ mất tính cô lập lỗi; worker không thể "chết âm thầm" riêng vì chết cùng web (lỗi lộ ra ngay), không cần service compose, không có vấn đề thứ tự migrate. Test vẫn dùng `app` không qua `start()`, nên vòng lặp không chạy trong test.

**Risk / Assumption ảnh hưởng quyết định**

- Assumption: Human chấp nhận INSERT sự kiện trong giao dịch gốc theo BR-35.
- Risk bỏ sót ở Bước 2 (AI bổ sung): (a) **xử lý lặp**: worker chết sau khi tạo đề xuất nhưng trước khi đánh dấu `processed_at` sẽ xử lý lại; cần đánh dấu sự kiện **cùng giao dịch** với việc tạo đề xuất, và chỉ mục BR-40 là lớp chặn cuối. (b) **sự kiện "độc"**: một sự kiện lỗi mãi sẽ bị thử lại mỗi chu kỳ; cần cách ghi nhận lỗi / số lần thử (chi tiết dữ liệu ở Bước 4, **Cần xác nhận**). (c) **sự kiện cũ**: giữa lúc ghi sự kiện và lúc worker xử lý, slot có thể đã được đặt thường (HT-API-12) hoặc bị chặn; `processEvent` phải khóa và kiểm lại trạng thái slot, không tin trạng thái lúc ghi.
- Risk: `resetData()` phải truncate cả bảng sự kiện (điểm chung 7).

**Thông tin còn thiếu cần Human xác nhận**: BR-35 với INSERT trong giao dịch gốc; chọn C hay C'; cơ chế giám sát tối thiểu (nếu chọn C tách tiến trình); chu kỳ poll; xử lý sự kiện lỗi lặp lại.

---

## 3. Trade-off Matrix (AI chấm)

Thang điểm: 1 = rất kém, 2 = kém, 3 = trung bình, 4 = tốt, 5 = rất tốt (điểm cao luôn là tốt hơn, kể cả với "Chi phí vận hành" và "Thời gian triển khai"). Option C được chấm theo **bản mặc định của Bước 2** (worker tiến trình riêng); biến thể C' tính riêng ở 3.3.

### 3.1 Ma trận

| Tiêu chí | Trọng số | Phương án A | Phương án B | Phương án C |
|---|---|---|---|---|
| Phù hợp kiến trúc hiện tại | 20% | 2 | 3 | 4 |
| Độ đơn giản triển khai | 10% | 4 | 3 | 2 |
| Khả năng bảo trì | 15% | 3 | 3 | 4 |
| Khả năng mở rộng | 10% | 2 | 4 | 5 |
| Độ tin cậy | 25% | 2 | 2 | 4 |
| Security & Privacy | 0% (không phân biệt, xem 1.2 #9) | 4 | 4 | 4 |
| Chi phí vận hành | 10% | 5 | 4 | 2 |
| Khả năng rollback | 5% | 3 | 4 | 4 |
| Mức độ phù hợp với đội ngũ | 5% | 4 | 3 | 3 |
| Thời gian triển khai | 0% (trùng "Độ đơn giản", thiếu hạn chót, xem 1.2 #10) | 4 | 3 | 2 |
| **Tổng điểm** (có trọng số, thang 5) | **100%** | **2,80** | **3,00** | **3,65** |

**Công thức**: Tổng = Σ (trọng số × điểm) / 100, cộng theo thứ tự hàng của bảng.

- A = (20×2 + 10×4 + 15×3 + 10×2 + 25×2 + 0×4 + 10×5 + 5×3 + 5×4 + 0×4) / 100 = (40 + 40 + 45 + 20 + 50 + 0 + 50 + 15 + 20 + 0) / 100 = 280 / 100 = **2,80**
- B = (20×3 + 10×3 + 15×3 + 10×4 + 25×2 + 0×4 + 10×4 + 5×4 + 5×3 + 0×3) / 100 = (60 + 30 + 45 + 40 + 50 + 0 + 40 + 20 + 15 + 0) / 100 = 300 / 100 = **3,00**
- C = (20×4 + 10×2 + 15×4 + 10×5 + 25×4 + 0×4 + 10×2 + 5×4 + 5×3 + 0×2) / 100 = (80 + 20 + 60 + 50 + 100 + 0 + 20 + 20 + 15 + 0) / 100 = 365 / 100 = **3,65**

### 3.2 Lý do từng điểm

| Tiêu chí | A | B | C |
|---|---|---|---|
| Phù hợp kiến trúc hiện tại | 2: vi phạm III theo nghĩa đen (cần ADR ngoại lệ), sửa sâu 3 hàm service cũ, làm chậm HT-API-10, 11, 16; vẫn giữ I, II | 3: giữ III theo nghĩa đen, service cũ chỉ thêm 1 dòng emit; trừ điểm vì phụ thuộc ngầm, là kiểu phối hợp chưa có tiền lệ trong ADR-006 | 4: service → repository, worker → service đúng khuôn tầng; trừ 1 vì thêm loại thành phần mới (tiến trình + bảng hàng đợi) và phải thêm giao dịch cho `createSlot` |
| Độ đơn giản triển khai | 4: ít thành phần nhất; trừ 1 vì phải lặp tx2 ở 3 nơi và nạp lại hẹn giờ khi `start()` | 3: bus phải hoãn + bắt lỗi, vòng quét, hook `drain()` | 2: bảng, repository, worker, `skip locked`, service compose, thứ tự migrate, giao dịch mới cho `createSlot` |
| Khả năng bảo trì | 3: test tất định (cộng), nhưng điểm kích hoạt rải ở 3 service và có ngoại lệ III phải nhớ (trừ) | 3: một chủ sở hữu BR-17..27 (cộng), luồng ngầm khó lần và test bất đồng bộ (trừ) | 4: một chủ sở hữu, luồng tường minh qua dữ liệu, test tất định qua `tick()`; trừ 1 vì nhiều file hơn |
| Khả năng mở rộng | 2: độ trễ endpoint cũ tăng theo số mục chờ, BR-41 vế 2 chưa chứng minh; hẹn giờ bị nạp trùng khi nhiều tiến trình | 4: endpoint cũ không chậm; nhiều tiến trình vẫn đúng nhưng sự kiện chỉ tới tiến trình phát | 5: endpoint cũ thêm 1 INSERT; thiết kế sẵn nhiều worker (`skip locked`); thêm loại sự kiện dễ |
| Độ tin cậy | 2: khoảng hở tx1 / tx2, không thử lại tới lần khởi động sau, quét bù suy luận có thể trái BR-27 (Q51), RK-1 cao nhất | 2: sự kiện bộ nhớ mất khi crash / handler lỗi, suy luận "chưa xét" mỗi chu kỳ có thể trái BR-27 (Q51); bus sai cách có thể làm dừng tiến trình. Có tự sửa trong chu kỳ (hơn A) nhưng rủi ro mời sai thường xuyên hơn (kém A), nên bằng điểm | 4: không mất sự kiện, độc lập Q51, `skip locked` + BR-40, RK-1 thấp; trừ 1 vì phụ thuộc worker còn sống (bản tách tiến trình, không restart policy) và rủi ro xử lý lặp / sự kiện độc phải thiết kế kỹ |
| Security & Privacy | 4: như nhau ở cả ba (cùng endpoint, cùng `demoAuth`, kiểm sở hữu ở service, R-08 đã chấp nhận); không 5 vì xác thực demo giả mạo được | 4 | 4 |
| Chi phí vận hành | 5: một tiến trình, không vòng nền ngoài hẹn giờ | 4: một tiến trình, thêm truy vấn quét mỗi 15..30 giây | 2: tiến trình thứ hai, cần giám sát khi compose không có restart / healthcheck cho app |
| Khả năng rollback | 3: phải hoàn tác code trong 3 hàm service cũ (có thể đặt cờ env bỏ qua tx2, nhưng code cũ vẫn đã bị sửa nhiều) | 4: không đăng ký listener / không chạy quét là tắt; service cũ chỉ còn 1 dòng emit vô hại | 4: dừng worker là tắt; service cũ vẫn ghi sự kiện vô hại; bảng mới không ảnh hưởng 16 endpoint |
| Mức độ phù hợp với đội ngũ | 4: giống mẫu giao dịch đồng bộ đã quen (ADR-004) | 3: bất đồng bộ trong Node nhiều bẫy (emit đồng bộ, unhandled rejection) | 3: outbox, `skip locked` là khái niệm mới nhưng tường minh, dễ giải thích bằng SQL |
| Thời gian triển khai | 4 | 3 | 2 (cùng động lực với "Độ đơn giản") |

### 3.3 Phân tích độ nhạy

| Kịch bản | A | B | C | C' (worker chạy trong tiến trình web) | Ghi chú |
|---|---|---|---|---|---|
| Trọng số đề xuất (3.1) | 2,80 | 3,00 | 3,65 | **3,95** | C' khác C ở: Độ đơn giản 3, Chi phí vận hành 4, Thời gian 3 (các hàng khác giữ). Tính: (80 + 30 + 60 + 50 + 100 + 0 + 40 + 20 + 15 + 0) / 100 = 395 / 100 |
| Human chấp nhận ADR ngoại lệ III cho A (Phù hợp kiến trúc của A lên 3) | 3,00 | 3,00 | 3,65 | 3,95 | A tăng 20×1/100 = 0,20; vẫn thấp hơn C |
| Q51 = chặn giờ và BR-39 định nghĩa hẹp (Độ tin cậy của B lên 3) | 2,80 | 3,25 | 3,65 | 3,95 | B tăng 25×1/100 = 0,25; vẫn thấp hơn C |
| Ưu tiên tốc độ giao: Phù hợp 15%, Đơn giản 20%, Bảo trì 10%, Mở rộng 5%, Tin cậy 15%, Security 0%, Vận hành 15%, Rollback 5%, Đội ngũ 5%, Thời gian 10% (tổng 100%) | 3,30 | 3,10 | 3,10 | **3,70** | A = (30 + 80 + 30 + 10 + 30 + 0 + 75 + 15 + 20 + 40) / 100 = 330 / 100; B = (45 + 60 + 30 + 20 + 30 + 0 + 60 + 20 + 15 + 30) / 100 = 310 / 100; C = (60 + 40 + 40 + 25 + 60 + 0 + 30 + 20 + 15 + 20) / 100 = 310 / 100; C' = (60 + 60 + 40 + 25 + 60 + 0 + 60 + 20 + 15 + 30) / 100 = 370 / 100 |

Đọc kết quả: C (bản tách tiến trình) **chỉ thắng khi độ tin cậy được coi trọng**; nếu nhóm ưu tiên tốc độ giao, A vượt C. Nhưng **C' thắng ở mọi kịch bản đã thử**, vì nó giữ phần tạo ra độ tin cậy của C (sự kiện bền ghi cùng giao dịch gốc) và bỏ phần tạo ra chi phí vận hành (tiến trình thứ hai). Điều này cho thấy khác biệt quyết định nằm ở **độ bền sự kiện**, không ở số tiến trình.

---

## 4. Khuyến nghị của AI

> AI chỉ khuyến nghị. Quyết định thuộc Human (mục 6).

### 4.1 Phương án khuyến nghị

**Option C (outbox trong DB), triển khai theo biến thể C' cho v1**: vòng lặp tiêu thụ hàng đợi và xử lý hết hạn chạy trong `start()` của tiến trình web; mã vòng lặp đặt trong một entry point riêng (`worker.js` export `tick()` / `run()`) để sau này tách thành tiến trình riêng chỉ bằng đổi lệnh chạy, không đổi kiến trúc. Bản C tách tiến trình là bước nâng cấp khi có cơ chế giám sát.

### 4.2 Rationale

1. **Giải quyết đúng vấn đề mở lớn nhất của Bước 2 mà không phụ thuộc câu trả lời còn treo**: C là phương án duy nhất mà BR-39 và BR-27 đúng **bất kể Q51** (thu hồi không ghi sự kiện; slot không lấp được đã có sự kiện xử lý xong). A, B chỉ an toàn nếu Q51 = chặn giờ và BR-39 định nghĩa hẹp; nếu muốn an toàn trong mọi trường hợp thì phải thêm dấu bền trong giao dịch gốc, tức là tự hội tụ về C (mục 2.0).
2. **Không cần ngoại lệ ràng buộc bất biến**: tuân thủ nguyên tắc III và khuôn mẫu ADR-006 (worker là entry point như route), giữ I (endpoint cũ chỉ thêm 1 INSERT, phản hồi không đổi), II (chỉ `pg` và `setTimeout` / `setInterval` thuần). A cần ADR ngoại lệ với lý do yếu vì có phương án không vi phạm.
3. **Đáp ứng NFR đo được tốt nhất**: BR-41 vế 2 (không thêm chọn ứng viên vào request cũ), BR-23 (hết hạn không phụ thuộc truy cập), AC-06.10 / BR-40 / OQ-06 (`skip locked` + update có điều kiện + chỉ mục duy nhất), giảm RK-1.
4. **C' trung hòa điểm yếu lớn nhất của C** (tiến trình thứ hai không giám sát, file 07) mà không mất điểm mạnh; vẫn "một lệnh `docker compose up`" (nguyên tắc II, lý do K-08).
5. Điểm có trọng số cao nhất ở kịch bản đề xuất (C 3,65; C' 3,95) và C' giữ hạng nhất ở cả ba kịch bản độ nhạy.

Trade-off chấp nhận nếu theo khuyến nghị: nhiều thành phần hơn A (bảng sự kiện, repository, vòng lặp, giao dịch mới cho `createSlot`); đề xuất xuất hiện chậm tới một chu kỳ poll thay vì tức thì; với C' mất cô lập lỗi giữa web và vòng lặp; INSERT sự kiện nằm trong giao dịch gốc (cần Human chấp nhận diễn giải BR-35).

### 4.3 Điều kiện kèm theo khuyến nghị

1. **ADR mới** cho cơ chế outbox + hết hạn + tách giao dịch (điều kiện chuyển tiếp R-03, R-04 trong ImpactAnalysis 1.6), ghi rõ vì sao bỏ A (ngoại lệ III) và B (sự kiện không bền).
2. **Xử lý sự kiện an toàn khi lặp**: đánh dấu `processed_at` trong **cùng giao dịch** với việc ghi lần trống / tạo đề xuất; `processEvent` khóa dòng slot và kiểm lại trạng thái hiện tại (slot có thể đã được đặt thường hoặc bị chặn sau khi ghi sự kiện); chỉ mục BR-40 là lớp chặn cuối.
3. **Sự kiện lỗi lặp lại** không được chặn hàng đợi vô hạn; cách ghi nhận lỗi / số lần thử chốt ở Bước 4 (**Cần xác nhận** có thêm trường vào bảng sự kiện).
4. **Chu kỳ poll và chu kỳ xử lý hết hạn** đọc từ biến môi trường, mặc định < 1 phút (BR-23, BR-41, Q37).
5. **Thứ tự khóa thống nhất** cho mọi luồng mới: lịch → slot → đề xuất → mục chờ (RK-1), cùng thứ tự F-2.
6. Vòng lặp chỉ khởi chạy trong `start()`, không khi test import `app`; test dùng `worker.tick()`; `resetData()` truncate cả bảng sự kiện; mọi hẹn giờ dùng `unref()` (nguyên tắc I, VIII).
7. Các điểm chung 1..14 của Bước 2 giữ nguyên.

### 4.4 Trả lời các câu hỏi mang sang Bước 3 (khuyến nghị, chờ Human chốt)

| # | Câu hỏi Bước 2 | Khuyến nghị của AI |
|---|---|---|
| 1 | Ngoại lệ III cho A? | Không cần nếu chọn C / C'. Nếu Human vẫn chọn A, phải có ADR ngoại lệ nêu vì sao B, C bị bỏ |
| 2 | Q51 và quét bù A / B | Với C / C', Q51 không còn ảnh hưởng kiến trúc (chỉ ảnh hưởng một hàm thu hồi trong `offerService`, điểm chung 5); vẫn cần Medical Staff trả lời trước Bước 4 theo điều kiện Bước 2 |
| 3 | Định nghĩa "slot trống chưa được xét" (BR-39) | Đề xuất: "sự kiện lần trống đã ghi nhưng `processed_at` rỗng". **Cần xác nhận** (IT, BA) |
| 4 | C: tiến trình riêng hay trong web; giám sát; BR-35 | Chọn C' cho v1 (không cần giám sát riêng; lỗi lộ cùng web). Nếu chọn C tách tiến trình: tối thiểu thêm `restart` policy cho worker trong compose (**Cần xác nhận** với IT; không sửa HT-API-01 `/health` vì nguyên tắc I). BR-35: đề nghị BO / IT xác nhận INSERT sự kiện trong giao dịch gốc không trái BR-35 |
| 5 | Sửa bộ xử lý lỗi toàn cục cho 16 endpoint cũ (OQ-03) | Độc lập với kiến trúc. Khuyến nghị **không sửa** trong phạm vi này: chỉ endpoint mới dịch lỗi (BR-41 chỉ ràng buộc endpoint mới), tránh chạm nội dung phản hồi cũ (nguyên tắc I) |
| 6 | Endpoint tra cứu bệnh nhân (4.2 cách 2, R-08) | Độc lập với kiến trúc. Giữ Reuse HT-API-02 (điểm chung 14) vì không có Requirement đòi và file 10 ghi không thay xác thực demo trong phạm vi bài tập |
| 7 | Cách đo BR-41 (R-15) | Với C / C', vế 2 chỉ còn chi phí 1 INSERT, nhưng vẫn cần một phép đo trước / sau ở 500 mục chờ hoạt động để ghi bằng chứng (**Cần xác nhận** cách đo với QA); vế 1 đo bằng `created_at` sự kiện so với thời điểm tạo đề xuất (BR-44) |
| 8 | OQ-06 nhiều tiến trình web | C / C' an toàn khi nhiều tiến trình cùng chạy vòng lặp (`skip locked`, update có điều kiện, BR-40). Vẫn đề nghị IT xác nhận trước Bước 5.1 như quyết định OQ-06 |

### 4.5 Thông tin còn thiếu cần Human xác nhận trước khi chốt

1. BR-35: INSERT sự kiện trong giao dịch gốc có được chấp nhận không (Business Owner, IT). Nếu không, C mất lợi thế bền (phải ghi sau commit) và khoảng cách với B thu hẹp đáng kể; khi đó cần đánh giá lại.
2. Chọn C' hay C tách tiến trình; nếu tách, cơ chế giám sát / restart tối thiểu (IT).
3. Định nghĩa BR-39 "chưa được xét" theo đề xuất 4.4 #3 (IT, BA).
4. Q51 trạng thái slot sau thu hồi (Medical Staff), trước Bước 4.
5. Năng lực của nhóm với bất đồng bộ / outbox và hạn chót triển khai: ảnh hưởng trọng số "Mức độ phù hợp với đội ngũ" và "Thời gian triển khai" (đang 5% và 0%). Nếu có hạn chót cứng, xem kịch bản "ưu tiên tốc độ giao" ở 3.3.
6. Trọng số ở mục 1.2 là đề xuất của AI; Human có thể chỉnh, kết quả độ nhạy ở 3.3 cho thấy C' ổn định nhưng C (tách tiến trình) nhạy với trọng số.
7. Các mục ngoài kiến trúc nhưng vẫn mở: OQ-11 (Q4, Q5, Q13, Q15 Assumed, Q27 Open), OQ-12 (AC còn thiếu cho 8 story Must), R-08 (xác thực demo).

---

## 5. Phản biện độc lập

> Vai trò: Software Architecture Reviewer độc lập (không phải người viết mục 1..4). Đã đối chiếu lại với `BusinessRules.md` (BR-17, BR-23, BR-27, BR-30, BR-35, BR-39, BR-41, Q25, Q33, Q51), file 07, 08 (HT-GAP-12, 13, 14), 10, ADR-005, và code thật (`server.js`, `src/db/migrate.js`, `src/db/pool.js`, `slotService.js`, `appointmentService.cancelAppointment`, `tests/api.test.js`). Số học ở mục 3.1 và 3.3 đã được tính lại: **đúng** (A 280, B 300, C 365, C' 395; kịch bản tốc độ A 330, B 310, C 310, C' 370; tổng trọng số kịch bản tốc độ = 100%). Vấn đề nằm ở trọng số, điểm và cách so sánh, không ở phép cộng.

### 5.1 Giả định chưa hợp lý

| # | Giả định trong mục 1..4 | Vì sao chưa hợp lý | Bằng chứng |
|---|---|---|---|
| G-1 | Security & Privacy 0% vì "ba phương án không phân biệt" | (a) Dữ liệu mức ưu tiên y tế được chính Requirement gọi là **dữ liệu nhạy cảm** (Q25, BR-30), xác thực demo giả mạo được (HT-GAP-12), nên quyền sở hữu ở service là lớp bảo vệ duy nhất; để 0% làm tiêu chí này biến mất khỏi quyết định. (b) Thực tế **có** khác biệt: bộ xử lý lỗi toàn cục trả nguyên `error.message` cho mọi lỗi 500 (`server.js`, dòng `res.status(status).json({ error: error.message ... })`), và mục 4.4 #5 khuyến nghị **không** sửa nó. Với C / C', INSERT sự kiện nằm **trong** giao dịch của HT-API-16 (hủy lịch, bệnh nhân gọi): nếu INSERT lỗi (bảng chưa migrate, ràng buộc mới, hết chỗ đĩa), bệnh nhân nhận 500 kèm thông báo PostgreSQL có tên bảng, trái ràng buộc "không lộ SQL, tên bảng" của file 10. A có rủi ro tương tự nếu lỗi tx2 thoát ra ngoài. B (emit sau commit, hoãn bằng `setImmediate`) không mở đường lộ mới này | `server.js`, file 10 (Ràng buộc kỹ thuật bổ sung), Q25, BR-30, HT-GAP-12 |
| G-2 | Quy tắc "tiêu chí không phân biệt thì 0%" | Áp dụng **không nhất quán**: Security có điểm 4/4/4 (đúng là không phân biệt), nhưng Thời gian triển khai có điểm **4/3/2** (có phân biệt) vẫn bị đặt 0% với lý do khác (trùng lặp). Quy tắc ở 1.1 (b) không cho phép điều đó | Mục 1.1, 3.1 |
| G-3 | Thời gian triển khai 0% vì "không có hạn chót" | Bối cảnh là chuỗi workbook dạy học có lịch buổi cố định (file 10: "Bối cảnh chung cho WB-1 → WB-5"; đề bài ghi thời lượng đề xuất 40-45 phút mỗi bước); nguyên tắc I: "hỏng hệ thống đang chạy là hỏng buổi học". Thời gian không trùng hoàn toàn với Độ đơn giản: nó còn gồm thời gian học khái niệm mới (outbox, `skip locked`), viết kiểm thử đồng thời bắt buộc (BR-40, nguyên tắc VIII) và gỡ lỗi bất đồng bộ. Thiếu hạn chót là lý do để **hỏi**, không phải để đặt 0% | File 10, đề bài, BR-40 |
| G-4 | C' "giữ nguyên kiến trúc C, chỉ mất cô lập lỗi" và vẫn là C | C' có **mô hình tiến trình của B** (vòng nền `setInterval` trong tiến trình web) cộng **kho sự kiện bền của C**. Nó là "B thay bus bằng outbox" nhiều hơn là "C". Mục 2.0 câu 2 từ chối chấm "A / B + dấu bền" vì "nó chính là C", nhưng lại chấm C' (chính là B + dấu bền). Hai phương án kia không được tối ưu tương tự, nên điểm 3,95 của C' không so được công bằng với 2,80 / 3,00 | Mục 2.0, 3.3; ArchitectureAlternatives dòng 17, 217 |
| G-5 | C' "không thể chết âm thầm vì chết cùng web, lỗi lộ ra ngay" | Sai theo cả hai chiều. (a) Nếu lỗi vòng lặp không được bắt, promise bị từ chối trong Node 20 làm **dừng cả tiến trình web**: 16 endpoint cũ ngừng phục vụ, compose không có `restart` cho `app` (file 07), đúng điều nguyên tắc I cấm. (b) Nếu lỗi được bắt (như phải làm), vòng lặp vẫn có thể **treo âm thầm** (cờ chống chạy chồng không được trả, một `await` không bao giờ xong, client pool bị giữ) trong khi web vẫn trả `/health` 200; không có tín hiệu nào vì không được sửa HT-API-01. Vậy C' vẫn cần cơ chế phát hiện, chỉ khác hình thức | File 07 dòng 29-30, `server.js` `/health` |
| G-6 | "A xâm lấn sâu nhất vào code cũ" | B và C sửa **cùng tập hàm cũ** như A: `cancelAppointment`, `createSlot`, `updateSlot` (ArchitectureAlternatives dòng 71, 141). Khác biệt là nội dung: A thêm tx2 **sau** commit (lỗi tx2 không đổi kết quả thao tác gốc), còn C thêm câu ghi **bên trong** giao dịch gốc (lỗi INSERT đổi kết quả và mã lỗi của endpoint cũ). Xét theo nguyên tắc I và BR-35, thay đổi của C nằm ở vị trí nhạy hơn, nên điểm "Phù hợp kiến trúc" 4 cho C so với 2 cho A bị nới tay cho C | ArchitectureAlternatives dòng 71, 141; `appointmentService.js` dòng 57-77 |
| G-7 | BR-35 với outbox "rủi ro thực tế thấp" và chỉ là chú thích Cần xác nhận | BR-35 và Q33 viết rõ ý đồ nghiệp vụ: lỗi của chức năng mới **không** được hoàn tác thao tác gốc. Outbox cố ý biến chức năng mới thành một phần của giao dịch gốc; đây là đúng chữ ("ghi sự kiện không phải tạo đề xuất") nhưng ngược tinh thần. Mọi cách giữ đúng tinh thần (SAVEPOINT rồi bỏ qua lỗi INSERT, hoặc ghi sau commit) đều làm mất tính bền, tức C hội tụ ngược về B. Đây là **câu hỏi quyết định thứ hạng**, phải là cổng trước khi chọn, không phải điều kiện sau khi đã khuyến nghị | BR-35, Q33, mục 4.5 #1 |
| G-8 | C "độc lập với Q51" | Chỉ đúng nếu sự kiện được ghi **đúng ở chuyển trạng thái `booked` sang `available` có khóa dòng**. Nếu `updateSlot` ghi sự kiện mỗi khi request có `status = available` (staff chỉ sửa giờ của một slot vừa thu hồi, slot đã `available` nếu Q51 chọn vậy), slot thu hồi sẽ được mời lại, trái BR-27. Điều kiện này chưa có trong 4.3 | BR-17, BR-27, Q51, `slotService.updateSlot` |
| G-9 | Phân tích độ nhạy chứng minh C' "thắng ở mọi kịch bản" | Ba kịch bản đều chỉ **nâng** A hoặc B; không kịch bản nào **hạ** C / C' (BR-35 bị từ chối, C' bị trừ độ tin cậy vì G-5, thêm trọng số Security). Độ nhạy một chiều không chứng minh được tính ổn định | Mục 3.3 |
| G-10 | Mức phù hợp đội ngũ: C' bằng C (3) | C' gộp **cả hai** nhóm khái niệm khó: bẫy bất đồng bộ trong Node mà mục 2.2 dùng để trừ điểm B (promise bị từ chối, chạy chồng chu kỳ, `unref()`) và outbox / `skip locked` của C. C' không thể dễ cho đội hơn B | Mục 2.2, 3.2 |
| G-11 | "C' vẫn một lệnh `docker compose up`" là lợi thế so với C (nguyên tắc II, K-08) | C tách tiến trình vẫn chạy bằng **một lệnh** `docker compose up` (thêm một service dùng cùng image). Nguyên tắc II nói về dependency runtime, không về số service. Vấn đề thật của C là `restart` / giám sát (file 07), không phải nguyên tắc II | File 10 nguyên tắc II, `doc/cicd.md` |

### 5.2 Rủi ro bỏ sót

| # | Rủi ro | Phương án bị ảnh hưởng | Hệ quả | Gợi ý xử lý (để Architect cân nhắc, không phải quyết định) |
|---|---|---|---|---|
| RB-1 | **Test đè lên CSDL dev đang chạy vòng nền** (HT-GAP-14): `npm test` truncate mọi bảng trên `DATABASE_URL` mặc định trỏ CSDL phát triển; nếu server dev (C' hoặc B có `setInterval`, C có worker) đang chạy cùng CSDL, vòng nền sẽ xử lý sự kiện do test tạo ra, giữ chỗ slot giữa chừng test | B, C, C' (A ít hơn) | Test chập chờn, có thể làm đỏ 14 test cũ (nguyên tắc I) dù code đúng | Rào chắn: vòng nền kiểm biến môi trường bật / tắt; hướng dẫn tách CSDL test |
| RB-2 | **Nhiều tiến trình cùng migrate**: ADR-005 tự ghi cách migrate khi khởi động "nguy hiểm nếu chạy nhiều bản sao"; `create table if not exists` chạy đồng thời có thể lỗi trùng danh mục hệ thống | C (web + worker cùng khởi động), C' khi OQ-06 có nhiều bản web | Tiến trình khởi động lỗi và thoát (`process.exit(1)`), không có `restart` | Chỉ một tiến trình migrate; worker chờ bảng sẵn sàng; hoặc khóa tư vấn (advisory lock) quanh `migrate()`; ghi vào ADR mới |
| RB-3 | **Tồn đọng sự kiện khi tắt rồi bật lại** (rollback một phần): tắt vòng lặp nhưng service cũ vẫn INSERT; khi bật lại, hàng loạt sự kiện cũ được xử lý cùng lúc | C, C' | Mời bệnh nhân vào slot đã sát giờ hoặc đã qua, dồn đề xuất cùng lúc; vỡ BR-41 vế 1 cho mọi sự kiện tồn | Khi xử lý phải lọc theo ngưỡng sát giờ và ngày hiện tại; quy định sự kiện quá tuổi thì đóng với lý do (BR-44) |
| RB-4 | **Không có công tắc tắt chức năng** (HT-GAP-13: `DEMO_AUTH_ENABLED`, `NODE_ENV` không được đọc ở đâu) | Tất cả, nặng nhất với C' (vòng lặp nằm trong web) | "Rollback dễ" ở 3.2 dựa trên một công tắc chưa tồn tại; thực tế rollback là sửa code và triển khai lại | Bổ sung biến môi trường bật / tắt vòng lặp và tắt INSERT sự kiện là điều kiện bắt buộc, ghi vào 4.3 |
| RB-5 | **Không rollback được schema**: migrate chỉ có `if not exists`, không có bước gỡ (ADR-005: "không rollback") | Tất cả (bảng mới), C thêm bảng sự kiện và INSERT trong giao dịch gốc | Gỡ code mà quên gỡ INSERT trong `cancelAppointment` thì endpoint cũ phụ thuộc bảng mới; xóa bảng mà còn code thì hủy lịch trả 500 | Thứ tự rollback viết thành tài liệu (gỡ code trước, bảng để lại) |
| RB-6 | **Tranh chấp pool kết nối và khóa trong C'**: vòng lặp dùng chung `pg.Pool` mặc định (tối đa 10 client, `pool.js` không cấu hình) và khóa dòng slot / mục chờ trong khi request web đặt lịch cũng khóa slot | C' (và B) | Request cũ chờ khóa / chờ client, ảnh hưởng BR-41 vế 2; RK-1 không thật sự "thấp nhất" như 2.3 nêu khi worker chạy chung tiến trình | Giới hạn số sự kiện mỗi chu kỳ, giao dịch ngắn, đo trong phép đo BR-41 |
| RB-7 | **Khởi động lại sau thời gian dừng dài**: mọi đề xuất quá hạn trong lúc dừng được xử lý dồn khi khởi động; BR-23 "chậm nhất 1 phút sau hạn" bị vỡ trong thời gian dừng với **mọi** phương án | Tất cả | Kỳ vọng BR-23 không đạt được khi tiến trình không chạy; cần ghi rõ phạm vi bảo đảm | Hỏi IT / BO: BR-23 có tính thời gian dừng không; chấp nhận xử lý dồn có thứ tự |
| RB-8 | **Hai khái niệm trùng nhau**: "lần trống" (BR-44, điểm chung Bước 2) và "sự kiện outbox" (`vacancy_events`) có thể là hai bảng cho cùng một sự thật | C, C' | Lệch dữ liệu đo lường BR-44; thêm entity không cần thiết (đề bài Bước 4: "không tạo entity mới nếu không cần") | Cân nhắc dùng chính bản ghi "lần trống" làm outbox |
| RB-9 | **Vòng lặp không được kiểm thử ở dạng chạy thật**: test chỉ gọi `tick()`, `start()` không chạy trong test, nên phần nối dây (chu kỳ, chống chạy chồng, bắt lỗi, `unref()`) không có ca kiểm thử nào trỏ về BR-23 "không phụ thuộc truy cập" | B, C, C' | Nguyên tắc VIII: AC thời gian thực có thể chỉ được chứng minh một nửa | Một ca kiểm thử khói (smoke) chạy vòng lặp với chu kỳ ngắn qua biến môi trường |
| RB-10 | **Độ trễ hiển thị trong buổi demo**: C / C' có thêm độ trễ tới một chu kỳ poll, cộng frontend không tự làm mới (RK-13) | C, C' | Trong buổi học, người xem hủy lịch xong không thấy đề xuất xuất hiện; dễ bị đánh giá là "không chạy". A tức thì | Chu kỳ ngắn khi demo; nút làm mới; hoặc "đánh thức" vòng lặp sau commit (tăng độ phức tạp) |
| RB-11 | **Sự kiện độc / xử lý lặp** đã được nêu, nhưng chưa có **giới hạn số lần thử** và nơi hiển thị lỗi cho staff; mục 4.3 #3 đẩy sang Bước 4 | C, C' | Một sự kiện lỗi chiếm chu kỳ mãi, các slot khác chậm, BR-41 vế 1 vỡ | Chốt ở ADR, không để Bước 4 tự quyết (nguyên tắc VI) |

### 5.3 Khi nào phương án khác phù hợp hơn

| Phương án | Phù hợp hơn khuyến nghị C' khi | Điều kiện cần kiểm |
|---|---|---|
| **B** | (1) Business Owner / IT đọc BR-35 theo tinh thần: **không** thêm thao tác ghi nào của chức năng mới vào giao dịch gốc. Khi đó C mất lợi thế bền và C' gần như trùng B; B ít thành phần hơn. (2) Medical Staff chốt Q51 = chặn giờ (`booked`) và Human chấp nhận định nghĩa hẹp cho BR-39 (slot `available`, chưa có lần trống đang mở, chưa có lần trống "không lấp được" cho cùng slot trong cùng ngày), khi đó rủi ro suy luận của B giảm mạnh. (3) Ưu tiên không chạm vào giao dịch của endpoint cũ (nguyên tắc I) cao hơn ưu tiên độ bền tuyệt đối | Q51, cách đọc BR-35, Architect chấp nhận event bus theo ADR-006 |
| **A** | (1) Hạn chót cứng một buổi và đội chỉ quen mẫu giao dịch đồng bộ (ADR-004). (2) Human chấp nhận ADR ngoại lệ nguyên tắc III. (3) Phép đo cho thấy chọn ứng viên ở 500 mục chờ chỉ tốn vài chục ms (BR-41 vế 2 an toàn). (4) Tính tức thì có giá trị cao trong buổi demo (RB-10). Lưu ý: A + dấu bền ghi trong tx2 vẫn không cần đổi giao dịch gốc, nên đúng chữ BR-35 hơn C | Đo R-15, quyết định ngoại lệ III, Q51 |
| **C tách tiến trình** | (1) OQ-06 trả lời là sẽ có nhiều bản web, hoặc (2) IT đồng ý thêm `restart` cho worker và một cách xem worker còn sống (ví dụ log hoặc bảng nhịp tim, không sửa HT-API-01), và (3) muốn lỗi của chức năng mới **không thể** làm dừng 16 endpoint cũ trong giờ học (G-5). Khi đó C tốt hơn C' về cô lập lỗi, đúng tinh thần nguyên tắc I | Xử lý thứ tự migrate (RB-2), giám sát tối thiểu |
| **C'** (khuyến nghị) | Vẫn hợp lý nhất khi: BR-35 được chấp nhận theo nghĩa chữ, chỉ một tiến trình web, có công tắc tắt (RB-4), vòng lặp bắt mọi lỗi và có tín hiệu sống ngoài `/health` | Các câu 5.5 |

### 5.4 Kiểm tra lại Trade-off Matrix

**Kiểm tra số học**: toàn bộ phép tính ở 3.1 và 3.3 đúng. **Kiểm tra nhất quán**: các điểm sau lệch với chính phân tích ở mục 2 hoặc với bằng chứng ở 5.1, 5.2.

| Ô | Điểm cũ | Đề nghị | Lý do |
|---|---|---|---|
| Trọng số Security & Privacy | 0% | 5% | G-1: dữ liệu nhạy cảm (Q25) và có khác biệt thật về đường lộ thông báo DB qua endpoint cũ |
| Trọng số Thời gian triển khai | 0% | 5% | G-2, G-3 |
| Trọng số Độ tin cậy | 25% | 20% | Một phần chênh lệch độ tin cậy của A, B phụ thuộc Q51 còn Open và định nghĩa BR-39 chưa chốt; độ tin cậy của C phụ thuộc BR-35 chưa chốt. Giảm để quyết định không treo hoàn toàn vào các giả định chưa xác nhận |
| Trọng số Khả năng mở rộng | 10% | 5% | Hệ thống demo; phần đo được duy nhất là BR-41, mà BR-41 vế 2 đã phản ánh trong "Phù hợp kiến trúc" (độ trễ endpoint cũ) và OQ-06 trong "Độ tin cậy" |
| Phù hợp kiến trúc, C | 4 | 3 | G-6: C sửa cùng ba hàm cũ như A, B và đặt thay đổi **bên trong** giao dịch gốc, có thể đổi mã lỗi endpoint cũ (nguyên tắc I) |
| Phù hợp kiến trúc, C' | (4) | 3 | Như C, cộng thêm vòng lặp có thể dừng tiến trình web (G-5) |
| Khả năng mở rộng, C và C' | 5 | 4 | "Rất tốt" cho điều chưa đo; bảng sự kiện tăng không giới hạn; ADR-005 cảnh báo nhiều bản sao (RB-2) |
| Độ tin cậy, C' | (4) | 3 | G-5, RB-6: không còn cô lập lỗi, treo âm thầm vẫn có thể xảy ra, tranh chấp pool. C giữ 4 (độ bền đầy đủ, chỉ còn rủi ro sống / chết của worker đã bị trừ) |
| Security & Privacy | 4 / 4 / 4 | A 3, B 4, C 3, C' 3 | G-1: A và C / C' mở đường lộ thông báo DB qua endpoint cũ khi bộ xử lý lỗi toàn cục không được sửa (4.4 #5) |
| Khả năng rollback, C và C' | 4 / (4) | 3 / 3 | RB-3, RB-4, RB-5: tồn đọng sự kiện khi bật lại, chưa có công tắc, INSERT trong giao dịch gốc phải gỡ bằng code. B giữ 4 vì emit vào khoảng không không để lại tồn đọng |
| Mức độ phù hợp đội ngũ, C' | (3) | 2 | G-10 |
| Các ô còn lại | | giữ nguyên | Bao gồm C' Độ đơn giản 3, Chi phí vận hành 4, Thời gian 3 như mục 3.3 |

**Ma trận điều chỉnh** (thang 1..5, điểm cao là tốt; C' được đưa thành cột chính vì là phương án được khuyến nghị):

| Tiêu chí | Trọng số | A | B | C | C' |
|---|---|---|---|---|---|
| Phù hợp kiến trúc hiện tại | 20% | 2 | 3 | 3 | 3 |
| Độ đơn giản triển khai | 10% | 4 | 3 | 2 | 3 |
| Khả năng bảo trì | 15% | 3 | 3 | 4 | 4 |
| Khả năng mở rộng | 5% | 2 | 4 | 4 | 4 |
| Độ tin cậy | 20% | 2 | 2 | 4 | 3 |
| Security & Privacy | 5% | 3 | 4 | 3 | 3 |
| Chi phí vận hành | 10% | 5 | 4 | 2 | 4 |
| Khả năng rollback | 5% | 3 | 4 | 3 | 3 |
| Mức độ phù hợp với đội ngũ | 5% | 4 | 3 | 3 | 2 |
| Thời gian triển khai | 5% | 4 | 3 | 2 | 3 |
| **Tổng** | **100%** | **2,95** | **3,05** | **3,15** | **3,25** |

Tính (theo thứ tự hàng):

- A = (40 + 40 + 45 + 10 + 40 + 15 + 50 + 15 + 20 + 20) / 100 = 295 / 100 = **2,95**
- B = (60 + 30 + 45 + 20 + 40 + 20 + 40 + 20 + 15 + 15) / 100 = 305 / 100 = **3,05**
- C = (60 + 20 + 60 + 20 + 80 + 15 + 20 + 15 + 15 + 10) / 100 = 315 / 100 = **3,15**
- C' = (60 + 30 + 60 + 20 + 60 + 15 + 40 + 15 + 10 + 15) / 100 = 325 / 100 = **3,25**

**Độ nhạy chiều ngược** (trên ma trận điều chỉnh, bổ sung cho G-9):

| Kịch bản | A | B | C | C' | Ghi chú |
|---|---|---|---|---|---|
| Ma trận điều chỉnh | 2,95 | 3,05 | 3,15 | 3,25 | C' vẫn dẫn, nhưng cách B chỉ 0,20 (trước là 0,95) |
| BR-35 bị đọc theo tinh thần, outbox phải ghi ngoài giao dịch gốc (Độ tin cậy C 4 xuống 3, C' 3 xuống 2) | 2,95 | 3,05 | 2,95 | 3,05 | C' = 325 - 20 = 305, **hòa B**; C = 315 - 20 = 295. B ít thành phần hơn nên nghiêng về B |
| Q51 = chặn giờ và BR-39 định nghĩa hẹp (Độ tin cậy B 2 lên 3) | 2,95 | 3,25 | 3,15 | 3,25 | B = 305 + 20 = 325, **hòa C'** và vượt C |

**Đọc kết quả**: sau điều chỉnh, thứ hạng C' > C > B > A vẫn giữ, nên khuyến nghị **không bị lật**, nhưng biên độ nhỏ (0,10 đến 0,30) và **hai câu hỏi còn treo (BR-35, Q51) mỗi câu đủ làm B hòa C'**. Ma trận không đủ tách các phương án; quyết định thực chất nằm ở hai câu trả lời đó và ở việc Human có chấp nhận rủi ro "vòng lặp trong web làm dừng 16 endpoint" (G-5) hay không.

### 5.5 Câu hỏi cho Software Architect trước khi quyết định

1. **BR-35 (cổng quyết định)**: Business Owner và IT có chấp nhận rằng một câu ghi của chức năng mới nằm **trong** giao dịch của endpoint cũ, nghĩa là lỗi của nó có thể làm hủy lịch thất bại với 500? Nếu không, có chấp nhận SAVEPOINT (lỗi INSERT bị bỏ qua, sự kiện mất, quay về quét suy luận như B) không? Câu trả lời này quyết định C có còn hơn B.
2. **Q51**: có thể xin Medical Staff trả lời trước khi chốt Bước 3 thay vì trước Bước 4 không, vì nó đủ làm B hòa C' (5.4)?
3. **Cô lập lỗi so với vận hành**: trong giờ học, rủi ro nào khó chấp nhận hơn: worker tách tiến trình chết âm thầm (C), hay vòng lặp trong web làm dừng cả 16 endpoint (C')? Có đồng ý thêm `restart` cho service trong compose không (file 07)?
4. **Tín hiệu sống**: khi không được sửa HT-API-01 `/health` (nguyên tắc I), Architect chấp nhận cách nào để biết vòng lặp còn chạy (log có nhịp, bảng nhịp tim, endpoint mới cho staff)?
5. **Công tắc tắt**: có chấp nhận thêm biến môi trường bật / tắt vòng lặp và bật / tắt ghi sự kiện (HT-GAP-13 hiện không có công tắc nào), và đó có phải điều kiện bắt buộc của khuyến nghị không?
6. **Biến thể công bằng**: có cần chấm "A + dấu bền ghi trong tx2" và "B + outbox" (chính là C') như các ứng viên ngang hàng, thay vì chỉ tối ưu C? Hoặc tách quyết định thành hai trục độc lập: (a) sự kiện bền hay không, (b) nơi tiêu thụ: trong request / vòng lặp trong web / tiến trình riêng?
7. **Hạn chót và năng lực đội**: có hạn chót buổi học cụ thể cho Bước 5 không; đội đã từng dùng `for update skip locked`, outbox, xử lý promise bị từ chối trong Node chưa? Trả lời quyết định trọng số "Thời gian" và "Đội ngũ".
8. **Điểm ghi sự kiện**: sự kiện chỉ được ghi ở chuyển trạng thái `booked` sang `available` đọc dưới khóa dòng (không phải mỗi lần `updateSlot` nhận `status = available`), để giữ BR-27 khi Q51 chọn `available` (G-8)?
9. **Một hay hai bảng**: bản ghi "lần trống" (BR-44) có dùng luôn làm outbox không, để tránh entity trùng (RB-8)?
10. **Nhiều tiến trình và migrate**: ai migrate khi có hơn một tiến trình (ADR-005 cảnh báo); có cần khóa tư vấn quanh `migrate()` (RB-2)?
11. **Sự kiện tồn và sự kiện độc**: sự kiện quá bao lâu thì đóng không xử lý; tối đa bao nhiêu lần thử; staff thấy lỗi ở đâu (RB-3, RB-11)? Chốt trong ADR thay vì để Bước 4 tự quyết (nguyên tắc VI).
12. **Cách ly test và dev**: có bắt buộc CSDL riêng cho `npm test` hoặc tắt vòng nền khi test chạy, để vòng lặp không làm đỏ 14 test cũ (RB-1, HT-GAP-14)?
13. **BR-23 khi dừng hệ thống**: bảo đảm "chậm nhất 1 phút sau hạn" có áp dụng trong thời gian tiến trình không chạy không, và xử lý dồn khi khởi động lại theo thứ tự nào (RB-7)?
14. **Trải nghiệm demo**: độ trễ tới một chu kỳ poll cộng frontend không tự làm mới (RK-13) có chấp nhận được khi trình diễn không, hay cần "đánh thức" vòng lặp sau commit (RB-10)?

## 6. Architecture Decision

> Người quyết định: Software Architect của nhóm (do agent đóng vai Human thực hiện, người làm bài cần xác nhận lại). Các câu trả lời nghiệp vụ ở 6.3 được đưa ra với tư cách **đại diện Medical Staff** trong phạm vi workshop và phải được stakeholder thật xác nhận.
>
> Bối cảnh ra quyết định: bài tập workshop; Day 3 học viên tự hiện thực bằng AI (Claude Code / Spec-Kit) trong khoảng **một buổi**; đội nhỏ; không có ngân sách hạ tầng thêm; ưu tiên đơn giản, an toàn, **không phá 16 endpoint và 14 test** (nguyên tắc I), chạy bằng **một lệnh `docker compose up`**. Chiến lược hệ thống: bản demo dạy học (ADR-006), không có kế hoạch chạy nhiều bản sao trong phạm vi này (OQ-06).

### 6.1 Trade-off Matrix của nhóm

**Cách nhóm chốt trọng số** (khác cả AI mục 1.2 và reviewer mục 5.4):

- **Độ đơn giản triển khai 15%** (AI 10%, reviewer 10%): ràng buộc thực tế lớn nhất là một buổi hiện thực bằng AI. Mỗi cơ chế dễ sai (bus hoãn, hẹn giờ từng đề xuất, tiến trình thứ hai) là một điểm AI sinh code sai và học viên khó gỡ trong giờ học.
- **Độ tin cậy 20%** (AI 25%, reviewer 20%): nhóm theo reviewer. Độ tin cậy vẫn đồng hạng cao nhất vì BR-23, BR-27, BR-39 là mục tiêu nghiệp vụ trực tiếp, nhưng không để quyết định treo vào giả định chưa chốt.
- **Khả năng bảo trì 10%** (AI 15%, reviewer 15%): giảm vì phần lợi ích dạy học của "luồng tường minh" đã được tính một phần trong "Phù hợp kiến trúc" (ADR-006, nguyên tắc III); vòng đời code workshop ngắn.
- **Security & Privacy 5%** (AI 0%, reviewer 5%): giữ 5% như reviewer (G-1, dữ liệu ưu tiên nhạy cảm Q25, BR-30). Tuy nhiên nhóm **chấm bằng nhau 4 cho cả bốn phương án**, vì quyết định D-7 (6.3) áp dụng cho mọi phương án: lỗi phát sinh từ code mới (kể cả câu ghi trong giao dịch cũ) luôn được dịch sang thông báo tiếng Việt không lộ SQL. Như vậy đường lộ mà reviewer nêu ở G-1 bị đóng bằng quyết định, không còn là khác biệt giữa phương án. Nhóm vẫn giữ trọng số 5% để Security là cổng bắt buộc được nhìn thấy trong quyết định.
- **Thời gian triển khai 5%** (AI 0%): theo reviewer (G-2, G-3); có hạn chót thật là một buổi.
- Phù hợp kiến trúc 20%, Khả năng mở rộng 5%, Chi phí vận hành 10%, Rollback 5%, Đội ngũ 5%: giữ như reviewer.

**Cách nhóm chốt điểm**: dùng ma trận điều chỉnh của reviewer (5.4) làm gốc, sửa các ô sau:

| Ô | Reviewer | Nhóm | Lý do |
|---|---|---|---|
| Security & Privacy, A / C / C' | 3 / 3 / 3 | 4 / 4 / 4 | Quyết định D-7 đóng đường lộ thông báo DB cho mọi phương án (xem trên) |
| Khả năng rollback, C / C' | 3 / 3 | 4 / 4 | Quyết định D-6 (công tắc biến môi trường cho vòng xử lý) và D-5 (lần trống quá hạn được đóng, không mời dồn) xử lý RB-3, RB-4; câu ghi lần trống trong giao dịch cũ là INSERT vô hại khi vòng xử lý tắt. RB-5 (không gỡ schema) giống nhau ở mọi phương án |
| Mức độ phù hợp đội ngũ, C' | 2 | 3 | Nhóm không đồng ý G-10: với D-6, vòng lặp chỉ là một `setInterval` gọi một hàm `tick()` `async` bọc `try/catch`, không có `EventEmitter`, không có hẹn giờ từng đề xuất. Bẫy bất đồng bộ của C' ít hơn B (B có cả bus hoãn và vòng quét) |
| Các ô còn lại | | giữ nguyên | Nhóm đồng ý với reviewer: C' Độ tin cậy 3 (không cô lập lỗi, G-5 chỉ được giảm nhẹ bằng D-6, chưa được chứng minh); C Phù hợp kiến trúc 3 (G-6) |

Thang điểm 1..5, điểm cao là tốt hơn (kể cả Chi phí vận hành, Thời gian). C' = outbox (C) với vòng xử lý chạy trong tiến trình web.

| Tiêu chí | Trọng số | Phương án A | Phương án B | Phương án C | C' (biến thể của C) |
|---|---|---|---|---|---|
| Phù hợp kiến trúc hiện tại | 20% | 2 | 3 | 3 | 3 |
| Độ đơn giản triển khai | 15% | 4 | 3 | 2 | 3 |
| Khả năng bảo trì | 10% | 3 | 3 | 4 | 4 |
| Khả năng mở rộng | 5% | 2 | 4 | 4 | 4 |
| Độ tin cậy | 20% | 2 | 2 | 4 | 3 |
| Security & Privacy | 5% | 4 | 4 | 4 | 4 |
| Chi phí vận hành | 10% | 5 | 4 | 2 | 4 |
| Khả năng rollback | 5% | 3 | 4 | 4 | 4 |
| Mức độ phù hợp với đội ngũ | 5% | 4 | 3 | 3 | 3 |
| Thời gian triển khai | 5% | 4 | 3 | 2 | 3 |
| **Tổng điểm** (có trọng số, thang 5) | **100%** | **3,05** | **3,05** | **3,15** | **3,35** |

Kiểm tổng trọng số: 20 + 15 + 10 + 5 + 20 + 5 + 10 + 5 + 5 + 5 = 100.

Tính (theo thứ tự hàng, trọng số × điểm):

- A = (40 + 60 + 30 + 10 + 40 + 20 + 50 + 15 + 20 + 20) / 100 = 305 / 100 = **3,05**
- B = (60 + 45 + 30 + 20 + 40 + 20 + 40 + 20 + 15 + 15) / 100 = 305 / 100 = **3,05**
- C = (60 + 30 + 40 + 20 + 80 + 20 + 20 + 20 + 15 + 10) / 100 = 315 / 100 = **3,15**
- C' = (60 + 45 + 40 + 20 + 60 + 20 + 40 + 20 + 15 + 15) / 100 = 335 / 100 = **3,35**

**Độ nhạy theo hai câu hỏi cổng của reviewer** (5.5 câu 1, 2), trên ma trận của nhóm:

| Kịch bản | A | B | C | C' | Đọc kết quả |
|---|---|---|---|---|---|
| Ma trận của nhóm | 3,05 | 3,05 | 3,15 | 3,35 | C' dẫn 0,20 |
| BR-35 bị Business Owner / IT bác diễn giải D-3 (lần trống phải ghi ngoài giao dịch gốc): Độ tin cậy C 4 xuống 3, C' 3 xuống 2 | 3,05 | 3,05 | 2,95 | 3,15 | C' = 335 - 20 = 315, vẫn dẫn nhưng chỉ 0,10; khi đó áp phương án dự phòng ở ADR-008 |
| Q51 = chặn giờ (Độ tin cậy B 2 lên 3) | 3,05 | 3,25 | 3,15 | 3,35 | B = 305 + 20 = 325; C' vẫn dẫn. Nhóm trả lời Q51 = `available` (D-1), nên kịch bản này không áp dụng, B giữ 2 |
| C' được chứng minh bằng ca kiểm thử khói vòng lặp (D-6) và không treo trong buổi thử: Độ tin cậy C' 3 lên 4 | 3,05 | 3,05 | 3,15 | 3,55 | Mục tiêu sau Day 3 |

Kết luận ma trận: biên độ không lớn, nên **ma trận chỉ là một căn cứ**; lý do quyết định thật nằm ở 6.2 (độ bền của lần trống và tính độc lập với Q51, trong giới hạn một buổi hiện thực).

### 6.2 Architecture Decision

| Nội dung | Quyết định của nhóm |
|---|---|
| **Phương án AI đề xuất cao nhất** | **Option C triển khai theo biến thể C'** (outbox trong DB, vòng xử lý hàng đợi và hết hạn chạy trong `start()` của tiến trình web), mục 4.1; điểm AI 3,95 (3.3), reviewer 3,25 (5.4). Reviewer không lật khuyến nghị nhưng chỉ ra biên độ nhỏ và hai câu hỏi cổng (BR-35, Q51) |
| **Phương án nhóm lựa chọn** | **C' rút gọn**: (1) **Bản ghi "lần trống" (BR-44) chính là outbox**, không thêm bảng `vacancy_events` riêng (theo RB-8); lần trống được ghi **trong cùng giao dịch** với thao tác làm slot trống (hủy lịch, mở lại slot, thêm slot) (ADR-008). (2) **Một vòng xử lý duy nhất** (`worker.tick()`) chạy bằng `setInterval` trong tiến trình web, mỗi chu kỳ: đánh dấu đề xuất quá hạn, rồi xét các lần trống đang mở không có đề xuất chờ (ADR-009, ADR-010). (3) **Một tiến trình**, không đổi `docker-compose.yml`, không thêm service (ADR-009). (4) Đúng phân lớp: service cũ chỉ gọi repository mới; `worker.js` là entry point gọi `offerService` như một route; `waitlistService` không gọi `offerService` (nguyên tắc III). Không chọn C tách tiến trình, không chọn A, B |
| **Lý do lựa chọn** | 1. **Đúng BR-39 và BR-27 mà không suy luận từ trạng thái slot**: "chưa được xét" = lần trống đang mở và không có đề xuất chờ (D-4); thu hồi đóng lần trống nên slot thu hồi không bao giờ bị mời lại, dù Q51 trả lời thế nào (mục 2.0 câu 2, 2.3). A, B chỉ đạt được điều này nếu thêm dấu bền, tức hội tụ về C (2.0). 2. **Không cần ngoại lệ nguyên tắc III** (A cần ADR ngoại lệ với lý do yếu, 2.0 câu 1). 3. **Không phụ thuộc ngầm** như B (event bus, ADR-006 lý do 1); luồng đọc được qua dữ liệu, test tất định bằng `tick()` (nguyên tắc VIII). 4. **Vừa một buổi hiện thực bằng AI**: so với C mặc định bỏ tiến trình thứ hai, bỏ service compose, bỏ thứ tự migrate (RB-2); so với C' của AI bỏ bảng sự kiện riêng; tổng thành phần mới: 1 nhóm bảng nghiệp vụ (đã bắt buộc ở điểm chung 3), 1 `worker.js`, 1 `offerService`, vài hàm repository. 5. **Một câu trả lời thống nhất cho mọi sự kiện kích hoạt BR-17**: hủy, mở lại, thêm slot (ghi lần trống mới); từ chối, hết hạn, hủy mục chờ có đề xuất chờ, chấp nhận thất bại (chỉ đổi trạng thái đề xuất, lần trống vẫn mở nên vòng xử lý tự mời kế tiếp). Không có luồng nào phải gọi chéo service (giải quyết điểm chung 13). 6. Endpoint cũ chỉ thêm 1 câu INSERT, không chạy chọn ứng viên trong request (BR-41 vế 2). 7. Điểm cao nhất ở ma trận của nhóm (3,35) và giữ hạng nhất ở các kịch bản 6.1 |
| **Trade-off chấp nhận** | 1. **Câu ghi lần trống nằm trong giao dịch của endpoint cũ** (HT-API-10, 11, 16): nếu INSERT lỗi thì thao tác gốc bị hoàn tác. Nhóm chấp nhận theo diễn giải D-3 (BR-35 tách việc **tạo đề xuất**, không tách việc **ghi nhận slot trống**, vốn là mốc BR-44); giảm thiểu bằng INSERT không có ràng buộc nghiệp vụ, `on conflict do nothing` với chỉ mục "một lần trống mở mỗi slot", và D-7 (không lộ SQL). 2. **Mất cô lập lỗi** giữa vòng xử lý và 16 endpoint cũ (G-5): giảm thiểu bằng D-6, nhưng không loại bỏ. 3. **Đề xuất xuất hiện chậm tới một chu kỳ** (mặc định 10 giây) thay vì tức thì như A; frontend có nút làm mới (RB-10, RK-13). 4. Chấp nhận **không có tín hiệu sống riêng** cho vòng xử lý ngoài log (không sửa HT-API-01, nguyên tắc I). 5. Không sửa bộ xử lý lỗi toàn cục của 16 endpoint cũ (OQ-03): lỗi DB sẵn có của endpoint cũ vẫn trả `error.message` như hiện tại (HT-GAP-06) |
| **Rủi ro còn lại** | R-D1: Business Owner / IT bác diễn giải BR-35 (D-3), phải chuyển sang phương án dự phòng ở ADR-008 (ghi lần trống ngay sau commit, giao dịch riêng), chấp nhận mất lần trống nếu tiến trình chết giữa hai giao dịch. R-D2: vòng xử lý treo âm thầm (một `await` không xong) trong khi web vẫn chạy; giảm bằng `statement_timeout` cục bộ và cờ chống chạy chồng giải phóng trong `finally` (D-6), phát hiện chỉ qua log. R-D3: lỗi không bắt được trong vòng lặp làm dừng cả tiến trình web; compose không có `restart` (file 07). R-D4: test và server dev dùng chung CSDL (HT-GAP-14, RB-1) làm 14 test chập chờn nếu server dev đang chạy vòng xử lý. R-D5: Q51 do agent trả lời thay Medical Staff (D-1), có thể bị đổi; tác động khi đổi chỉ nằm ở một hàm thu hồi (điểm chung 5). R-D6: tham số Q4, Q5, Q13, Q15 còn Assumed (OQ-11). R-D7: BR-23 không được bảo đảm trong thời gian tiến trình dừng (RB-7, D-5). R-D8: tranh chấp `pg.Pool` mặc định 10 client giữa vòng xử lý và request (RB-6); giảm bằng xử lý tuần tự, giới hạn số lần trống mỗi chu kỳ |

### 6.3 Các quyết định đi kèm

Cột "Xác nhận" ghi ai cần xác nhận trước khi dùng quyết định ở Bước 4, 5. "Người làm bài" là bắt buộc cho mọi dòng vì quyết định do agent đóng vai Human đưa ra.

| Mã | Quyết định | Nguồn | Xác nhận | Cần cập nhật Activity 1 |
|---|---|---|---|---|
| D-1 | **Trả lời Q51 (đại diện Medical Staff)**: sau khi staff thu hồi đề xuất (không do sửa slot), slot trở về **`available`**; lần trống tương ứng được **đóng** với kết quả "đã thu hồi" trong cùng giao dịch; **không** mời bệnh nhân nào khác cho lần trống đó; slot vẫn đặt được theo luồng thường (HT-API-12). Nếu staff muốn khóa giờ, dùng chức năng "Chặn giờ" hiện có (HT-API-11). Lý do nghiệp vụ: thu hồi là quyết định về **đề xuất** ("dùng slot vào việc khác", Q20), không phải khóa slot; giữ `booked` làm mất công suất, trái mục tiêu lấp slot trống của BusinessProblem. Nếu slot đó sau này được đặt rồi hủy lại, đó là **lần trống mới** và được xét bình thường (BR-17) | Q51, Q20, BR-27, BR-17, điểm chung 5 Bước 2 | Medical Staff (thật), người làm bài | **Có**: Q51 chuyển "Answered (đại diện Medical Staff trong workshop, chờ xác nhận)" với nội dung trên; BR-27 bổ sung "slot trở về `available`, lần trống đóng với kết quả đã thu hồi; không mời tiếp cho lần trống đó" |
| D-2 | **Không ngoại lệ nguyên tắc III**: không có `vacancyCore` dùng chung; chủ sở hữu BR-17..BR-27 là `offerService`; `worker.js` là entry point (như route) gọi `offerService`; service cũ và `waitlistService` chỉ gọi repository | Nguyên tắc III, VI, ADR-006, mục 2.0 câu 1 | Người làm bài | Không |
| D-3 | **Cách hiểu BR-35**: "giao dịch tách" áp dụng cho **tạo đề xuất** (chọn ứng viên, giữ chỗ, ghi đề xuất). Việc **ghi nhận lần trống** (mốc BR-44 "thời điểm slot trống") là một phần dữ liệu của thao tác gốc và được ghi trong giao dịch gốc. Mọi lỗi khi tạo đề xuất không hoàn tác thao tác gốc; slot giữ `available`, lần trống giữ mở để xét lại (đúng BR-35). Hợp đồng 16 endpoint không đổi | BR-35, Q33, BR-44, G-7 | **Business Owner, IT**, người làm bài | **Có**: BR-35 thêm câu diễn giải "Bản ghi lần trống (BR-44) được ghi cùng giao dịch với thao tác gốc; giao dịch tách áp dụng cho việc tạo đề xuất" |
| D-4 | **Định nghĩa "slot trống chưa được xét" (BR-39)**: lần trống có trạng thái **mở** và **không có đề xuất đang chờ**. Mỗi chu kỳ vòng xử lý xét đúng tập này (khóa dòng, `for update skip locked`). Khi xét: khóa slot và kiểm lại trạng thái hiện tại; nếu slot không còn `available` (đã đặt thường, bị chặn), đã qua ngưỡng sát giờ (BR-21), hết lượt mời hoặc không có ứng viên thì **đóng** lần trống kèm lý do (BR-44, US-17). Không suy luận từ `slots` | BR-39, Q45, BR-21, BR-44, mục 2.3 (c), G-8 | IT, BA, người làm bài | **Có**: BR-39 thêm định nghĩa vận hành "chưa được xét = lần trống đang mở, không có đề xuất chờ" |
| D-5 | **Cơ chế hết hạn (BR-23, Q34)**: polling trong cùng vòng `tick()`, không dùng `setTimeout` từng đề xuất. Thứ tự mỗi chu kỳ: (1) đánh dấu hết hạn mọi đề xuất `pending` có `expires_at < now()` bằng update có điều kiện; (2) xét lần trống đang mở theo `created_at` tăng dần, tối đa N lần trống mỗi chu kỳ. Chu kỳ mặc định 10 giây, đọc từ biến môi trường, bắt buộc < 60 giây. Chấp nhận/từ chối sau hạn luôn bị từ chối theo `expires_at` dù vòng chưa chạy (Q34). Khi khởi động lại sau thời gian dừng: chạy ngay một chu kỳ; lần trống mà slot đã qua ngưỡng sát giờ được đóng, không mời dồn (RB-3, RB-7). Bảo đảm "chậm nhất 1 phút" chỉ áp dụng khi tiến trình đang chạy | BR-23, Q34, Q37, BR-21, RB-3, RB-7 | Business Owner, IT (phạm vi BR-23 khi dừng hệ thống), người làm bài | **Có**: BR-23 thêm "bảo đảm 1 phút áp dụng khi hệ thống đang chạy; sau khởi động lại, đề xuất quá hạn được xử lý ở chu kỳ đầu tiên" |
| D-6 | **Một tiến trình, vòng xử lý trong web, có công tắc**: `worker.start()` chỉ được gọi trong `server.js` `start()` (test import `app` không chạy vòng); biến môi trường bật/tắt vòng xử lý (mặc định bật), chu kỳ, số lần trống mỗi chu kỳ, số lần thử tối đa. `tick()` bọc `try/catch` toàn bộ, cờ chống chạy chồng giải phóng trong `finally`, mỗi giao dịch của vòng đặt `SET LOCAL statement_timeout`, hẹn giờ gọi `unref()`. Log một dòng khi khởi chạy và mỗi lỗi (không có bảng nhịp tim, không sửa HT-API-01). Một ca kiểm thử khói chạy vòng với chu kỳ ngắn (RB-9). Không đổi `docker-compose.yml`, không thêm `restart` policy. Hệ thống **giả định chạy một tiến trình web** (OQ-06); thiết kế vẫn đúng khi trùng nhờ `skip locked`, update có điều kiện, chỉ mục BR-40 | OQ-06, nguyên tắc I, II, VIII, file 07, G-5, RB-4, RB-9, HT-GAP-13 | IT, người làm bài | Không |
| D-7 | **Xử lý lỗi không lộ SQL**: không sửa bộ xử lý lỗi toàn cục `server.js` (OQ-03, nguyên tắc I). (a) Router mới có middleware lỗi riêng: lỗi có `statusCode` (tạo bằng `httpError` hiện có) giữ nguyên; vi phạm chỉ mục duy nhất (mã `23505`) trả 409 thông báo tiếng Việt (BR-40); lỗi khác trả 500 "Lỗi hệ thống, vui lòng thử lại", chi tiết chỉ ghi log. (b) Hàm repository ghi lần trống (gọi từ service cũ) bắt lỗi DB và ném `httpError(500, ...)` thông báo tiếng Việt chung, nên endpoint cũ không lộ tên bảng mới. (c) Lỗi trong vòng xử lý chỉ ghi log, không bao giờ tới người dùng | BR-41, OQ-03, file 10 (ràng buộc kỹ thuật bổ sung), G-1, `server.js`, `src/errors` | IT, người làm bài | Không |
| D-8 | **Lần trống lỗi lặp lại**: mỗi lần xét lỗi tăng số lần thử và lưu lỗi gần nhất trên bản ghi lần trống; vượt số lần thử tối đa (mặc định 3, biến môi trường) thì đóng với kết quả "lỗi xử lý", staff thấy kết quả này trong danh sách lần trống / đề xuất (US-07, BR-44). Một lần trống lỗi không chặn lần trống khác (xét theo từng bản ghi, mỗi bản ghi một giao dịch) | RB-11, mục 2.3 (b), nguyên tắc VI | IT, BA, người làm bài | Không (cơ chế kỹ thuật, kết quả "lỗi xử lý" là giá trị lý do của BR-44; nếu BA coi là lý do nghiệp vụ mới thì cập nhật BR-44) |
| D-9 | **An toàn khi lặp và đồng thời**: tạo đề xuất, giữ chỗ slot và cập nhật lần trống trong **một** giao dịch; mọi chuyển trạng thái dùng update có điều kiện `where status = ...` (điểm chung 10); chỉ mục BR-40 là lớp chặn cuối; thêm chỉ mục duy nhất từng phần "một lần trống mở mỗi slot" (ràng buộc kỹ thuật, chi tiết ở Bước 4). Thứ tự khóa thống nhất: lịch -> slot -> đề xuất -> mục chờ -> lần trống (RK-1, F-2) | AC-06.10, BR-40, nguyên tắc V, RK-1, mục 4.3 #2, #5 | Người làm bài | Không |
| D-10 | **Điểm ghi lần trống**: chỉ ghi khi slot **chuyển** sang `available` dưới khóa dòng: hủy lịch (HT-API-16), staff mở lại slot đang `booked` (HT-API-11; nếu slot đang giữ cho đề xuất thì thu hồi đề xuất lý do "slot bị sửa" và đóng lần trống cũ trước, điểm chung 6), thêm slot `available` (HT-API-10, BR-42 tự loại slot quá khứ). Không ghi khi `updateSlot` nhận `status = available` cho slot vốn đã `available` (G-8). Không ghi cho BR-33 "Hủy do bác sĩ / bệnh viện" và cho thu hồi (BR-17) | BR-17, BR-27, BR-33, BR-34, BR-42, G-8, điểm chung 4, 6 | Người làm bài | Không |
| D-11 | **Cách ly test**: 14 test và test mới dùng `app` không qua `start()` và gọi `worker.tick()` trực tiếp; `resetData()` truncate cả bảng mới (điểm chung 7). Hướng dẫn chạy test ghi rõ: dừng server dev hoặc tắt vòng xử lý bằng biến môi trường khi chạy `npm test` trên cùng CSDL (HT-GAP-14) | Nguyên tắc I, VIII, RB-1, HT-GAP-14 | QA, người làm bài | Không |
| D-12 | **Các câu hỏi khác của Bước 2** (4.4): không sửa bộ xử lý lỗi toàn cục (theo 4.4 #5, D-7); giữ Reuse HT-API-02 cho chọn bệnh nhân (điểm chung 14, R-08); đo BR-41 vế 2 bằng một phép đo trước / sau HT-API-16 với 500 mục chờ hoạt động, vế 1 bằng mốc lần trống so với mốc tạo đề xuất (BR-44) | Mục 4.4, BR-41, R-15 | QA (cách đo), người làm bài | Không |

**Tóm tắt việc cần cập nhật Activity 1** (người điều phối cập nhật, file này không sửa Activity 1):

1. `BusinessRules.md` Q51: chuyển trạng thái, ghi câu trả lời D-1 (đại diện Medical Staff trong workshop, chờ xác nhận).
2. BR-27: bổ sung trạng thái slot sau thu hồi và việc đóng lần trống (D-1).
3. BR-35: bổ sung diễn giải lần trống ghi cùng giao dịch gốc (D-3), chờ Business Owner / IT.
4. BR-39: bổ sung định nghĩa "chưa được xét" (D-4).
5. BR-23: bổ sung phạm vi bảo đảm khi hệ thống dừng (D-5), chờ Business Owner / IT.

### 6.4 ADR

Đánh số tiếp theo ADR-001..007 của repo (`doc/adr/`). Bước 4 dùng các ADR này làm ràng buộc; khi hiện thực, ghi thành file trong `doc/adr/` (tài liệu trước code, nguyên tắc VII).

**ADR-008: Bản ghi lần trống làm hàng đợi bền (outbox), ghi cùng giao dịch thao tác gốc**

- Bối cảnh: BR-39 đòi slot trống chưa xét được phát hiện và xét lại sau khởi động lại; BR-27 cấm mời tiếp sau thu hồi; Q51 có thể để slot thu hồi ở `available`; `slots`, `appointments` không có mốc thay đổi và không được đổi cấu trúc (điểm chung 3). BR-44 vốn bắt buộc lưu "lần trống" và kết quả. BR-35 tách việc tạo đề xuất khỏi thao tác gốc.
- Quyết định: mỗi lần slot chuyển sang `available` (D-10) ghi một bản ghi lần trống trạng thái mở, cùng giao dịch với thao tác gốc, `on conflict do nothing` theo chỉ mục "một lần trống mở mỗi slot". Bản ghi này vừa là dữ liệu đo lường BR-44 vừa là hàng đợi công việc; không có bảng sự kiện riêng. "Chưa xét" theo D-4. Thu hồi đóng lần trống (D-1).
- Hệ quả: BR-39, BR-27 đúng không phụ thuộc Q51; endpoint cũ thêm một INSERT (BR-41 vế 2); lỗi INSERT làm hoàn tác thao tác gốc (chấp nhận theo D-3, che bằng D-7); `cancelAppointment`, `createSlot`, `updateSlot` phải chạy trong giao dịch (điểm chung 6; `createSlot` hiện chưa có giao dịch). Dự phòng nếu D-3 bị bác: ghi lần trống trong giao dịch riêng ngay sau commit, lỗi chỉ ghi log; chấp nhận mất lần trống khi tiến trình chết giữa hai giao dịch và đánh giá lại phương án.
- Phương án bị loại: A (xử lý đồng bộ trong request, cần ngoại lệ III, làm chậm endpoint cũ, quét bù suy luận); B (event bus trong bộ nhớ, sự kiện mất khi crash, phụ thuộc ngầm, quét suy luận trái BR-27); bảng `vacancy_events` riêng song song bản ghi lần trống (trùng dữ liệu, RB-8); suy luận "chưa xét" từ `slots` (không phân biệt được thu hồi / không lấp được).

**ADR-009: Vòng xử lý chạy trong tiến trình web, một tiến trình, có công tắc**

- Bối cảnh: compose chỉ có `app` và `db`, không có `restart` policy và không kiểm sức khỏe `app` (file 07); không được thêm dependency (nguyên tắc II); test import `app` không qua `start()`; workshop một buổi; OQ-06 giả định một tiến trình.
- Quyết định: `src/worker.js` export `tick()` và `start()`; `server.js` `start()` gọi `worker.start()` sau khi migrate, seed và `listen`. Chi tiết an toàn theo D-6. Không thêm service compose.
- Hệ quả: vẫn một lệnh `docker compose up`, không có vấn đề thứ tự migrate giữa hai tiến trình (RB-2); mất cô lập lỗi (G-5, R-D2, R-D3); có thể tách thành tiến trình riêng sau này chỉ bằng thêm entry point gọi `worker.start()`, không đổi kiến trúc.
- Phương án bị loại: C mặc định với worker tiến trình riêng (thêm vận hành và giám sát không có trong compose, worker chết âm thầm, thứ tự migrate); khởi chạy vòng trong module được `require` (làm `node --test` không kết thúc, chạy vòng trong test).

**ADR-010: Hết hạn đề xuất bằng polling trong cùng vòng xử lý**

- Bối cảnh: BR-23, Q34: hết hạn chậm nhất 1 phút sau hạn, không phụ thuộc truy cập; Q34 giao Architect chọn cơ chế và ghi ADR; R-04.
- Quyết định: theo D-5 (polling chu kỳ mặc định 10 giây, cấu hình được, < 60 giây; kiểm `expires_at` tại thời điểm phản hồi).
- Hệ quả: không có trạng thái trong bộ nhớ cần nạp lại khi khởi động; độ trễ tối đa bằng một chu kỳ; một truy vấn mỗi chu kỳ ngay cả khi không có việc (chấp nhận ở quy mô demo).
- Phương án bị loại: `setTimeout` từng đề xuất (Option A: phải nạp lại khi khởi động, phải `unref()`, nạp trùng khi nhiều tiến trình); xử lý hết hạn khi có truy cập (trái Q34).

**ADR-011: Lỗi của chức năng mới không lộ SQL, không đổi bộ xử lý lỗi cũ; lần trống lỗi có giới hạn thử**

- Bối cảnh: bộ xử lý lỗi toàn cục trả `error.message` (HT-GAP-06); BR-41 đòi lỗi tiếng Việt cho endpoint mới; file 10 cấm lộ SQL, tên bảng; nguyên tắc I cấm đổi phản hồi 16 endpoint; RB-11 sự kiện độc.
- Quyết định: theo D-7 và D-8.
- Hệ quả: endpoint mới và câu ghi mới trong endpoint cũ không lộ SQL; lỗi DB sẵn có của endpoint cũ giữ nguyên hành vi hiện tại (rủi ro có từ trước, ghi nhận, không xử lý trong phạm vi này); thêm hai trường kỹ thuật (số lần thử, lỗi gần nhất) cho bản ghi lần trống (chi tiết ở Bước 4).
- Phương án bị loại: sửa bộ xử lý lỗi toàn cục cho cả 16 endpoint (chạm nguyên tắc I, vượt Requirement); thử lại vô hạn (một bản ghi lỗi chiếm chu kỳ mãi).

### 6.5 Giả định cần theo dõi khi triển khai

| Mã | Giả định | Cách theo dõi / kiểm | Nếu sai thì |
|---|---|---|---|
| GA-1 | Business Owner / IT chấp nhận D-3 (BR-35) | Hỏi trước Bước 4; ghi kết quả vào Activity 1 | Áp dụng dự phòng ADR-008, đánh giá lại B so với C' (6.1 kịch bản 2) |
| GA-2 | Medical Staff chấp nhận D-1 (Q51 = `available`) | Hỏi trước Bước 4 | Đổi một hàm thu hồi trong `offerService` sang chặn giờ; kiến trúc không đổi |
| GA-3 | Hệ thống chạy một tiến trình web (OQ-06) | IT xác nhận trước Bước 5.1 | Thiết kế vẫn đúng (`skip locked`, update có điều kiện, BR-40); cần thêm khóa tư vấn quanh `migrate()` (RB-2) |
| GA-4 | 14 test cũ giữ xanh sau khi đưa `createSlot`, `updateSlot` vào giao dịch và thêm INSERT lần trống | Chạy `npm test` sau mỗi thay đổi service cũ, trước khi viết code mới | Dừng, sửa trước khi thêm tính năng (nguyên tắc I) |
| GA-5 | Chu kỳ 10 giây đủ cho trải nghiệm demo và BR-41 vế 1 (≤ 1 phút) | Đo mốc lần trống so với mốc tạo đề xuất (BR-44) khi demo | Giảm chu kỳ qua biến môi trường; không thêm cơ chế "đánh thức" trừ khi cần |
| GA-6 | INSERT lần trống không làm HT-API-16 chậm thêm quá 1 giây ở 500 mục chờ hoạt động (BR-41 vế 2) | Phép đo trước / sau (D-12) | Xem lại chỉ mục (HT-GAP-15) |
| GA-7 | Vòng xử lý không treo và không làm dừng tiến trình trong buổi học | Ca kiểm thử khói (D-6), đọc log khi demo | Tắt vòng bằng biến môi trường (rollback), endpoint cũ vẫn chạy |
| GA-8 | `pg.Pool` mặc định 10 client đủ khi vòng xử lý chạy tuần tự | Quan sát thời gian phản hồi trong phép đo GA-6 | Giới hạn số lần trống mỗi chu kỳ thấp hơn |
| GA-9 | Giá trị tham số Q4, Q5, Q13, Q15 (Assumed) giữ như hiện tại | OQ-11, Business Owner | Chỉ đổi biến môi trường; test AC phụ thuộc tham số đọc từ cấu hình |
| GA-10 | Học viên không chạy server dev cùng CSDL khi chạy test | Hướng dẫn D-11 | Test chập chờn; tắt vòng xử lý khi chạy test |

## Human Checkpoint

Người review: agent đóng vai Human (AI), thay cho người làm bài; người làm bài cần xác nhận lại.

Vai trò khi review: Software Architect của nhóm (người ra quyết định cuối cùng), đồng thời đại diện Medical Staff cho câu hỏi nghiệp vụ còn mở (Q51). Đã đối chiếu mục 1..5 với `ImpactAnalysis.md`, `ArchitectureAlternatives.md`, `BusinessRules.md` (BR-17, BR-21, BR-23, BR-27, BR-35, BR-39, BR-40, BR-44, Q20, Q33, Q34, Q45, Q51) và `server.js` (bộ xử lý lỗi, `start()`), `src/errors` (`httpError`).

- [x] **Rà soát kết quả đánh giá của AI.** Đã rà soát. Phân tích từng phương án (mục 2) và xử lý ba câu hỏi điều kiện của Bước 2 (2.0) là đúng và đủ căn cứ. Đồng ý phần lớn phản biện ở mục 5: Security không thể 0% (G-1), Thời gian không thể 0% khi có hạn chót một buổi (G-3), C' không được hưởng điểm tin cậy của C (G-5), C' cần công tắc, giới hạn thử và cách ly test (RB-4, RB-11, RB-1). Không đồng ý G-10 (C' khó cho đội hơn B) và một phần G-1 (chênh lệch Security được đóng bằng quyết định D-7 thay vì để thành điểm trừ). Bổ sung điểm AI và reviewer chưa chốt: dùng bản ghi lần trống làm outbox (RB-8), và một định nghĩa "chưa xét" thống nhất cho mọi sự kiện kích hoạt (D-4), làm điểm chung 13 không còn cần cơ chế riêng.
- [x] **Thảo luận các trade-offs giữa các phương án.** Trade-off cốt lõi là **độ bền của lần trống** so với **không chạm giao dịch của endpoint cũ**: C / C' bền nhưng đặt INSERT trong giao dịch cũ (BR-35); A / B giữ giao dịch cũ sạch nhưng phải suy luận "chưa xét" và có thể trái BR-27. Trade-off thứ hai là **cô lập lỗi** (C tách tiến trình) so với **vận hành một lệnh, một tiến trình** (C'). Nhóm chọn độ bền và vận hành đơn giản, chấp nhận mất cô lập lỗi và INSERT trong giao dịch cũ, có giảm thiểu (6.2 Trade-off chấp nhận).
- [x] **Xem xét các yếu tố thực tế như nguồn lực, thời gian, ngân sách và chiến lược phát triển hệ thống.** Nguồn lực: đội nhỏ, hiện thực bằng AI, nên tăng trọng số Độ đơn giản lên 15% và rút gọn C' (một bảng, một vòng, một tiến trình). Thời gian: một buổi Day 3, nên trọng số Thời gian 5% và loại C tách tiến trình. Ngân sách: không có hạ tầng thêm, không dependency mới (nguyên tắc II), không đổi compose. Chiến lược: bản demo dạy học (ADR-006) nên ưu tiên luồng tường minh, đúng phân lớp, không ngoại lệ nguyên tắc III; đường nâng cấp lên tiến trình riêng được giữ mở (ADR-009).
- [x] **Quyết định phương án kiến trúc cuối cùng.** Chọn **C' rút gọn** (6.2), kèm 12 quyết định D-1..D-12 và ADR-008..ADR-011. Quyết định là phán đoán của nhóm, không chỉ theo điểm: ma trận nhóm cho C' 3,35, cao nhất nhưng biên độ 0,20; lý do quyết định chính là BR-39 / BR-27 đúng không phụ thuộc Q51 và không cần ngoại lệ III. Quyết định có hiệu lực **có điều kiện** GA-1 (BR-35) và GA-2 (Q51).
- [x] **Ghi nhận các rủi ro được chấp nhận và các giả định cần theo dõi trong quá trình triển khai.** Rủi ro còn lại R-D1..R-D8 (6.2), giả định GA-1..GA-10 kèm cách theo dõi và hành động khi sai (6.5). Rủi ro có từ trước được ghi nhận, không xử lý trong phạm vi: endpoint cũ trả `error.message` cho lỗi DB (HT-GAP-06), compose không có `restart` (file 07), test dùng chung CSDL dev (HT-GAP-14).

### Kết luận

**Duyệt có điều kiện.** Phương án kiến trúc cuối cùng: **Option C theo biến thể C' rút gọn** (bản ghi lần trống làm outbox ghi cùng giao dịch gốc; một vòng `tick()` xử lý hết hạn và mời ứng viên chạy trong tiến trình web; một tiến trình; không đổi compose). Được dùng làm input cho Bước 4 với điều kiện:

1. Người làm bài xác nhận lại toàn bộ mục 6, đặc biệt trọng số và điểm ở 6.1, câu trả lời Q51 (D-1) đưa ra thay Medical Staff, và cách hiểu BR-35 (D-3).
2. Business Owner / IT xác nhận D-3 (BR-35) và D-5 (phạm vi BR-23 khi dừng hệ thống) trước Bước 4; nếu D-3 bị bác, áp dụng dự phòng ở ADR-008 và đánh giá lại.
3. Medical Staff xác nhận D-1 (Q51) trước Bước 4.
4. Người điều phối cập nhật Activity 1 theo 5 mục ở cuối 6.3 (Q51, BR-27, BR-35, BR-39, BR-23).
5. Bước 4 giữ đúng ADR-008..ADR-011 và điểm chung 1..14 của Bước 2; không thêm entity ngoài nhóm bảng nghiệp vụ đã có ở điểm chung 3 (bản ghi lần trống không tách thành hai bảng).
