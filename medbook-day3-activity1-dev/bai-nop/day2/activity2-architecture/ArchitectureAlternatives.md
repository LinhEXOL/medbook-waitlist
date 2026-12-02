# Bước 2: Architecture Exploration

Chức năng: **Dynamic Appointment Rescheduling & Waiting List Management** (MedBook). Vai trò: Software Architect.

## 1. Phạm vi

- Input: `ImpactAnalysis.md` (Task-specific Context, Impact Analysis Matrix dòng 1..35, RK-1..RK-14, OQ-01..OQ-13 kèm quyết định Human, đã duyệt có điều kiện). Current System Context chỉ tra khi cần: `server.js`, `src/services/appointmentService.js`, `slotService.js`, `src/routes/*.routes.js`, `userRepository.js`, ADR-003, ADR-004, ADR-005, ADR-006, file 10 (nguyên tắc I..VIII), file 07 (vận hành).
- Story trong phạm vi: 13 Must (US-01, 02, 04, 05, 06, 07, 08, 09, 10, 11, 12, 17, 18), US-03 (Should), US-13, US-14, US-19 (Could). Không xét US-15, US-16 [BỎ].
- Mục tiêu: đưa ra **03 phương án kiến trúc khác nhau** về cách tổ chức và phối hợp thành phần. **Không chọn phương án cuối cùng** (thuộc Bước 3). Không thêm Requirement / BR; chỗ thiếu thông tin ghi **Cần xác nhận**.
- Bước này phải giải quyết hai câu hỏi được giao: **OQ-05** (đặt logic chọn ứng viên ở đâu để không vi phạm nguyên tắc III) và **OQ-13** (staff chọn bệnh nhân khi thêm mục chờ thế nào, không đổi HT-API-02).

### Ba chiều thiết kế dùng để tạo khác biệt

| Chiều | Option A | Option B | Option C |
|---|---|---|---|
| Vị trí "offer engine" và cách phối hợp với service cũ | Gắn thẳng vào service hiện có, dùng một module lõi nghiệp vụ chung, chạy **đồng bộ** trong request | **Service mới** trong cùng tiến trình, phối hợp với service cũ qua **event bus trong bộ nhớ** (module `events` có sẵn của Node), xử lý **bất đồng bộ** | **Hàng đợi bền trong DB (outbox)**, service cũ chỉ ghi sự kiện trong chính giao dịch gốc; **worker tiến trình riêng** tiêu thụ |
| Cơ chế hết hạn (BR-23, R-04) | Bộ hẹn giờ `setTimeout` cho **từng đề xuất** trong tiến trình, nạp lại từ DB khi khởi động | **Quét định kỳ** `setInterval` trong tiến trình web | Vòng lặp polling của **worker** (cùng vòng xử lý sự kiện) |
| Phát hiện lần trống chưa xét sau restart (BR-39) | Quét bù khi `start()` | Quét định kỳ kiêm quét bù | Sự kiện nằm trong DB, không mất; worker xử lý tiếp |

### Các điểm chung bắt buộc cho cả ba phương án (không phải điểm khác biệt)

Các điểm sau do BR / quyết định Human đã chốt, nên cả ba phương án đều phải tuân theo:

1. **Giữ chỗ bằng `slots.status = booked` không có lịch hẹn** (BR-22, ADR-003), không thêm giá trị mới vào CHECK của `slots`. Phương án "thực thể hold riêng thay cho `booked`" **không được xét** vì trái BR-22 (Đã quyết) và buộc HT-API-07, 08, 12, HT-API-06 phải kiểm thêm bảng hold, tức sửa endpoint cũ (trái nguyên tắc I). "Giữ cho đúng đề xuất" được kiểm bằng ảnh chụp ngày / giờ slot lưu trong bản ghi đề xuất (BR-34).
2. **Không thêm trường vào `slotSelect` hay phản hồi 16 endpoint cũ** (OQ-02). Nhãn "đang giữ cho đề xuất" (US-18) lấy từ endpoint mới liệt kê đề xuất theo trạng thái cho staff (US-07); frontend ghép theo `slotId` với HT-API-09.
3. **Dữ liệu mới** (tên dự kiến, tách entity cụ thể ở Bước 4): mục chờ (BR-15), lịch sử ưu tiên (BR-36), lần trống và kết quả (BR-21, BR-26, BR-44), đề xuất kèm ảnh chụp ngày / giờ slot và `expires_at timestamptz` (BR-23, BR-34). Danh sách loại vĩnh viễn theo slot (BR-18) suy ra từ đề xuất đã từ chối / hết hạn. Ba chỉ mục duy nhất từng phần của BR-40 và chỉ mục hiệu năng HT-GAP-15 (Impact dòng 20, 21). Bảng `slots`, `appointments` không đổi cấu trúc.
4. **"Hủy do bác sĩ / bệnh viện"** (US-09, BR-33): endpoint staff mới, một giao dịch khóa lịch → slot (cùng thứ tự F-2) → mục chờ; không phát sinh sự kiện BR-17. Áp dụng cho lịch `booked`, `confirmed` (OQ-08). Chủ sở hữu: service phụ trách mục chờ (`waitlistService`), gọi thẳng `appointmentRepository.findForUpdate`, `updateStatus` và `slotRepository.findForUpdate`, `updateStatus` (Reuse), không gọi `appointmentService.cancelAppointment` (nguyên tắc III). *(sửa ở Human checkpoint)*
5. **Thu hồi đề xuất** (US-08, BR-27): không mời tiếp; BR-17 đã cập nhật, thu hồi không phải sự kiện kích hoạt. Trạng thái slot sau thu hồi (`available` hay chặn giờ) **Cần xác nhận**: Q51 (Open, Medical Staff, nguồn OQ-09) *(sửa ở Human checkpoint)*; cả ba phương án để quyết định này ở một hàm duy nhất trong service phụ trách đề xuất.
6. **`slotService.updateSlot` đưa vào giao dịch có khóa dòng** (OQ-04, RK-3): mở lại slot đang giữ thì đề xuất chuyển "đã thu hồi" lý do "slot bị sửa" trước khi xét lần trống mới (BR-34); request / response / mã lỗi giữ nguyên.
7. **`seed.js`** không mở lại slot đang giữ, `resetData()` truncate cả bảng mới (OQ-07, RK-4).
8. **Múi giờ**: so sánh trong SQL theo `Asia/Ho_Chi_Minh` (ví dụ `(date + start_time) at time zone 'Asia/Ho_Chi_Minh'`), không đổi cấu hình DB (BR-32, Q24, RK-6).
9. **Tham số** hạn phản hồi, ngưỡng sát giờ, số lượt mời, chu kỳ quét đọc từ biến môi trường (BR-21, BR-23, Q37); giá trị Q4, Q5, Q13, Q15 vẫn **Cần xác nhận** (OQ-11).
10. **Mọi chuyển trạng thái đề xuất / mục chờ** dùng update có điều kiện `... where status = 'pending' returning` (nguyên tắc V, mẫu `confirmBooked`), nên hai lần xử lý đồng thời chỉ một lần thắng (AC-06.10, OQ-06).
11. **Frontend** thêm panel staff (danh sách chờ, đề xuất, nút "Hủy do bác sĩ / bệnh viện" tách khỏi nút "Hủy") và panel patient (đề xuất, mục chờ của tôi); `loadManageSlots` ẩn "Chặn giờ / Mở lại" cho slot đang giữ (BR-34, RK-14). Không thêm framework (ADR-007).
12. **Không thêm dependency runtime** (nguyên tắc II): cả ba chỉ dùng `express`, `pg` và module có sẵn của Node.js.
13. **Hủy mục chờ đang có đề xuất chờ** (US-04, US-14, BR-27 "coi như từ chối") làm phát sinh sự kiện mời kế tiếp (BR-17: đề xuất bị từ chối). Luồng này thuộc `waitlistService`, nên mỗi phương án phải kích hoạt mời kế tiếp mà không để `waitlistService` gọi `offerService` (nguyên tắc III): A gọi `vacancyCore`; B phát sự kiện lên bus; C ghi sự kiện vào hàng đợi. Chấp nhận thất bại vì trùng giờ (BR-37, Q39) xử lý tương tự. *(sửa ở Human checkpoint)*
14. **Chọn bệnh nhân khi thêm mục chờ** (OQ-13): mặc định cả ba Reuse HT-API-02 qua `state.users` mà `views/login.js` đã nạp sẵn (`state.users = await api("/api/demo-users")`), lọc `role = patient`; server kiểm BR-14 bằng hàm mới trong `userRepository` hiện có (bảng `users` có `role`, `patient_id`). Endpoint tra cứu riêng là biến thể tùy chọn, xem 4.2. *(sửa ở Human checkpoint)*

---

## 2. Mô tả chi tiết từng phương án

### Option A: Mở rộng tại chỗ, xử lý đồng bộ trong request

#### Ý tưởng kiến trúc chính

Không tách "offer engine" thành thành phần chạy riêng. Mỗi service hiện có tại điểm phát sinh sự kiện (BR-17) tự mở **giao dịch thứ hai ngay sau `commit`** và gọi một **module lõi nghiệp vụ dùng chung** `vacancyCore` (thư mục `src/services/`, chỉ export hàm nhận `client` và gọi repository, không export cho route). Toàn bộ chuỗi "ghi lần trống → chọn ứng viên → giữ chỗ → tạo đề xuất" chạy xong **trước khi** endpoint trả phản hồi. Hết hạn dùng `setTimeout` gắn cho từng đề xuất khi tạo; khi khởi động, `start()` nạp lại hẹn giờ cho đề xuất đang chờ và quét bù slot trống chưa xét.

```mermaid
flowchart LR
  R["Route cũ: cancel / POST slots / PUT slots"] --> S["appointmentService / slotService (Extend)"]
  S -->|"tx1: thao tác gốc, commit"| DB[(PostgreSQL)]
  S -->|"tx2 sau commit"| VC["vacancyCore (module lõi dùng chung)"]
  R2["Route mới: offers, waitlist"] --> OS["offerService, waitlistService (New)"]
  OS --> VC
  VC --> REPO["Repository mới + slotRepository"]
  REPO --> DB
  VC -->|"tạo đề xuất"| T["setTimeout theo từng đề xuất"]
  T -->|"đến hạn"| OS
```

#### Reuse

- `slotRepository.findForUpdate`, `updateStatus`, `listAvailable`, `listAvailableByDoctor`, `slotSelect`, `listAllUpcoming`; `appointmentRepository.create`, `findForUpdate`, `updateStatus`, `countActiveBySlot`, `findDetailedById`; `doctorRepository.searchDoctors`.
- `bookAppointment`, `confirmAppointment`, `listMyAppointments`, `listAppointmentsForStaff` không sửa (Impact dòng 17, 18, 19).
- `pool.getClient`, `query`, `httpError`, `toInt`, `required`, `demoAuth`, `requireRole`; mẫu giao dịch `begin → for update → commit / rollback` (ADR-004); frontend `api.js`, `ui.js`, `login.js`.
- **HT-API-02 `GET /api/demo-users`** và `state.users` đã nạp ở `views/login.js` cho việc chọn bệnh nhân; `userRepository` (thêm hàm kiểm BR-14) (OQ-13, xem 4.2).

#### Extend / New

- Extend: `appointmentService.cancelAppointment` (tx2 sau commit), `slotService.createSlot` (tx2), `slotService.updateSlot` (Modify: giao dịch, thu hồi rồi tx2), `slotRepository.findForUpdate` (trả thêm ngày / giờ cho BR-34, không đổi `slotSelect`), `migrate.js`, `seed.js`, `server.js` (gắn router mới; `start()` nạp lại hẹn giờ và quét bù).
- New: `vacancyCore` (module lõi), `waitlistService` (US-01..04, 09, 13, 14), `offerService` (US-07, 08, 10, 11, 12, 19, hết hạn), repository mới cho mục chờ / lịch sử / lần trống / đề xuất, 2 file route mới, view frontend.
- Không thêm tiến trình, không thêm bảng ngoài danh sách chung.

#### Cách tích hợp với hệ thống hiện tại

- Điểm tích hợp nằm **bên trong** 3 hàm service cũ, sau `client.release()` của giao dịch gốc, trước `return findDetailedById(...)`. Lỗi ở tx2 bị bắt và ghi log, không ném ra ngoài, nên phản hồi giữ nguyên (BR-35).
- Từ chối / hết hạn / chấp nhận thất bại vì trùng giờ (BR-37) trong `offerService` cũng gọi `vacancyCore` để mời người kế tiếp ngay trong request đó.
- Không đổi cách gắn route cũ; route mới theo đúng khuôn mẫu ADR-006 (một route gọi đúng một hàm service).

#### Thay đổi chính về API, interaction, data

- API: chỉ thêm endpoint mới dưới `/api` (staff: mục chờ CRUD + sửa ưu tiên, danh sách đề xuất theo trạng thái, thu hồi, hủy do bác sĩ / bệnh viện, kết quả lần trống; patient: đề xuất của tôi, chấp nhận, từ chối, mục chờ của tôi, hủy mục chờ). 16 endpoint cũ giữ hợp đồng; HT-API-10, 11, 16 chậm thêm đúng bằng thời gian tx2.
- Interaction: đồng bộ; khi HT-API-16 trả về, đề xuất (nếu có ứng viên) **đã tồn tại**.
- Data: chỉ phần chung (mục 1, điểm 3).

#### Requirement / AC / BR chính giải quyết

US-05 (AC-05.1..05.12; BR-17, 18, 19, 20, 21, 22, 42), US-06 (AC-06.1..06.10; BR-23, 25, 26), US-11 (AC-11.1..11.12; BR-24, 37), US-12, US-08 (AC-11.6, AC-11.12; BR-27), US-09 (AC-09.1..09.5; BR-33), US-17 (BR-26), US-18 (AC-05.1, AC-06.1, AC-11.11; BR-22, BR-34), US-01..04, 07, 10, 13, 14, 19 (BR-14, 15, 16, 28..31, 36, 38), NFR BR-35, 39, 40, 41, 44.

#### Ưu điểm

- Ít thành phần nhất, không có tiến trình hay vòng lặp nền (ngoài hẹn giờ), dễ dạy và dễ đọc theo một mạch.
- **Kiểm thử tất định**: test gọi HT-API-16 rồi kiểm ngay đề xuất, không cần chờ / hook; phù hợp nguyên tắc VIII cho AC-05.x, AC-06.x.
- Đề xuất xuất hiện gần như tức thì (vượt yêu cầu "trong 1 phút" của BR-41).

#### Hạn chế

- **Nguyên tắc III bị vi phạm theo nghĩa đen** *(sửa ở Human checkpoint)*: file 10 định nghĩa service là tầng "chứa luật nghiệp vụ và giao dịch" và "Service KHÔNG được gọi service khác, chỉ gọi xuống repository". `vacancyCore` chứa BR-18..BR-22 và mở giao dịch, tức là service theo đúng định nghĩa này, dù không có endpoint; 3 service (`appointmentService`, `slotService`, `offerService`) và `waitlistService` (điểm chung 13) cùng gọi nó. Lập luận "không tạo vòng phụ thuộc" chỉ đáp ứng *lý do* của nguyên tắc, không đáp ứng *quy tắc*. Nếu Bước 3 chọn A, phải ghi ngoại lệ có lý do và nêu vì sao phương án đơn giản hơn bị bỏ (đoạn cuối file 10), dự kiến bằng một ADR mới. Không còn là "vùng xám" để Architect diễn giải.
- Sửa nhiều nhất vào service cũ (3 hàm), tăng rủi ro hồi quy 14 test (nguyên tắc I).
- Độ trễ thêm vào HT-API-10, 11, 16 (RK-12) tỷ lệ với số mục chờ phù hợp; mục tiêu ≤ 1 giây ở 500 mục chờ (BR-41) chưa có cách đo (R-15).
- Hẹn giờ trong bộ nhớ mất khi restart (bù bằng nạp lại khi `start()`); khoảng hở giữa `commit` tx1 và tx2 nếu tiến trình chết đúng lúc đó (lần trống chưa ghi).
- Quét bù khi `start()` gặp cùng vấn đề "suy ra slot chưa xét" như Option B: slot `available` không có lần trống đang mở có thể là slot đã "không lấp được" (US-17) hoặc, nếu Q51 chọn `available`, slot vừa bị **thu hồi**; xét lại chúng là mời ngoài BR-17 và trái BR-27. Bảng `slots` không có cột thời điểm thay đổi, `appointments` không có thời điểm hủy, nên không phân biệt được nếu không ghi dấu trong giao dịch gốc (điều này kéo A về gần cơ chế của C). *(sửa ở Human checkpoint)*
- Không có vòng nền: lỗi tx2 bị nuốt thì slot giữ `available` (đúng BR-35) nhưng chỉ được xét lại ở lần khởi động sau; `setTimeout` của đề xuất tạo trong test giữ tiến trình `node --test` sống tới 30 phút nếu không `unref()`. *(sửa ở Human checkpoint)*

#### Trade-off và rủi ro chính

- Đổi **đơn giản + tất định** lấy **độ trễ endpoint cũ + mức xâm lấn vào service cũ**.
- RK-1 tăng: tx2 chạy ngay trong request của nhiều luồng cùng lúc (hủy, mở lại, thêm slot, từ chối), cạnh tranh khóa slot / đề xuất / mục chờ nhiều hơn; cần thứ tự khóa thống nhất (lịch → slot → đề xuất → mục chờ).
- RK-5: mỗi đề xuất một `setTimeout`; số hẹn giờ bằng số đề xuất đang chờ (tối đa bằng số slot đang giữ, nhỏ). Hai tiến trình (OQ-06) cùng nạp lại hẹn giờ thì update có điều kiện đảm bảo chỉ một bên thắng.

---

### Option B: Offer engine là service mới trong cùng tiến trình, phối hợp qua event bus trong bộ nhớ, quét định kỳ

#### Ý tưởng kiến trúc chính

Tách toàn bộ nghiệp vụ lần trống / đề xuất vào **service mới** `offerService` (và `waitlistService` cho mục chờ). Service cũ **không gọi** service mới: sau `commit` chúng chỉ **phát sự kiện** `slot.vacated {slotId, cause}` lên một event bus trong bộ nhớ (`src/events/bus.js` bọc `EventEmitter` của Node, không phải dependency). `offerService` đăng ký lắng nghe khi khởi động và xử lý **bất đồng bộ**. Lưu ý kỹ thuật *(sửa ở Human checkpoint)*: `EventEmitter.emit` gọi listener **đồng bộ** ngay trong request; bus phải tự hoãn (`setImmediate`) và bọc `try / catch` thì mới thật sự tách khỏi request (xem Cách tích hợp). Một **vòng quét định kỳ** (`setInterval`, chu kỳ cấu hình, ví dụ 15..30 giây) trong `server.js` gọi `offerService.sweep()` để: đánh dấu đề xuất quá hạn và mời kế tiếp (BR-23), xử lý lần trống đã ghi nhưng chưa xét, và quét bù khi khởi động (BR-39).

```mermaid
flowchart LR
  R["Route cũ"] --> S["appointmentService / slotService (Extend nhẹ)"]
  S -->|"tx gốc, commit"| DB[(PostgreSQL)]
  S -->|"emit slot.vacated"| BUS["Event bus trong bộ nhớ (events)"]
  BUS -->|"bất đồng bộ"| OS["offerService (New)"]
  R2["Route mới"] --> OS
  R2 --> WS["waitlistService (New)"]
  TICK["setInterval trong server.js"] -->|"sweep: hết hạn, lần trống tồn đọng"| OS
  OS --> REPO["Repository mới + slotRepository"]
  WS --> REPO
  REPO --> DB
```

#### Reuse

- Như Option A về repository, middleware, utils, frontend và các service cũ không sửa.
- `appointmentService.cancelAppointment`, `slotService.createSlot` giữ nguyên logic, chỉ thêm 1 dòng phát sự kiện sau commit.

#### Extend / New

- Extend: `cancelAppointment`, `createSlot` (phát sự kiện), `updateSlot` (Modify: giao dịch, thu hồi đề xuất khi mở lại slot đang giữ, phát sự kiện), `slotRepository.findForUpdate`, `migrate.js`, `seed.js`, `server.js` (đăng ký listener, khởi chạy `setInterval`, quét bù trong `start()`).
- New: `src/events/bus.js` (module hạ tầng nhỏ, không phải service), `offerService`, `waitlistService`, repository mới, route mới, view frontend. Chọn bệnh nhân theo điểm chung 14 (Reuse HT-API-02); đã bỏ `patientRepository` mới và endpoint tra cứu khỏi mặc định *(sửa ở Human checkpoint)*.

#### Cách tích hợp với hệ thống hiện tại

- Service cũ chỉ biết bus, không import `offerService`, nên phụ thuộc một chiều: `offerService` → bus ← service cũ. Không có service gọi service theo nghĩa import / gọi hàm trực tiếp.
- `bus.js` phải: gọi handler qua `setImmediate`, bắt cả lỗi ném đồng bộ lẫn promise bị từ chối. Nếu không, lỗi ném đồng bộ lan ngược vào `cancelAppointment` sau `commit` và trả 500 cho thao tác đã thành công (trái BR-35, nguyên tắc I); promise bị từ chối không bắt sẽ làm Node 20 dừng tiến trình (mặc định `unhandled-rejections=throw`). Handler chạy song song với `findDetailedById` chứ không chắc sau khi phản hồi gửi; hiện `appointmentSelect` không trả `slots.status` nên phản hồi HT-API-16 không bị ảnh hưởng. *(sửa ở Human checkpoint)*
- Handler của bus ghi lần trống trong giao dịch riêng (BR-35) rồi chọn ứng viên; lỗi chỉ ghi log. Nếu handler không chạy (tiến trình chết), vòng quét lần sau xử lý lần trống tồn đọng.
- Từ chối / hết hạn / chấp nhận thất bại (BR-37): `offerService` xử lý mời kế tiếp nội bộ (cùng service, không vi phạm III).
- `start()`: migrate, seed, đăng ký listener, chạy `sweep()` một lần (quét bù), rồi `setInterval`. Test dùng `app` không qua `start()` (Impact dòng 23) nên test gọi `offerService.sweep()` hoặc chờ handler qua hàm `drain()` dành cho test.

#### Thay đổi chính về API, interaction, data

- API: như Option A (chọn bệnh nhân Reuse HT-API-02, điểm chung 14) *(sửa ở Human checkpoint)*. HT-API-02 không đổi.
- Interaction: bất đồng bộ; HT-API-16 trả về trước khi có đề xuất; đề xuất xuất hiện sau vài mili giây đến tối đa một chu kỳ quét (phải ≤ 1 phút, BR-41).
- Xử lý lỗi (OQ-03): như Option A, endpoint mới tự dịch lỗi DB sang thông báo tiếng Việt, không đổi bộ xử lý lỗi toàn cục *(sửa ở Human checkpoint)*. Bản trước gắn mặc định "sửa bộ xử lý lỗi tập trung" vào B; đã tách ra vì đây là thay đổi độc lập với kiến trúc, không có Requirement nào đòi (BR-41 chỉ ràng buộc endpoint mới) và chạm nội dung phản hồi 500 của 16 endpoint cũ (nguyên tắc I). Việc sửa toàn cục chuyển thành câu hỏi riêng cho Bước 3, áp dụng được cho bất kỳ phương án nào.
- Data: phần chung.

#### Requirement / AC / BR chính giải quyết

Như Option A. Điểm khác: BR-35 thỏa mạnh hơn (thao tác gốc hoàn toàn tách khỏi tạo đề xuất), BR-41 (độ trễ endpoint cũ gần như không đổi), BR-23 và AC-06.10 dựa vào vòng quét + update có điều kiện.

#### Ưu điểm

- Service cũ gần như không đổi (1 dòng emit), giảm rủi ro hồi quy 14 test (ưu tiên 2, 4).
- Tách bạch trách nhiệm: toàn bộ BR-17..BR-27 có một chủ sở hữu duy nhất là `offerService` (nguyên tắc VI "một thành phần chịu trách nhiệm duy nhất").
- Endpoint cũ không chậm thêm (RK-12 gần như biến mất).
- Cơ chế hết hạn chỉ một vòng quét, đơn giản hơn quản lý nhiều `setTimeout`; tự sửa sai nếu có lần bỏ sót.

#### Hạn chế

- **Nguyên tắc III**: không vi phạm theo nghĩa đen (không service nào gọi service), nhưng event bus là **phụ thuộc ngầm**: đọc `cancelAppointment` không thấy ngay ai xử lý tiếp. Với mục tiêu dạy học (ADR-006 lý do 1) đây là điểm trừ. **Cần xác nhận** Architect có chấp nhận event bus như cơ chế phối hợp không.
- Sự kiện trong bộ nhớ **mất khi tiến trình chết** giữa `commit` và lúc handler ghi lần trống: slot `available` nhưng không có bản ghi lần trống. Quét bù khi khởi động phải tự suy ra "slot trống chưa xét" (slot `available`, còn ≥ ngưỡng sát giờ, có mục chờ phù hợp, không có lần trống đang mở). Suy luận này có thể **xét lại cả slot đã "không lấp được" trước đó**, làm mời mục chờ được thêm sau đó, tức hành vi ngoài danh sách sự kiện BR-17. Nếu Q51 chọn trả slot `available` sau thu hồi, quét định kỳ sẽ **mời vào slot vừa thu hồi** trong vòng một chu kỳ, trái BR-27 và BR-17 (đã cập nhật); muốn tránh phải đọc lịch sử đề xuất / lần trống của slot, mà không phân biệt được với một lần hủy mới vì `slots`, `appointments` không có thời điểm thay đổi. *(sửa ở Human checkpoint)* Cách định nghĩa "chưa được xét" của BR-39: **Cần xác nhận**.
- Test bất đồng bộ: cần hook `drain()` / gọi `sweep()` để test tất định, phải chú ý để không thành "test từ code" (nguyên tắc VIII).

#### Trade-off và rủi ro chính

- Đổi **độ trễ endpoint cũ + mức xâm lấn** lấy **phụ thuộc ngầm + tính bền của sự kiện yếu**.
- RK-5: một vòng quét, an toàn khi chạy trùng nhờ update có điều kiện; độ trễ hết hạn tối đa = chu kỳ quét, phải cấu hình < 1 phút (BR-23).
- OQ-06: nếu chạy nhiều tiến trình, sự kiện chỉ đến tiến trình phát; tiến trình khác chỉ thấy qua vòng quét. Vẫn đúng nhờ chỉ mục duy nhất BR-40 và update có điều kiện, chỉ chậm hơn.

---

### Option C: Hàng đợi bền trong DB (outbox) và worker tiến trình riêng

#### Ý tưởng kiến trúc chính

Dùng chính PostgreSQL làm **hàng đợi bền**. Mọi điểm phát sinh sự kiện chỉ **ghi một dòng sự kiện** (ví dụ bảng `vacancy_events`: `slot_id`, `cause`, `created_at`, `processed_at`) **trong cùng giao dịch gốc** thông qua repository (service → repository, đúng nguyên tắc III). Một **worker** (`worker.js`, cùng image, chạy bằng `node worker.js`, là service thứ hai trong `docker-compose`) lặp theo chu kỳ: lấy sự kiện chưa xử lý bằng `select ... for update skip locked`, gọi `offerService.processEvent()` để ghi lần trống / chọn ứng viên / giữ chỗ; trong cùng vòng lặp gọi `offerService.expireDue()` cho đề xuất quá hạn. Từ chối, chấp nhận thất bại cũng chỉ ghi sự kiện để worker mời kế tiếp. Tiến trình web không có tác vụ nền.

```mermaid
flowchart LR
  R["Route cũ"] --> S["appointmentService / slotService (Extend)"]
  S -->|"cùng tx gốc: thao tác + ghi vacancy_events"| DB[(PostgreSQL: bảng nghiệp vụ + vacancy_events)]
  R2["Route mới"] --> OS1["offerService / waitlistService (web)"]
  OS1 -->|"từ chối: ghi sự kiện"| DB
  W["worker.js (tiến trình riêng)"] -->|"poll: for update skip locked"| DB
  W --> OS2["offerService.processEvent / expireDue"]
  OS2 --> REPO["Repository"]
  REPO --> DB
```

#### Reuse

- Như Option A / B về repository, middleware, utils, frontend, service cũ không sửa.
- Cùng mã `offerService` dùng cho cả web và worker (worker chỉ là entry point khác, không có logic riêng).
- `pool.js` dùng lại cho worker; Dockerfile dùng lại (đổi lệnh chạy).

#### Extend / New

- Extend: `cancelAppointment` (thêm 1 lệnh ghi sự kiện trong giao dịch đã có), `createSlot` và `updateSlot` (hiện **không có giao dịch**: `createSlot` chỉ gọi `slotRepository.createSlot` qua `query` của pool, nên phải mở giao dịch mới cho INSERT slot + INSERT sự kiện, hoặc gộp thành một câu SQL; `updateSlot` thêm giao dịch và thu hồi theo BR-34) *(sửa ở Human checkpoint)*, `slotRepository.findForUpdate`, `migrate.js` (thêm bảng sự kiện), `seed.js`, `server.js` (chỉ gắn router).
- New: `vacancyEventRepository`, `worker.js` (entry point + vòng lặp), service `worker` trong `docker-compose.yml`, `offerService`, `waitlistService`, repository mới, route mới, view frontend; chọn bệnh nhân theo điểm chung 14 *(sửa ở Human checkpoint)*.
- Thành phần mới đáng chú ý theo ưu tiên 5: **một tiến trình** và **một bảng** (hàng đợi). Lý do: sự kiện không mất (BR-39), endpoint cũ không chậm (BR-41), hết hạn không phụ thuộc truy cập (BR-23), hai worker chạy đồng thời vẫn an toàn (AC-06.10).

#### Cách tích hợp với hệ thống hiện tại

- Service cũ chỉ thêm một lời gọi repository trong giao dịch gốc (với `createSlot`, `updateSlot` là giao dịch mới được thêm, xem Extend), không biết tới `offerService`. Phản hồi HT-API-10, 11, 16 phản ánh trạng thái lúc thao tác gốc hoàn tất (BR-35).
- **Biến thể triển khai**: nếu không muốn tiến trình thứ hai, vòng lặp worker có thể chạy trong `start()` của tiến trình web; kiến trúc hàng đợi bền giữ nguyên, chỉ mất tính cô lập lỗi. Lựa chọn triển khai này **Cần xác nhận** với IT (OQ-06, file 07: compose không có `restart` policy).
- Test: test dùng `app` nên worker không chạy; test gọi trực tiếp một lần lặp `worker.tick()` để xử lý sự kiện tất định.

#### Thay đổi chính về API, interaction, data

- API: như Option A (chọn bệnh nhân Reuse HT-API-02) *(sửa ở Human checkpoint)*. Xử lý lỗi (OQ-03): mặc định như Option A, chỉ endpoint mới dịch lỗi DB sang thông báo tiếng Việt, không đổi bộ xử lý lỗi toàn cục.
- Interaction: bất đồng bộ, độ trễ tạo đề xuất và hết hạn tối đa = chu kỳ poll (cấu hình, phải < 1 phút theo BR-23, BR-41).
- Data: phần chung cộng bảng sự kiện; sự kiện đã xử lý được giữ lại làm dấu vết đo lường (BR-44) và không xóa trong v1 (BR-43).

#### Requirement / AC / BR chính giải quyết

Như Option A. Điểm mạnh riêng: BR-39 (không có khoảng hở mất sự kiện), BR-23 (hết hạn không phụ thuộc truy cập web), AC-06.10 và BR-40 (`skip locked` + update có điều kiện + chỉ mục duy nhất), BR-41 (endpoint cũ chỉ thêm 1 câu INSERT).

#### Ưu điểm

- Tuân thủ nguyên tắc III và khuôn mẫu ADR-006 rõ ràng nhất: service cũ → repository; worker → service; không có phụ thuộc ngầm.
- Bền vững nhất trước restart và chạy trùng; ghi sự kiện cùng giao dịch gốc nên "slot trống" và "sự kiện cần xét" không bao giờ lệch nhau.
- Một worker xử lý sự kiện tuần tự, giảm cạnh tranh khóa giữa nhiều luồng (giảm RK-1). Với nhiều worker, `skip locked` chỉ tránh hai worker lấy cùng một sự kiện, không tuần tự hóa theo slot; hai sự kiện của cùng slot vẫn có thể chạy song song và dựa vào khóa dòng slot + chỉ mục BR-40 *(sửa ở Human checkpoint)*.
- Dễ mở rộng sau này (thêm loại sự kiện, nhiều worker).

#### Hạn chế

- Thêm **tiến trình vận hành mới**: compose không có `restart` policy và không kiểm sức khỏe `app` (file 07), worker chết âm thầm thì không có hết hạn, không có đề xuất, vi phạm BR-23 / BR-41 mà không ai biết. Cần cơ chế giám sát tối thiểu: **Cần xác nhận**.
- **BR-35 cần diễn giải**: lệnh ghi sự kiện nằm trong giao dịch gốc, nếu lệnh này lỗi thì thao tác gốc bị hoàn tác. BR-35 chỉ nói "tạo đề xuất là giao dịch tách", ghi sự kiện không phải tạo đề xuất, nhưng có thể bị xem là lệch tinh thần "lỗi chức năng mới không ảnh hưởng thao tác gốc". **Cần xác nhận**. Phương án dự phòng: ghi sự kiện ngay sau commit (mất lợi thế bền của outbox).
- Nhiều thành phần nhất, độ phức tạp cao nhất so với quy mô demo 6 bảng (ADR-006 từng từ chối kiến trúc nặng); hai tiến trình cùng chạy migrate khi khởi động phải được xử lý (worker không chạy seed / migrate, hoặc chờ web xong): **Cần xác nhận**.
- Thông báo tới bệnh nhân vẫn chỉ trong ứng dụng; độ trễ poll cộng với frontend không tự làm mới (RK-13).

#### Trade-off và rủi ro chính

- Đổi **độ tin cậy, tính bền, tuân thủ phân lớp** lấy **chi phí vận hành và số thành phần**.
- RK-5 xử lý tốt nhất về logic, nhưng dời rủi ro sang "worker có đang chạy không".
- Nguyên tắc II không vi phạm (vòng lặp bằng `setTimeout` / `setInterval` thuần, `pg`); nguyên tắc I không vi phạm (chỉ thêm 1 INSERT trong giao dịch, request / response không đổi).

---

## 3. Architecture Alternatives

| | Option A | Option B | Option C |
|---|---|---|---|
| **Ý tưởng chính** | Mở rộng tại chỗ: service cũ tự chạy giao dịch thứ hai sau commit, gọi module lõi `vacancyCore` dùng chung; xử lý **đồng bộ** trong request; hết hạn bằng `setTimeout` từng đề xuất | Service mới `offerService` trong cùng tiến trình; service cũ phát sự kiện qua **event bus trong bộ nhớ**; xử lý **bất đồng bộ**; hết hạn và quét bù bằng **vòng quét định kỳ** | **Outbox trong DB**: service cũ ghi sự kiện trong giao dịch gốc; **worker tiến trình riêng** poll hàng đợi (`skip locked`) và xử lý hết hạn |
| **Reuse** | Toàn bộ repository cũ (`slotRepository`, `appointmentRepository`, `doctorRepository`), `bookAppointment`, `confirmAppointment`, list service, middleware, utils, mẫu giao dịch ADR-004, `api.js`, `ui.js`, `login.js`; **HT-API-02** + `state.users` cho chọn bệnh nhân, `userRepository` | Như A (kể cả HT-API-02) *(sửa ở Human checkpoint)*; `cancelAppointment`, `createSlot` giữ nguyên logic | Như B; cùng `offerService` cho web và worker; `pool.js`, Dockerfile |
| **Extend/New** | Extend: `cancelAppointment`, `createSlot`, `updateSlot` (gọi `vacancyCore`), `findForUpdate`, `migrate`, `seed`, `server.js` (nạp lại hẹn giờ, quét bù). New: `vacancyCore`, `offerService`, `waitlistService`, repository, route, view | Extend: 3 hàm cũ (1 dòng emit; `updateSlot` thêm giao dịch), `server.js` (listener, `setInterval`). New: `events/bus.js` (hoãn + bắt lỗi), `offerService`, `waitlistService`, repository, route, view | Extend: 3 hàm cũ (1 INSERT sự kiện trong tx), `migrate` (bảng sự kiện). New: `vacancyEventRepository`, `worker.js`, service `worker` trong compose, `offerService`, `waitlistService`, repository, route, view; `createSlot`, `updateSlot` thêm giao dịch |
| **Integration Approach** | Gọi trực tiếp, đồng bộ, bên trong service cũ sau `commit`; lỗi tx2 nuốt + log (BR-35) | Phát / nghe sự kiện trong bộ nhớ, không import chéo service; vòng quét làm lưới an toàn | Tích hợp qua dữ liệu (hàng đợi bền); service cũ → repository; worker → service; web không có tác vụ nền |
| **Requirement (US/AC/BR)** | US-01..14, US-17..19; AC-05.x, 06.x, 09.x, 11.x; BR-13..BR-44. Mạnh: test tất định cho AC-05.x, 06.x; BR-41 (đề xuất tức thì). Yếu: BR-41 (độ trễ endpoint cũ), BR-39 (khoảng hở sau commit) | Như A. Mạnh: BR-35, BR-41 (endpoint cũ không chậm), nguyên tắc VI (một chủ sở hữu BR-17..27). Yếu: BR-39 (sự kiện bộ nhớ mất khi crash, cần định nghĩa "chưa xét") | Như A. Mạnh: BR-39, BR-23, BR-40, AC-06.10, BR-41 (endpoint cũ thêm 1 INSERT). Yếu: BR-35 (cần diễn giải), BR-23 / BR-41 phụ thuộc worker sống |
| **Trade-off** | Đơn giản, ít thành phần, test dễ ↔ độ trễ endpoint cũ, xâm lấn service cũ nhiều nhất, vi phạm nguyên tắc III theo nghĩa đen (cần ngoại lệ có ADR) | Service cũ gần như không đổi, endpoint cũ không chậm ↔ phụ thuộc ngầm qua bus, sự kiện không bền, test bất đồng bộ | Bền và đúng phân lớp nhất ↔ thêm tiến trình + bảng, chi phí vận hành, phức tạp so với quy mô demo |
| **Risk/Assumption** | RK-12 (≤ 1 giây ở 500 mục chờ chưa đo, R-15); RK-1 tăng; III: vi phạm, chỉ chọn được nếu ghi ngoại lệ có lý do; quét bù khi `start()` có thể mời lại slot đã thu hồi / không lấp được (Q51); HT-API-02 là endpoint demo, không cần đăng nhập (R-08) | III / ADR-006: **Cần xác nhận** chấp nhận event bus; BR-39 định nghĩa "slot trống chưa xét" **Cần xác nhận**; quét định kỳ có thể mời vào slot vừa thu hồi nếu Q51 chọn `available`; bus phải hoãn + bắt lỗi; chu kỳ quét < 1 phút; OQ-06 nhiều tiến trình chỉ chậm hơn | Worker chết âm thầm (không restart policy, file 07) **Cần xác nhận** giám sát; BR-35 với INSERT trong tx gốc **Cần xác nhận**; thứ tự migrate giữa 2 tiến trình; chu kỳ poll < 1 phút |

Ghi chú: Cả ba đều chịu chung OQ-11 (Q4, Q5, Q13, Q15 Assumed, Q27 Open; tham số hóa bằng biến môi trường), Q51 / OQ-09 (trạng thái slot sau thu hồi, Open), OQ-12 (8 story Must chưa có AC riêng), R-08 (xác thực demo).

---

## 4. Cách mỗi phương án xử lý OQ-05, OQ-13 và các rủi ro chính

### 4.1 OQ-05: Logic chọn ứng viên đặt ở đâu (nguyên tắc III)

| Phương án | Cách xử lý | Đánh giá theo nguyên tắc III / ADR-006 |
|---|---|---|
| A | Module lõi `vacancyCore` trong tầng service, nhận `client`, chỉ gọi repository; được `appointmentService`, `slotService`, `offerService`, `waitlistService` import | Không có vòng phụ thuộc, nhưng `vacancyCore` chứa luật nghiệp vụ và giao dịch nên là service theo định nghĩa của nguyên tắc III: **vi phạm theo nghĩa đen**; chỉ dùng được nếu ghi ngoại lệ có lý do (ADR) *(sửa ở Human checkpoint)* |
| B | Chủ sở hữu duy nhất là `offerService`; service cũ và `waitlistService` chỉ phát sự kiện qua bus | Không vi phạm theo nghĩa đen; phụ thuộc ngầm qua sự kiện, giảm tính dễ đọc mà ADR-006 nhắm tới |
| C | Chủ sở hữu duy nhất là `offerService`; service cũ và `waitlistService` chỉ ghi sự kiện qua repository; worker gọi `offerService` | Tuân thủ rõ ràng: service → repository, entry point (worker) → service, giống vai trò của route |

Phương án đã loại khi khám phá: route gọi hai service liên tiếp (`cancelAppointment` rồi `offerService`). Loại vì trái khuôn mẫu ADR-006 ("route gọi đúng một hàm service") và route phải biết `updateSlot` có "mở lại" hay không, tức chứa `if` nghiệp vụ.

### 4.2 OQ-13: Staff chọn bệnh nhân khi thêm mục chờ (US-01, BR-14)

Ba cách khả dĩ, cả ba **không đổi HT-API-02**, và **đều phải kiểm lại ở `waitlistService`** rằng `patientId` tồn tại và có tài khoản patient (BR-14), không tin dữ liệu từ client (BR-31):

| Cách | Mô tả | Ưu | Hạn chế |
|---|---|---|---|
| (1) Reuse HT-API-02 | Frontend dùng lại `state.users` mà `views/login.js` đã nạp từ `GET /api/demo-users` (không cần gọi thêm), lọc `role = patient`, lấy `patientId`; trường trả về (`id`, `name`, `email`, `role`, `patientId`) đã đủ cho BR-14 | Không thêm API, không thêm repository (ưu tiên 3, 5) | Gắn chức năng nghiệp vụ vào endpoint demo đăng nhập, không cần xác thực (R-08); trả mọi user; khi thay xác thực thật thì chức năng gãy |
| (2) Endpoint staff mới | `GET /api/patients?q=` (staff, `requireRole`), thêm hàm vào `userRepository` hiện có (không cần `patientRepository` mới *(sửa ở Human checkpoint)*), trả `id`, `name`, có tài khoản patient hay không | Đúng vai trò, có phân quyền, tách khỏi cơ chế demo | Thêm 1 public API và 1 repository |
| (3) Nhập mã bệnh nhân | Staff nhập `patientId`; server validate | Không thêm API, không phụ thuộc HT-API-02 | Trải nghiệm kém, dễ nhập sai bệnh nhân |

Phân bổ mặc định *(sửa ở Human checkpoint)*: **cả ba phương án dùng (1)**. Bản trước gán (2) cho B và C; đã bỏ vì không Requirement nào đòi tra cứu phía server, dữ liệu cần đã có sẵn ở frontend, và file 10 ghi xác thực demo không thay trong phạm vi bài tập nên lý do R-08 chưa đủ để thêm public API (ưu tiên 3, 5). (2) giữ làm biến thể độc lập với kiến trúc, nhóm có thể ghép vào bất kỳ phương án nào ở Bước 3 nếu chấp nhận lý do R-08. Dù chọn cách nào, `waitlistService` vẫn kiểm BR-14 ở server. Cần xác nhận: nếu chọn (2), dữ liệu trả về cho staff tối thiểu gồm những trường nào (BR-30 chỉ ràng buộc API bệnh nhân).

### 4.3 Các rủi ro RK chính

| Rủi ro | Option A | Option B | Option C |
|---|---|---|---|
| RK-1 Deadlock do thứ tự khóa | Cao nhất: tx2 chạy trong nhiều request song song. Quy ước thứ tự lịch → slot → đề xuất → mục chờ cho mọi luồng mới | Trung bình: handler bất đồng bộ vẫn chạy song song với request; cùng quy ước | Thấp nhất: worker lấy sự kiện tuần tự (`skip locked`); request web chỉ còn chấp nhận / từ chối / thu hồi / BR-33 cạnh tranh; cùng quy ước |
| RK-2, RK-14 Slot giữ chỗ trùng hình dạng chặn giờ; nút cũ trên UI | Chung: nhãn từ endpoint đề xuất (OQ-02), ẩn nút ở `loadManageSlots`, server vẫn xử lý HT-API-11 theo BR-34 | Như A | Như A |
| RK-3 `updateSlot` không giao dịch | Chung: đưa vào giao dịch khóa dòng (OQ-04) | Như A | Như A |
| RK-4 Seed mở lại slot đang giữ | Chung: sửa upsert, truncate bảng mới (OQ-07) | Như A | Như A; worker không chạy seed |
| RK-5 Hết hạn không dependency, chịu restart và chạy trùng | `setTimeout` từng đề xuất, nạp lại khi `start()`, update có điều kiện | `setInterval` quét, update có điều kiện; độ trễ ≤ chu kỳ | Vòng poll worker, `skip locked` + update có điều kiện; phụ thuộc worker sống |
| RK-6 Múi giờ | Chung: so sánh trong SQL theo `Asia/Ho_Chi_Minh` | Như A | Như A |
| RK-7 Slot dữ liệu sai | Chung: lọc BR-42 trong truy vấn ứng viên | Như A | Như A |
| RK-9 Lỗi 500 lộ SQL (OQ-03) | Endpoint mới tự dịch lỗi DB (ví dụ vi phạm chỉ mục duy nhất → 409 tiếng Việt); bộ xử lý toàn cục giữ nguyên | Như A *(sửa ở Human checkpoint)* | Như A |
| RK-12 Độ trễ endpoint cũ | Có, tỷ lệ số mục chờ phù hợp; cần đo (R-15) | Gần như không | Thêm 1 INSERT |
| RK-13 Frontend không tự làm mới | Chung, độc lập kiến trúc: có thể thêm `setInterval` tải lại đề xuất ở `main.js` (không dependency); R-18 đã chấp nhận kênh trong ứng dụng; có làm hay không **Cần xác nhận** | Như A | Như A; độ trễ poll worker cộng thêm |
| BR-39 Khoảng hở sau commit | Có (giữa tx1 và tx2), bù bằng quét khi `start()`; suy luận "chưa xét" có thể mời lại slot không lấp được / slot đã thu hồi (Q51) *(sửa ở Human checkpoint)* | Có (sự kiện bộ nhớ), bù bằng quét định kỳ; cùng vấn đề suy luận, xảy ra mỗi chu kỳ chứ không chỉ khi khởi động *(sửa ở Human checkpoint)*; định nghĩa "chưa xét" **Cần xác nhận** | Không (sự kiện ghi cùng tx gốc); thu hồi không ghi sự kiện nên không bị mời lại |
| OQ-06 Nhiều tiến trình | An toàn nhờ update có điều kiện + chỉ mục BR-40; hẹn giờ bị nạp trùng nhưng chỉ một bên thắng | An toàn; sự kiện chỉ tới tiến trình phát, còn lại qua quét | An toàn và thiết kế sẵn cho nhiều worker |

Ghi chú RK-9: sửa bộ xử lý lỗi toàn cục cho cả endpoint cũ là câu hỏi riêng cho Bước 3, độc lập với A / B / C.

### 4.4 Tóm tắt ràng buộc nguyên tắc I..VIII

| Nguyên tắc | Option A | Option B | Option C |
|---|---|---|---|
| I Không phá hợp đồng | Giữ; chậm thêm HT-API-10, 11, 16 | Giữ, với điều kiện bus hoãn + bắt lỗi (nếu không, lỗi handler có thể biến thao tác đã commit thành 500) *(sửa ở Human checkpoint)* | Giữ |
| II Không dependency | Giữ | Giữ (`events` có sẵn) | Giữ (thêm tiến trình, không thêm thư viện) |
| III Phân lớp | **Vi phạm theo nghĩa đen** (`vacancyCore` là service dùng chung), cần ngoại lệ có ADR *(sửa ở Human checkpoint)* | Giữ theo nghĩa đen, phụ thuộc ngầm | Giữ |
| IV SQL tham số | Giữ | Giữ | Giữ |
| V Đồng thời an toàn | Giữ | Giữ | Giữ, mạnh nhất (`skip locked`) |
| VI Rule có chủ sở hữu duy nhất | BR-17..27 nằm ở `vacancyCore` nhưng điểm kích hoạt rải ở 3 service | Một chủ sở hữu (`offerService`) | Một chủ sở hữu (`offerService`) |
| VII Tài liệu trước | Không khác biệt | Không khác biệt | Không khác biệt |
| VIII Test từ AC, test đồng thời | Dễ nhất (tất định) | Cần hook `drain()` / `sweep()` | Cần gọi `worker.tick()` |

---

## Human Checkpoint

Người review: agent đóng vai Human (AI), thay cho người làm bài; người làm bài cần xác nhận lại.

Phạm vi rà soát: đối chiếu với `PrioritizedBacklog.md` (13 Must), `BusinessRules.md` (BR-17 đã bỏ "thu hồi" khỏi sự kiện kích hoạt, Q51 Open), `ImpactAnalysis.md`, nguyên tắc I..VIII (file 10) và code thật: `server.js`, `appointmentService.js`, `slotService.js`, `slotRepository.js`, `appointmentRepository.js`, `userRepository.js`, `authService.js`, `migrate.js`, `public/js/views/login.js`, `package.json`, `tests/api.test.js`.

- [x] **Các phương án có thực sự khác nhau về architectural approach không?** Có. Ba phương án khác nhau ở cơ chế phối hợp (gọi trực tiếp đồng bộ trong request / publish-subscribe trong bộ nhớ / hàng đợi bền qua dữ liệu), ở mô hình tiến trình (một tiến trình không nền / một tiến trình có vòng nền / hai tiến trình) và ở độ bền của sự kiện, không chỉ khác implementation detail. B và C cùng đặt chủ sở hữu ở `offerService` nhưng khác bản chất ở độ bền sự kiện và cô lập lỗi. Điểm trừ đã sửa: bản trước dùng hai lựa chọn không thuộc kiến trúc (cách chọn bệnh nhân OQ-13, sửa bộ xử lý lỗi toàn cục OQ-03) như điểm khác biệt giữa các phương án; nay tách ra thành điểm chung / câu hỏi riêng.
- [x] **Mỗi phương án có giải quyết các Requirement quan trọng không?** Có, với điều kiện. Cả 13 Must đều có nơi hiện thực trong cả ba phương án. Đã bổ sung chỗ thiếu: (a) US-04, US-14 hủy mục chờ đang có đề xuất chờ (BR-27 "coi như từ chối" dẫn tới mời kế tiếp theo BR-17) chưa được thiết kế, nhất là ở B và C nơi `waitlistService` không được gọi `offerService` (điểm chung 13); (b) US-09 / BR-33 chưa có chủ sở hữu (điểm chung 4); (c) mapping US-08 thiếu AC-11.6, AC-11.12, US-18 thiếu AC-05.1, AC-06.1, BR-22. Còn rủi ro: BR-27 / BR-17 ở A và B nếu Q51 chọn `available` (quét bù mời lại slot vừa thu hồi), BR-41 (≤ 1 giây ở 500 mục chờ) ở A chưa có cách đo.
- [x] **AI có bỏ sót khả năng Reuse thành phần hiện tại không?** Có bỏ sót, đã sửa. (1) `views/login.js` đã nạp sẵn `state.users = await api("/api/demo-users")` với đủ `role`, `patientId`, nên chọn bệnh nhân không cần API mới; (2) kiểm BR-14 ở server dùng `userRepository` hiện có (bảng `users` có `role`, `patient_id`), không cần `patientRepository`; (3) BR-33 dùng lại `appointmentRepository.findForUpdate`, `updateStatus`, `slotRepository.findForUpdate`, `updateStatus` thay vì gọi `cancelAppointment`. Đã kiểm các khẳng định Reuse khác là đúng: `slotRepository.findForUpdate` hiện chỉ trả `id, status` nên phải Extend để có ngày / giờ cho BR-34; `appointmentSelect` không trả `slots.status`, nên phản hồi HT-API-16 vẫn phản ánh trạng thái lúc hủy xong dù đề xuất được tạo ngay sau (BR-35 giữ được ở cả ba phương án). Chấp nhận đề xuất phải dùng `appointmentRepository.create` trực tiếp, không dùng lại `bookAppointment` vì hàm này đòi slot `available` và trả 409 với slot đang giữ.
- [x] **Có component/service mới nào được tạo ra nhưng chưa thực sự cần thiết không?** Có: endpoint `GET /api/patients` và `patientRepository` mới ở B, C không có Requirement nào đòi và có cách Reuse (ở trên); đã bỏ khỏi mặc định, giữ làm biến thể tùy chọn ở 4.2. Thay đổi không cần thiết: sửa bộ xử lý lỗi toàn cục ở B (BR-41 chỉ ràng buộc endpoint mới) đã bỏ khỏi B. Thành phần mới còn lại có lý do: `vacancyCore` (A), `events/bus.js` (B), bảng `vacancy_events` + `worker.js` (C, lý do BR-39, BR-23); riêng tiến trình worker thứ hai của C có biến thể chạy trong tiến trình web, để Bước 3 cân nhắc.
- [x] **Có phương án nào gây thay đổi quá lớn so với Requirement?** Không phương án nào thêm Requirement hay đổi API cũ, nhưng: C thêm tiến trình vận hành thứ hai và service compose trong khi file 07 ghi compose không có `restart` policy, nặng so với quy mô demo (ADR-006); A sửa sâu nhất vào 3 hàm service cũ (rủi ro 14 test, nguyên tắc I). Bản trước của B đổi nội dung lỗi 500 của 16 endpoint cũ, vượt Requirement và chạm nguyên tắc I; đã sửa.
- [x] **Assumption hoặc Open Question nào có thể làm thay đổi tính khả thi của phương án?** Q51 (trạng thái slot sau thu hồi, Open): nếu chọn `available`, cơ chế "suy ra slot chưa xét" của A (khi khởi động) và B (mỗi chu kỳ) sẽ mời vào slot vừa thu hồi, trái BR-27; vì `slots` không có cột thời điểm thay đổi và `appointments` không có thời điểm hủy, A / B không phân biệt được "hủy mới chưa xét" với "đã thu hồi / không lấp được" nếu không ghi dấu trong giao dịch gốc (tức tiến gần C). Cách định nghĩa "chưa được xét" của BR-39. Nguyên tắc III với A: là vi phạm theo nghĩa đen, khả thi chỉ khi chấp nhận ngoại lệ có ADR. B khả thi chỉ khi bus hoãn và bắt lỗi (`emit` gọi listener đồng bộ; promise bị từ chối không bắt làm Node 20 dừng tiến trình). C phụ thuộc giám sát worker và cách diễn giải BR-35 với INSERT sự kiện trong giao dịch gốc. OQ-06 (nhiều tiến trình), R-15 (cách đo BR-41). Q4, Q5, Q13, Q15 chỉ ảnh hưởng giá trị tham số, không ảnh hưởng tính khả thi.

### Kiểm tra các khẳng định kỹ thuật của tác giả

| Khẳng định | Kết quả kiểm | Căn cứ |
|---|---|---|
| A ở "vùng xám" nguyên tắc III | **Sai, đã sửa**: là vi phạm theo nghĩa đen; `vacancyCore` chứa luật nghiệp vụ và giao dịch nên là service theo định nghĩa của III; "không vòng phụ thuộc" chỉ đáp ứng lý do, không đáp ứng quy tắc | File 10 mục III và đoạn cuối (vi phạm phải giải thích, nêu phương án đơn giản hơn) |
| Event bus trong bộ nhớ mất sự kiện khi khởi động lại | **Đúng**, và còn mất khi handler lỗi. Bổ sung: B mô tả "xử lý sau khi phản hồi đã gửi" là **chưa chính xác**: `EventEmitter.emit` gọi listener đồng bộ; lỗi ném đồng bộ lan vào `cancelAppointment` sau `commit` (trả 500 cho thao tác đã thành công); promise bị từ chối không bắt làm dừng tiến trình | Node.js `events`; `appointmentService.cancelAppointment` emit sau `commit`, trước `findDetailedById` |
| Cần endpoint mới `GET /api/patients` (B, C) | **Không cần**, đã sửa: Reuse `state.users` từ HT-API-02 đã nạp ở `login.js`; kiểm BR-14 bằng `userRepository` | `public/js/views/login.js:69`, `userRepository.listDemoUsers` trả `role`, `patientId` |
| Giữ chỗ bằng `slots.status = booked` không lịch hẹn | **Đúng, khả thi**: CHECK chỉ cho `available`, `booked`; chỉ mục `one_active_appointment_per_slot` chỉ áp lịch `booked` / `confirmed` nên slot giữ không lịch không vi phạm; `bookAppointment` trả 409 đúng BR-22 | `migrate.js` (bảng `slots`, chỉ mục duy nhất), `appointmentService.bookAppointment` |
| C: "thêm 1 INSERT trong giao dịch đã có" cho cả 3 hàm | **Sai một phần, đã sửa**: chỉ `cancelAppointment` có giao dịch; `createSlot` và `updateSlot` đều chạy bằng `query` của pool, không giao dịch | `slotService.createSlot`, `updateSlot`; `slotRepository.createSlot` |
| C: hàng đợi "tuần tự hóa xử lý theo slot" | **Chỉ đúng với một worker**, đã sửa: `skip locked` không tuần tự hóa theo slot khi nhiều worker | Ngữ nghĩa `for update skip locked` |
| A: `setTimeout` từng đề xuất | Khả thi; bổ sung: phải `unref()` để không giữ tiến trình `node --test` sống sau `pool.end()` | `package.json` (`node --test`), `tests/api.test.js` `test.after` |

### Danh sách thay đổi đã thực hiện trong file

1. Đổi tiêu đề "Phạm vi" thành "1. Phạm vi" cho khớp tham chiếu "mục 1, điểm 3".
2. Điểm chung 4: thêm chủ sở hữu BR-33 (`waitlistService`) và repository Reuse, không gọi `cancelAppointment`.
3. Điểm chung 5: cập nhật theo Activity 1 mới (BR-17 bỏ thu hồi; trạng thái slot là Q51 Open thay cho OQ-09 "quyết một phần").
4. Thêm điểm chung 13 (hủy mục chờ có đề xuất chờ và chấp nhận thất bại vì trùng giờ phải kích hoạt mời kế tiếp không vi phạm III) và 14 (chọn bệnh nhân Reuse HT-API-02 qua `state.users`, kiểm BR-14 bằng `userRepository`).
5. Option A: sửa khẳng định "vùng xám" thành vi phạm III theo nghĩa đen cần ADR ngoại lệ; thêm hạn chế quét bù khi `start()` mời lại slot thu hồi / không lấp được (Q51), không có vòng thử lại, `setTimeout` cần `unref()`; bổ sung AC cho US-08, US-18.
6. Option B: sửa mô tả bất đồng bộ (emit đồng bộ, bus phải hoãn + bắt lỗi); bỏ endpoint tra cứu bệnh nhân và `patientRepository`; bỏ mặc định sửa bộ xử lý lỗi toàn cục; thêm rủi ro quét định kỳ mời vào slot vừa thu hồi (Q51).
7. Option C: sửa khẳng định "giao dịch đã có" (`createSlot`, `updateSlot` phải thêm giao dịch); bỏ endpoint tra cứu bệnh nhân; sửa khẳng định tuần tự hóa theo slot.
8. Bảng mục 3, 4.1, 4.2, 4.3, 4.4: đồng bộ theo các sửa trên; sửa mapping "US-01..14, 17..19 (trừ 15, 16)"; 4.2 đổi phân bổ mặc định thành (1) cho cả ba, (2) là biến thể dùng `userRepository`; RK-9 chuyển sửa toàn cục thành câu hỏi riêng.
9. Không chọn phương án cuối cùng, không thêm BR mới; mọi chỗ sửa có ghi "(sửa ở Human checkpoint)".

### Câu hỏi mang sang Bước 3

1. Có chấp nhận ngoại lệ nguyên tắc III cho `vacancyCore` (A) bằng ADR không? Nếu không, A bị loại về mặt ràng buộc.
2. Q51 (Medical Staff): slot sau thu hồi trả `available` hay chặn giờ? Nếu `available`, A và B cần cách nào để quét bù không mời lại slot đã thu hồi / không lấp được, khi không được đổi cấu trúc `slots`, `appointments`? Có chấp nhận ghi dấu lần trống ngay trong giao dịch gốc (khiến A / B tiến gần C) không?
3. Định nghĩa "slot trống chưa được xét" của BR-39 dùng cho quét bù.
4. C: worker là tiến trình riêng hay vòng lặp trong tiến trình web? Cơ chế giám sát tối thiểu khi compose không có `restart` policy? Có chấp nhận INSERT sự kiện trong giao dịch gốc theo BR-35 không?
5. Có sửa bộ xử lý lỗi toàn cục cho cả 16 endpoint cũ (OQ-03, nguyên tắc I) không? Độc lập với A / B / C.
6. Có cần biến thể endpoint tra cứu bệnh nhân (4.2 cách 2) vì R-08 không, hay giữ Reuse HT-API-02?
7. Cách đo BR-41 (≤ 1 giây thêm ở 500 mục chờ, R-15), quan trọng nhất với A.
8. OQ-06: hệ thống có chạy nhiều tiến trình web không (ảnh hưởng hẹn giờ A, bus B, số worker C)?

### Kết luận

**Duyệt có điều kiện.** Ba phương án đủ khác biệt và đủ phủ 13 Must để làm input cho Bước 3 sau các sửa ở trên. Điều kiện: (1) người làm bài xác nhận lại các sửa, đặc biệt đánh giá A vi phạm nguyên tắc III và việc bỏ endpoint tra cứu bệnh nhân khỏi mặc định; (2) Bước 3 phải xử lý câu hỏi 1, 2, 3 trước khi chấm điểm A và B; (3) Q51 được Medical Staff trả lời trước Bước 4 (Component and Responsibility Design).
