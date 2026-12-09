# Specification Package: Waiting List & Dynamic Rescheduling

> **Dự án:** MedBook · **Chức năng:** Dynamic Appointment Rescheduling & Waiting List Management
> **Mã tài liệu:** SPEC-01 · **Trạng thái:** Đã chốt, sẵn sàng bàn giao cho phát triển (Day 3)
> **Tài liệu nguồn:** Requirement Package (`bai-nop/day2/activity1-requirement/`), Architecture Package (`bai-nop/day2/01-impact-analysis.md` đến `05-2-requirement-traceability.md`)

---

Tài liệu này là **đầu vào duy nhất** cho giai đoạn phát triển. Nội dung được tổng hợp và chốt từ Requirement Package và Architecture Package; khi có khác biệt, tài liệu này có hiệu lực cao hơn. Mọi quy tắc ở mục 2 đã đóng băng: thay đổi phải cập nhật tài liệu này trước, sửa code sau.

**Cấu trúc:**

1. Context & Scope
2. Frozen Business Rules
3. User Stories & Acceptance Criteria
4. Data Model
5. API Contract
6. Component → File Mapping & Convention
7. Non-functional Requirements
8. Open Questions
9. Handoff Checklist

Phụ lục A: Acceptance Criteria đầy đủ (38 AC).

---

## 1. Context & Scope

### 1.1 Bài toán

Lịch khám thay đổi thường xuyên vào cao điểm (bệnh nhân hủy, bác sĩ đổi lịch làm việc, bệnh viện điều chỉnh kế hoạch), sinh ra nhiều khung giờ trống trong khi nhiều bệnh nhân vẫn đang chờ khám. MedBook chưa có cơ chế lấp khung giờ trống: nhân viên tự rà danh sách chờ ngoài hệ thống, gọi điện từng người, chờ phản hồi rồi đặt lại lịch. Việc này chậm, dễ sai và làm slot bị bỏ trống.

Chức năng mới đưa danh sách chờ vào MedBook và tự động hóa vòng đời: **slot trống → chọn bệnh nhân phù hợp nhất → gửi đề xuất có hạn phản hồi X phút → bệnh nhân chấp nhận / từ chối / không phản hồi → mời người kế tiếp, hoặc để slot cho đặt lịch thường khi hết ứng viên.**

### 1.2 Mục tiêu nghiệp vụ

| Mục tiêu | Cách chức năng đáp ứng | Chỉ số theo dõi (ngưỡng thử nghiệm) |
|---|---|---|
| BG-1 Tự động xác định bệnh nhân phù hợp | Offer Engine chọn ứng viên theo BR-02, BR-03, BR-10 | Sai sót điều phối = 0 (không slot nào có 2 lịch hoạt động) |
| BG-2 Đề xuất khung giờ khám phù hợp | Đề xuất có bác sĩ, phòng, ngày giờ, hạn phản hồi; bệnh nhân chọn hình thức khám | Tỷ lệ chấp nhận ≥ 40% |
| BG-3 Giảm thời gian điều phối | Không gọi điện; nhân viên chỉ giám sát | Trung vị từ slot trống đến có người nhận ≤ 30 phút; slot phải xử lý tay ≤ 20% |
| BG-4 Tăng tỷ lệ sử dụng lịch khám | Mời tuần tự, chuyển người kế tiếp tự động | Tỷ lệ lấp slot đủ điều kiện ≥ 50% |
| BG-5 Cải thiện trải nghiệm bệnh nhân | Xem và phản hồi đề xuất ngay trong ứng dụng | Trung vị thời gian chờ urgent < high < normal |

Các ngưỡng là mục tiêu thử nghiệm, rà lại sau 4 tuần đo (Q-23, `BusinessProblem.md` mục 6).

### 1.3 Actor

| Actor | Vai trò trong chức năng | Đăng nhập |
|---|---|---|
| Medical Staff (`staff`) | Thêm bệnh nhân vào danh sách chờ, gán mức ưu tiên, theo dõi danh sách chờ và tiến trình đề xuất, nhận thông báo hết ứng viên | Có |
| Patient (`patient`) | Xem, chấp nhận (chọn hình thức khám), từ chối đề xuất của chính mình | Có |
| Doctor | Bị ảnh hưởng gián tiếp; nhân viên báo ngoài hệ thống | Không (BR-E12) |
| Hệ thống (Offer Engine chạy nền) | Xét slot trống, chọn ứng viên, tạo đề xuất, xử lý hết hạn, chuyển người kế tiếp | Không áp dụng |
| Admin | Không có vai trò này (BR-E12, Q-24); tham số cấu hình bằng biến môi trường (mục 2.3) | Không |

### 1.4 Phạm vi

**Trong phạm vi MVP:** 7 User Story Must (US-11, US-09, US-04, US-05, US-06, US-10, US-13), chi tiết ở mục 3.

- Nhân viên thêm bệnh nhân vào danh sách chờ theo chuyên khoa, bác sĩ (tùy chọn) và mức ưu tiên; xem danh sách chờ theo thứ tự ưu tiên.
- Tự động phát hiện slot trống khi hủy lịch hoặc mở lại slot đang chặn; chọn ứng viên; tạo đề xuất; hết hạn và mời người kế tiếp.
- Bệnh nhân xem, chấp nhận, từ chối đề xuất trong ứng dụng.
- Nhân viên theo dõi slot trống, trạng thái đề xuất và thông báo trong ứng dụng.

**Ngoài phạm vi MVP:**

| Nội dung | Lý do | Nguồn |
|---|---|---|
| Đổi lịch hẹn đã có (US-08, US-16) | MVP chỉ lấp slot trống từ danh sách chờ | Q-15, Q-16 |
| Thông báo cho bác sĩ (US-17) | Bác sĩ không đăng nhập; nhân viên báo ngoài hệ thống | Q-18, BR-E04 |
| Màn hình điều chỉnh X (US-18) | Không có vai trò Admin; X là biến môi trường | Q-24 |
| SMS, email, push | Chỉ thông báo trong ứng dụng | Q-17 |
| Story Should, Could (US-01, US-02, US-03, US-07, US-12, US-14, US-15) | Luồng chính chạy được khi thiếu; đã chừa điểm mở rộng (Blueprint mục 6) | `PrioritizedBacklog.md` |
| Sửa các khoảng trống cũ không liên quan (HT-GAP) | Giữ nguyên hành vi 16 endpoint cũ | NT-I |
| Chạy nhiều bản sao ứng dụng | Một tiến trình, một lệnh `docker compose up` | `03-architecture-decision.md` mục 6 |

### 1.5 Đính chính phạm vi so với mô tả trong tài liệu yêu cầu

Tài liệu yêu cầu mô tả một số thành phần mà hệ thống thật không có. Spec này **không** xây các thành phần đó:

| Mô tả trong tài liệu yêu cầu | Thực tế và cách spec xử lý |
|---|---|
| Notification Service / thông báo cho tất cả các bên | **Không có Notification Service.** Không email, SMS, push. Thông báo là dòng trong bảng `notifications`; giao diện hỏi lại 15 giây một lần (BR-20) |
| Chức năng "Đổi lịch" (BR-E05) | **Không có API đổi lịch** (HT-GAP-21). Chấp nhận đề xuất tạo lịch mới, lịch cũ của bệnh nhân giữ nguyên, bệnh nhân tự hủy nếu muốn (BR-19) |
| Vai trò Admin, Doctor đăng nhập | Không có; chỉ `patient` và `staff` (BR-E12) |
| Không đặt hai lịch trùng giờ (BR-E02) | Hệ thống cũ không chặn (HT-GAP-03). Chức năng mới chỉ kiểm trùng giờ trong luồng của mình: lúc chọn ứng viên (BR-17) và lúc chấp nhận (AC-05.8); không sửa luồng đặt lịch cũ |
| "Rescheduling" trong tên chức năng | MVP chỉ làm danh sách chờ (Q-16) |

### 1.6 Kiến trúc đã chốt

Phương án **B: Transactional outbox trong PostgreSQL + Offer Engine chạy nền trong cùng tiến trình Node** (`03-architecture-decision.md`, 79/100 điểm):

- **Outbox bằng bảng `slot_vacancies`:** khi hủy lịch hoặc mở lại slot từ `booked` sang `available`, một dòng "slot trống" được ghi **trong cùng giao dịch** với thao tác gốc. Không có message broker.
- **Offer Engine** (`src/workers/offerEngine.js`) chạy bằng `setInterval` mỗi 10 giây trong tiến trình web: đánh dấu đề xuất quá hạn, xét các vacancy `open`, chọn ứng viên, tạo đề xuất. Chỉ gọi repository.
- **Không giữ slot** khi chờ phản hồi (BR-15): slot vẫn `available`, đặt trực tiếp vẫn được; chấp nhận kiểm lại slot trong giao dịch.
- **Phân lớp** route → service → repository; service không gọi service khác.
- **Thứ tự khóa** cho code mới: `slot_vacancies` → `slot_offers` → `slots` → `appointments` (DC-7).
- **Cờ tắt** `WAITLIST_ENGINE_ENABLED=false` dừng tác vụ nền; đặt, hủy lịch không bị ảnh hưởng.

```mermaid
flowchart LR
  subgraph Web["Tiến trình Node (Express)"]
    R1[Route cũ: hủy lịch, sửa slot] --> S1[appointmentService / slotService]
    R2[Route mới: waitlist.routes] --> S2[waitlistService / offerService]
    ENG[offerEngine mỗi 10 giây]
  end
  S1 -->|cùng giao dịch| V[(slot_vacancies)]
  ENG -->|quét| V
  ENG --> O[(slot_offers)]
  ENG --> N[(notifications)]
  S2 --> O
  S2 --> E[(waitlist_entries)]
  S2 --> DB[(slots, appointments)]
  S2 --> N
```

### 1.7 Lát cắt hiện thực

Chức năng chia thành 10 coding task (`Day03/activity1-development/task-plan.md`). Task được chọn cho Day 3 là **T5** (bệnh nhân chấp nhận đề xuất), kèm T1 (nền dữ liệu) và phần tối thiểu của T7 (API-04) và T9 (nút Nhận) để bệnh nhân dùng được API-05.

| Task | Nội dung | User Story | Endpoint / thành phần | Phụ thuộc |
|---|---|---|---|---|
| T1 | Nền tảng dữ liệu: 4 bảng, chỉ mục DC-1 đến DC-4, DC-10 | US-09, US-05, US-10, US-11 | `migrate.js` | |
| T2 | Ghi slot trống (outbox) khi hủy lịch, mở lại slot | US-09 | HT-API-16, HT-API-11 | T1 |
| T3 | Staff thêm và xem lượt chờ | US-11, US-13 | API-01, API-02 | T1 |
| T4 | Offer Engine: chọn ứng viên, tạo đề xuất, đóng vacancy | US-09, US-10 | `offerEngine.js` | T2, T3 |
| **T5** | **Bệnh nhân chấp nhận đề xuất** | **US-05** | **API-05** | **T1** |
| T6 | Từ chối, hết hạn, chuyển người kế tiếp | US-06, US-10 | API-06, `offerEngine.js` | T4 |
| T7 | Xem đề xuất và thông báo | US-04, US-13 | API-03, API-04, API-07 | T1 |
| T8 | Khởi động engine, cờ tắt | US-10 | `server.js` | T4, T6 |
| T9 | Giao diện bệnh nhân | US-04, US-05, US-06 | `patient.js` | T5, T6, T7 |
| T10 | Giao diện nhân viên | US-11, US-13 | `staff.js` | T3, T7 |

### 1.8 Bối cảnh hệ thống hiện tại

Chức năng được xây thêm vào MedBook đang chạy, không viết lại hệ thống.

| Khía cạnh | Hiện trạng | Ảnh hưởng tới chức năng mới |
|---|---|---|
| Công nghệ | Node.js, Express 4, PostgreSQL 16 qua `pg` (SQL thuần), giao diện HTML / CSS / JavaScript thuần không bước build; chạy bằng `docker compose up` | Dùng lại đúng ngăn xếp này, không thêm thư viện (RB-02) |
| Kiến trúc | Một tiến trình web, phân lớp route → service → repository | Offer Engine chạy trong cùng tiến trình (mục 1.6) |
| Người dùng | Chỉ `patient` và `staff` đăng nhập; bác sĩ là dữ liệu. Xác thực demo bằng header `X-Demo-User-Id`, giả mạo được (HT-GAP-12) | Kiểm chủ sở hữu ở tầng service (BR-E09) |
| Dữ liệu | 6 bảng. Slot chỉ có `available` / `booked`; lịch hẹn `booked` / `confirmed` / `cancelled`; mỗi slot tối đa 1 lịch hoạt động (`one_active_appointment_per_slot`). Bảng `patients` không có dữ liệu y tế | Mức ưu tiên và mọi dữ liệu danh sách chờ nằm ở bảng mới (mục 4) |
| Trạng thái `booked` của slot | Dùng chung cho "có lịch hẹn" và "nhân viên chặn giờ" | Không giữ slot (BR-15) nên không thêm nghĩa mới cho `booked` |
| API | 16 endpoint REST; không có endpoint cho danh sách chờ, đổi lịch hay thông báo | Chỉ thêm endpoint; 16 endpoint cũ giữ hợp đồng (mục 5.4) |
| Thời điểm slot trở nên trống | Bệnh nhân hoặc nhân viên hủy lịch; nhân viên mở lại slot đang chặn | Hai sự kiện kích hoạt (BR-13) |
| Những gì chưa có | Tác vụ nền, hàng đợi, thông báo, nhật ký thao tác, đổi lịch | Tự xây Offer Engine; thông báo chỉ trong ứng dụng |
| Khoảng trống đã biết liên quan | Không chặn trùng giờ (HT-GAP-03); sửa slot kiểm rồi ghi không giao dịch (HT-GAP-10); lỗi 500 lộ thông báo PostgreSQL (HT-GAP-06); seed ghi đè lịch mẫu (HT-GAP-01); máy chủ chạy UTC (HT-GAP-23) | Tự kiểm trùng giờ; đưa sửa slot vào giao dịch (T2); bộ xử lý lỗi riêng; test tránh slot mẫu; so giờ theo `Asia/Ho_Chi_Minh` |
| Kiểm thử | 14 test tích hợp bằng `node:test` trên PostgreSQL thật | 14 test này là bộ hồi quy, phải luôn đạt |
| Cổng PostgreSQL | `docker-compose.yml` ánh xạ ra máy thật | Dùng 15432 vì Windows giữ dải cổng chứa 55432 |

### 1.9 Ràng buộc bắt buộc

Vi phạm một ràng buộc thì phần việc được coi là chưa xong, kể cả khi chạy đúng.

| Mã | Ràng buộc | Nguồn | Cách kiểm chứng |
|---|---|---|---|
| RB-01 | 16 endpoint cũ giữ nguyên request, response và mã lỗi; 14 test cũ luôn đạt | NT-I | Chạy `tests/api.test.js` không sửa |
| RB-02 | Không thêm dependency runtime, chỉ `express` và `pg` | NT-II | `package.json` |
| RB-03 | Phân lớp route → service → repository; route không chứa SQL hay luật nghiệp vụ; service không gọi service khác; Offer Engine chỉ gọi repository | NT-III | Code review |
| RB-04 | SQL thuần, mọi giá trị qua tham số `$1, $2...`; không ORM | NT-IV | Code review |
| RB-05 | Đổi `slots.status` trong giao dịch có khóa dòng; đổi trạng thái đề xuất bằng cập nhật có điều kiện; bất biến sống còn có chỉ mục duy nhất làm lớp chặn cuối | NT-V | Mục 4.3; test đồng thời |
| RB-06 | Không tự đặt quy tắc nghiệp vụ mới; thiếu thông tin thì ghi vào Open Questions | NT-VI | Mục 2, mục 8 |
| RB-07 | Phát hiện tài liệu sai hoặc thiếu thì sửa tài liệu trước, sửa code sau | NT-VII | Lịch sử thay đổi tài liệu |
| RB-08 | Mỗi AC có ít nhất 1 test đặt tên theo mã AC; luồng chạm chỉ mục duy nhất có test đồng thời | NT-VIII | Tên test |
| RB-09 | Không đổi cột, CHECK hay khóa của bảng cũ; chỉ thêm bảng và chỉ mục; migration chạy lại nhiều lần không lỗi | NT-I, NT-V | DDL `create ... if not exists` |
| RB-10 | Không xây Notification Service, API đổi lịch, vai trò Admin | Mục 1.5 | Danh sách endpoint mục 5.2 |
| RB-11 | Một tiến trình; Offer Engine nằm trong tiến trình web, không cron, không hàng đợi ngoài | `03-architecture-decision.md` | `server.js`, `offerEngine.js` |
| RB-12 | Mọi so sánh ngày giờ theo `Asia/Ho_Chi_Minh` | BR-25 | Test slot cách 29 / 31 phút |
| RB-13 | Lỗi của endpoint mới bằng tiếng Việt, không lộ câu SQL, tên bảng, lỗi phân tích JSON hay stack trace | AC-05.10, SR-06 | Test nhánh 400 / 409 / 500 |
| RB-14 | Giữ nguyên cơ chế xác thực demo | HT-GAP-12, SR-04 | Không sửa `demoAuth.js` |
| RB-15 | API cho bệnh nhân không trả mức ưu tiên, thứ hạng, mã lượt chờ | BR-24 | Test kiểm danh sách khóa trả về |

---

## 2. Frozen Business Rules

### 2.1 Quy tắc hiện có phải giữ nguyên

| ID | Quy tắc | Trong hệ thống | Ảnh hưởng tới chức năng mới |
|---|---|---|---|
| BR-E01 | Một lịch khám chỉ thuộc 1 bác sĩ | Có (qua slot) | Đề xuất gắn với slot của 1 bác sĩ |
| BR-E02 | Bệnh nhân không đặt hai lịch trùng giờ | Không (HT-GAP-03) | Chức năng mới tự kiểm trùng giờ (BR-17, AC-05.8) |
| BR-E03 | Một slot tối đa một bệnh nhân | Có | `one_active_appointment_per_slot` là lớp chặn cuối khi chấp nhận |
| BR-E04 | Lịch đã xác nhận phải báo bác sĩ | Không | Ngoài MVP (Q-18) |
| BR-E05 | Nhân viên có thể đổi lịch | Không | Ngoài MVP (Q-16) |
| BR-E06 | Bệnh nhân chỉ có thể hủy lịch | Có | Chấp nhận đề xuất không đụng lịch cũ (BR-19) |
| BR-E07 | Chỉ đặt được slot `available`; slot đã đặt bị từ chối 409 | Có | API-05 kiểm `available` sau khi khóa |
| BR-E08 | Đặt: lịch và slot `booked`; hủy: lịch `cancelled`, slot `available` | Có | Hủy ghi thêm vacancy, hợp đồng không đổi |
| BR-E09 | Bệnh nhân chỉ thao tác dữ liệu của mình; nhân viên hủy lịch bất kỳ | Có | Kiểm chủ sở hữu đề xuất ở service |
| BR-E10 | Chỉ nhân viên xác nhận; `cancelled` là trạng thái cuối | Có | Lịch tạo từ đề xuất là `booked`, xác nhận như lịch thường |
| BR-E11 | Không mở lại slot đang có lịch hoạt động | Có | Giữ nguyên |
| BR-E12 | Chỉ 2 vai trò `patient`, `staff`; bác sĩ không đăng nhập | Có | Không thêm vai trò |

### 2.2 Quy tắc mới (BR-01 đến BR-28)

Mọi quy tắc dưới đây **đã chốt**; AI Developer không được tự thay đổi. Giá trị số đã tham số hóa (mục 2.3) để rà lại mà không sửa code.

| ID | Quy tắc | Cách hiện thực | Lý do | Nguồn |
|---|---|---|---|---|
| BR-01 | Khi một slot trở nên khả dụng, hệ thống tự xác định bệnh nhân phù hợp nhất trong danh sách chờ | Offer Engine xét vacancy `open` cũ nhất bằng `for update skip locked` | Bỏ việc rà soát thủ công | [YC], Q-07 |
| BR-02 | Tiêu chí: mức ưu tiên y tế, thời gian chờ, chuyên khoa / bác sĩ | Bộ lọc và thứ tự trong truy vấn chọn ứng viên | Theo đề bài | [YC], Q-02, Q-04 |
| BR-03 | Thứ tự: mức khẩn cấp trước, rồi thời gian đăng ký | `order by` mức (`urgent`, `high`, `normal`), `created_at`, `id` | Ưu tiên nhu cầu y tế, công bằng theo thời gian | Q-03 |
| BR-04 | Gửi đề xuất; bệnh nhân phản hồi trong X phút | `expires_at = created_at + OFFER_TTL_MINUTES` | Giới hạn thời gian slot đứng chờ | [YC], Q-05 |
| BR-05 | Từ chối hoặc không phản hồi thì chuyển người kế tiếp | Vacancy vẫn `open`, lượt quét kế tiếp xét lại | Không cần nhân viên thao tác | [YC], Q-11, Q-12 |
| BR-06 | Phải xử lý xung đột lịch | Áp BR-E02, BR-E03 trong luồng đề xuất | Tránh hai lịch một slot, trùng giờ | [YC], Q-09, Q-13 |
| BR-07 | Thông báo cho các bên | Bảng `notifications`, hiển thị trong ứng dụng | Theo đề bài, giới hạn bởi BR-20 | [YC], Q-17, Q-18 |
| BR-08 | 3 mức `urgent` > `high` > `normal`, nhân viên gán theo chỉ định chuyên môn | `check (priority in ('urgent','high','normal'))`; API-01 chỉ `staff` | Hệ thống không có dữ liệu y tế để tự xếp | Q-02 |
| BR-09 | Hòa tuyệt đối thì theo id lượt chờ tăng dần | Khóa sắp xếp cuối là `id` | Kết quả luôn xác định | Q-03 |
| BR-10 | Chuyên khoa và bác sĩ đã chọn là điều kiện lọc | `specialization_id` bắt buộc khớp; `doctor_id` null nghĩa là bác sĩ nào cũng được | Đúng nhu cầu khám | Q-04 |
| BR-11 | X = 15 phút, cấu hình được | `OFFER_TTL_MINUTES=15` | Cân bằng tốc độ lấp slot và cơ hội phản hồi | Q-05 |
| BR-12 | X tính từ lúc đề xuất hiển thị trong ứng dụng; chuyển người trễ tối đa 60 giây | Đề xuất "hiển thị" khi commit; chu kỳ quét 10 giây | Bệnh nhân không mất lượt khi chưa thể thấy đề xuất | Q-06 |
| BR-13 | Kích hoạt khi hủy lịch hoặc mở lại slot từ `booked`; slot mới tạo hay vốn trống không kích hoạt | Ghi vacancy trong giao dịch của HT-API-16 và HT-API-11 | Tránh kích hoạt trùng, chỉ xét slot thật sự vừa trống | Q-07 |
| BR-14 | MVP: nhân viên thêm bệnh nhân vào danh sách chờ | API-01 chỉ `staff` | Nhân viên gán được mức ưu tiên ngay lúc thêm | Q-08 |
| BR-15 | Không giữ slot khi chờ phản hồi | Slot vẫn `available`; chấp nhận kiểm lại trong giao dịch | Slot chỉ có 2 trạng thái; giữ slot sẽ lẫn với chặn giờ | Q-09 |
| BR-16 | Từ chối hoặc hết hạn: giữ vị trí chờ, không đề xuất lại đúng slot đó; người vừa hủy slot cũng vậy | Loại theo `slot_offers(vacancy_id, patient_id)` và `slot_vacancies.source_appointment_id` | Tránh mời lặp một người cho một slot | Q-11, Q-12 |
| BR-17 | Ứng viên trùng giờ bị bỏ qua, kiểm lại khi chấp nhận | Trùng giờ = cùng ngày, `[start, end)` giao nhau, lịch `booked` / `confirmed` | Thực thi BR-E02 trong luồng mới | Q-13 |
| BR-18 | Mỗi bệnh nhân tối đa một đề xuất còn hiệu lực; slot trống trước xử lý trước | Chỉ mục duy nhất DC-2; quét vacancy theo `created_at` | Công bằng, không ai giữ nhiều slot | Q-14 |
| BR-19 | Chấp nhận đề xuất không tự hủy lịch cũ | API-05 không ghi lịch cũ | Không có đổi lịch (BR-E06) | Q-15, Q-16 |
| BR-20 | Thông báo trong ứng dụng cho bệnh nhân và nhân viên; bác sĩ do nhân viên báo | Giao diện hỏi lại 15 giây một lần, đếm ngược 1 giây | Không có Notification Service | Q-17, Q-18 |
| BR-21 | Không đề xuất khi còn dưới 30 phút tới giờ khám | `OFFER_MIN_LEAD_MINUTES=30`; vacancy đóng `too_late` | Bệnh nhân phải kịp đến | Q-19 |
| BR-22 | Hết ứng viên: slot giữ `available`, báo nhân viên | Vacancy `exhausted`, thông báo staff | Slot vẫn dùng được qua đặt lịch thường | Q-20 |
| BR-23 | Không duyệt trước; nhân viên dừng bằng chặn giờ; slot bị sửa giờ thì đề xuất không chấp nhận được | Đề xuất chụp `slot_date`, `slot_start`, `slot_end`; API-05 so với slot hiện tại | Bệnh nhân không nhận giờ khác giờ đã thấy | Q-21 |
| BR-24 | Chỉ nhân viên thấy mức ưu tiên; lưu vết người gán và thời điểm phản hồi | API cho bệnh nhân chọn cột tường minh; `created_by`, `responded_at` | Mức ưu tiên là dữ liệu sức khỏe | Q-22 |
| BR-25 | Múi giờ chuẩn `Asia/Ho_Chi_Minh` | `APP_TIMEZONE`; so giờ trong SQL (DC-8) | Máy chủ chạy UTC, giờ slot là giờ Việt Nam | Q-25 |
| BR-26 | Lượt chờ bắt buộc có bệnh nhân, chuyên khoa, mức ưu tiên; thiếu thì bị bỏ qua | Cột `not null`; API-01 trả 400 khi thiếu | Không xét ứng viên thiếu dữ liệu | Q-26 |
| BR-27 | Bệnh nhân chọn hình thức khám khi chấp nhận, mặc định trực tiếp | `type`: thiếu trường thì `in_person`; giá trị khác `in_person` / `online` trả 400 | Không đổi âm thầm như HT-GAP-09 | Q-27 |
| BR-28 | Lượt chờ kết thúc khi chấp nhận thành công | `waiting` → `fulfilled`, đúng 1 dòng, cùng bệnh nhân; không đổi được thì rollback | Không mời tiếp người đã có lịch | Q-28 |

### 2.3 Tham số cấu hình

| Biến môi trường | Mặc định | Ràng buộc | Quy tắc |
|---|---|---|---|
| `OFFER_TTL_MINUTES` | 15 | Số nguyên > 0; phải nhỏ hơn `OFFER_MIN_LEAD_MINUTES` | BR-11 |
| `OFFER_MIN_LEAD_MINUTES` | 30 | Số nguyên > 0 | BR-21 |
| `ENGINE_INTERVAL_SECONDS` | 10 | 1 đến 59 (để chuyển người ≤ 60 giây) | BR-12, C-2 |
| `APP_TIMEZONE` | `Asia/Ho_Chi_Minh` | Tên múi giờ IANA | BR-25 |
| `WAITLIST_ENGINE_ENABLED` | `true` | `true` / `false`; tắt khi chạy test, test gọi một lượt quét trực tiếp | `03-architecture-decision.md` mục 6 |
| `DATABASE_URL` | `postgres://medbook:medbook@localhost:15432/medbook` | Chuỗi kết nối | Cổng 15432 (mục 1.8) |

---

## 3. User Stories & Acceptance Criteria

### 3.1 Danh sách User Story

| ID | Actor | User Story (rút gọn) | MoSCoW | Acceptance Criteria | Task |
|---|---|---|---|---|---|
| US-11 | Staff | Thêm bệnh nhân vào danh sách chờ kèm nhu cầu khám và mức ưu tiên | Must | Chưa viết (OQ-05) | T3 |
| US-09 | Staff | Bệnh nhân phù hợp nhất được tự xác định và nhận đề xuất khi có slot trống | Must | AC-09.1 đến AC-09.13 | T2, T4 |
| US-04 | Patient | Nhận đề xuất kèm bác sĩ, thời gian khám, hạn phản hồi | Must | AC-04.1 đến AC-04.4 | T7, T9 |
| US-05 | Patient | Chấp nhận đề xuất trong thời hạn để có lịch khám | Must | AC-05.1 đến AC-05.11 | T5 |
| US-06 | Patient | Từ chối đề xuất để slot được chuyển sớm | Must | Dùng AC-10.1, AC-10.10 | T6 |
| US-10 | Staff | Slot tự chuyển cho người kế tiếp khi từ chối hoặc không phản hồi | Must | AC-10.1 đến AC-10.10 | T4, T6, T8 |
| US-13 | Staff | Theo dõi danh sách chờ và tiến trình đề xuất | Must | Chưa viết (OQ-05) | T3, T7, T10 |
| US-01, US-03, US-07, US-12, US-14 | Patient / Staff | Tự đăng ký, rời danh sách, báo hết hiệu lực, sửa mức ưu tiên, báo hết ứng viên | Should | Ngoài MVP | |
| US-02, US-15 | Patient / Staff | Xem trạng thái lượt chờ, xem kết quả lấp slot | Could | Ngoài MVP | |
| US-08, US-16, US-17, US-18 | Patient / Staff / Doctor / Admin | Đổi sang slot sớm hơn, nhân viên đổi lịch, báo bác sĩ, chỉnh X | Won't | Ngoài phiên bản này | |

### 3.2 Độ phủ tình huống

| User Story | Happy | Alternative | Exception | Decline | Timeout | Slot không còn | Dữ liệu sai | Conflict | Tổng |
|---|---|---|---|---|---|---|---|---|---|
| US-09 | 1 | 4 | 3 | 1 | 1 | 1 | 1 | 1 | 13 |
| US-05 | 1 | 2 | 2 | 1 | 1 | 1 | 1 | 2 | 11 |
| US-10 | 1 | 1 | 4 | 0 | 1 | 1 | 1 | 1 | 10 |
| US-04 | 1 | 1 | 2 | 0 | 0 | 0 | 0 | 0 | 4 |
| **Tổng** | **4** | **8** | **11** | **2** | **3** | **3** | **3** | **4** | **38** |

### 3.3 Luồng chính dạng Given / When / Then

```gherkin
Feature: Tự động lấp slot trống từ danh sách chờ

  Background:
    Given slot S của bác sĩ A (Tim mạch) còn ít nhất 30 phút tới giờ khám (giờ Việt Nam)
    And P1 có lượt chờ Tim mạch trạng thái "waiting", mức "urgent"
    And P1 không có lịch trùng giờ S và không có đề xuất "pending" nào khác

  Scenario: Happy Path, slot trống được lấp (AC-09.1, AC-05.1)
    When lịch hẹn của S bị hủy
    Then trong vòng 10 giây có đúng 1 đề xuất "pending" cho P1, hạn phản hồi 15 phút
    And S vẫn "available" (không giữ slot)
    When P1 chấp nhận đề xuất và chọn hình thức "online"
    Then có đúng 1 lịch hẹn "booked" của P1 ở S với hình thức online
    And đề xuất "accepted", lượt chờ "fulfilled", vacancy "filled", nhân viên có 1 thông báo

  Scenario: Decline, người kế tiếp được mời (AC-10.1)
    Given P1 có đề xuất "pending" cho S và P2 là ứng viên kế tiếp
    When P1 từ chối
    Then đề xuất của P1 "declined"; P2 nhận đề xuất mới với thời hạn 15 phút đầy đủ
    And P1 không bao giờ được đề xuất lại S

  Scenario: Timeout, bệnh nhân không phản hồi (AC-10.2, AC-05.6)
    Given P1 có đề xuất "pending" cho S
    When đã quá 15 phút mà P1 không phản hồi
    Then chậm nhất 60 giây sau hạn, đề xuất "expired" và P2 nhận đề xuất
    And nếu P1 bấm Nhận sau hạn thì nhận 409 "Đề xuất đã hết hạn"

  Scenario: Exception, không còn ứng viên (AC-09.5, AC-10.4)
    Given không có lượt chờ nào phù hợp với S
    When S trở nên khả dụng
    Then không tạo đề xuất; S giữ "available" và đặt trực tiếp được
    And vacancy đóng "exhausted", nhân viên có thông báo

  Scenario: Conflict, hai yêu cầu giành S (AC-05.9)
    Given P1 có đề xuất "pending" cho S
    When P1 gửi chấp nhận hai lần gần như cùng lúc
    Then đúng 1 yêu cầu trả 201 và tạo đúng 1 lịch hẹn
    And yêu cầu còn lại nhận 409, không có lỗi 500

  Scenario: Riêng tư, bệnh nhân không thấy mức ưu tiên (AC-04.2)
    Given lượt chờ của P1 có mức "urgent"
    When P1 xem đề xuất của mình
    Then phản hồi không có mức ưu tiên, thứ hạng, mã lượt chờ
```

Toàn bộ 38 AC ở Phụ lục A.

---

## 4. Data Model

### 4.1 Tổng quan

Thêm 4 bảng, không thêm cột hay đổi CHECK của 6 bảng cũ. Thêm 1 chỉ mục hiệu năng trên bảng cũ (`appointments(patient_id)`).

```mermaid
erDiagram
  patients ||--o{ waitlist_entries : "có"
  specializations ||--o{ waitlist_entries : "thuộc"
  doctors |o--o{ waitlist_entries : "chỉ định"
  users |o--o{ waitlist_entries : "tạo bởi"
  slots ||--o{ slot_vacancies : "lần trống"
  appointments |o--o{ slot_vacancies : "lịch nguồn"
  slot_vacancies ||--o{ slot_offers : "lượt mời"
  waitlist_entries ||--o{ slot_offers : "nhận"
  appointments |o--o| slot_offers : "tạo ra"
  slot_offers |o--o{ notifications : "về"
  patients |o--o{ notifications : "người nhận"
```

| Bảng | Mục đích | Quy tắc |
|---|---|---|
| `waitlist_entries` (ENT-01) | Lượt chờ của bệnh nhân | BR-08, BR-10, BR-14, BR-24, BR-26, BR-28, C-1 |
| `slot_vacancies` (ENT-02) | Lần trống: outbox và kết quả từng lần | BR-01, BR-13, BR-16, BR-21, BR-22 |
| `slot_offers` (ENT-03) | Đề xuất: thuộc 1 vacancy và 1 lượt chờ, có ảnh chụp giờ slot | BR-04, BR-11, BR-12, BR-16, BR-18, BR-23, BR-24 |
| `notifications` (ENT-04) | Thông báo trong ứng dụng cho bệnh nhân hoặc vai trò staff | BR-07, BR-20, BR-22, C-3 |

### 4.2 DDL (PostgreSQL 16, nối vào cuối `src/db/migrate.js`)

```sql
create table if not exists waitlist_entries (
  id serial primary key,
  patient_id integer not null references patients(id),
  specialization_id integer not null references specializations(id),
  doctor_id integer references doctors(id),
  priority varchar(10) not null check (priority in ('urgent', 'high', 'normal')),
  status varchar(20) not null default 'waiting' check (status in ('waiting', 'fulfilled', 'removed')),
  created_by integer references users(id),
  created_at timestamptz not null default now()
);

create table if not exists slot_vacancies (
  id serial primary key,
  slot_id integer not null references slots(id),
  reason varchar(20) not null check (reason in ('cancelled', 'reopened')),
  source_appointment_id integer references appointments(id),
  status varchar(20) not null default 'open'
    check (status in ('open', 'filled', 'exhausted', 'too_late', 'slot_taken')),
  created_at timestamptz not null default now(),
  closed_at timestamptz
);

create table if not exists slot_offers (
  id serial primary key,
  vacancy_id integer not null references slot_vacancies(id),
  slot_id integer not null references slots(id),
  waitlist_entry_id integer not null references waitlist_entries(id),
  patient_id integer not null references patients(id),
  status varchar(20) not null default 'pending'
    check (status in ('pending', 'accepted', 'declined', 'expired', 'invalidated')),
  slot_date date not null,
  slot_start time not null,
  slot_end time not null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  responded_at timestamptz,
  appointment_id integer references appointments(id)
);

create table if not exists notifications (
  id serial primary key,
  recipient_patient_id integer references patients(id),
  recipient_role varchar(20) check (recipient_role in ('staff')),
  kind varchar(40) not null,
  offer_id integer references slot_offers(id),
  vacancy_id integer references slot_vacancies(id),
  message text not null,
  created_at timestamptz not null default now(),
  check ((recipient_patient_id is null) <> (recipient_role is null))
);

-- DB tạo trước khi có cột slot_end vẫn nâng cấp được
alter table slot_offers add column if not exists slot_end time;

-- DC-1, DC-2
create unique index if not exists one_pending_offer_per_slot
  on slot_offers(slot_id) where status = 'pending';
create unique index if not exists one_pending_offer_per_patient
  on slot_offers(patient_id) where status = 'pending';
-- DC-3
create unique index if not exists one_open_vacancy_per_slot
  on slot_vacancies(slot_id) where status = 'open';
-- DC-4 (C-1)
create unique index if not exists one_waiting_entry_per_patient_specialization
  on waitlist_entries(patient_id, specialization_id) where status = 'waiting';
-- DC-10
create index if not exists waitlist_entries_status_specialization
  on waitlist_entries(status, specialization_id);
create index if not exists slot_offers_vacancy_patient on slot_offers(vacancy_id, patient_id);
create index if not exists appointments_patient on appointments(patient_id);
```

**Quyết định mô hình dữ liệu:**
- Mức ưu tiên lưu dạng chữ (`urgent`, `high`, `normal`) cho dễ đọc khi giám sát; thứ tự sắp xếp viết tường minh trong SQL.
- Đề xuất chụp ngày, giờ bắt đầu, giờ kết thúc của slot lúc tạo, để phát hiện slot bị sửa giờ (BR-23).
- Thông báo có đúng một loại người nhận: một bệnh nhân hoặc vai trò `staff` (CHECK cuối bảng).
- Không xóa dữ liệu lượt chờ, vacancy, đề xuất: trạng thái cuối được giữ để đo Success Criteria.

### 4.3 Ràng buộc toàn vẹn và đồng thời

| Mã | Bất biến / cơ chế | Lớp chặn ở CSDL hoặc code | Rule / AC |
|---|---|---|---|
| DC-1 | Mỗi slot tối đa 1 đề xuất `pending` | `one_pending_offer_per_slot` | AC-09.7 |
| DC-2 | Mỗi bệnh nhân tối đa 1 đề xuất `pending` | `one_pending_offer_per_patient` | BR-18, AC-09.12 |
| DC-3 | Mỗi slot tối đa 1 vacancy `open`; ghi outbox `on conflict do nothing` | `one_open_vacancy_per_slot` | BR-13 |
| DC-4 | Mỗi bệnh nhân 1 lượt `waiting` mỗi chuyên khoa | `one_waiting_entry_per_patient_specialization` | C-1 |
| DC-5 | Một slot một lịch hoạt động (đã có) | `one_active_appointment_per_slot` | BR-E03 |
| DC-6 | Đổi trạng thái đề xuất không đọc rồi ghi | `update ... where id = $1 and status = 'pending' returning ...` hoặc khóa dòng trước | AC-10.7 |
| DC-7 | Thứ tự khóa cho code mới | `slot_vacancies` → `slot_offers` → `slots` → `appointments` | D-1 |
| DC-8 | So giờ khám theo một múi giờ | `(date + start_time) at time zone 'Asia/Ho_Chi_Minh'` so với `now()` | BR-21, BR-25 |
| DC-9 | Hết hạn idempotent | Câu lệnh hết hạn chỉ đổi dòng còn `pending` | AC-10.8 |
| DC-10 | Chỉ mục phục vụ chọn ứng viên | 3 chỉ mục thường ở mục 4.2 | HT-GAP-15 |

### 4.4 Trạng thái

| Đối tượng | Giá trị (cột) | Nhãn hiển thị |
|---|---|---|
| Đề xuất `slot_offers.status` | `pending`, `accepted`, `declined`, `expired`, `invalidated` | Đang chờ phản hồi, Đã nhận, Đã từ chối, Đã hết hạn, Không còn hiệu lực |
| Lượt chờ `waitlist_entries.status` | `waiting`, `fulfilled`, `removed` | Đang chờ, Đã có lịch, Đã rời danh sách |
| Vacancy `slot_vacancies.status` | `open`, `filled`, `exhausted`, `too_late`, `slot_taken` | Đang xét, Đã lấp, Hết ứng viên, Sát giờ, Slot đã có người / bị chặn |
| Lý do vacancy `reason` | `cancelled`, `reopened` | Hủy lịch, Mở lại slot |
| Slot | `available`, `booked` (không thêm trạng thái mới) | Như hiện tại |

```mermaid
stateDiagram-v2
  [*] --> pending: Offer Engine tạo đề xuất (EVT-02)
  pending --> accepted: API-05 chấp nhận hợp lệ
  pending --> declined: API-06 từ chối
  pending --> expired: quá expires_at (lượt quét hoặc lúc bấm Nhận)
  pending --> invalidated: slot bị đặt, chặn hoặc sửa giờ
  accepted --> [*]
  declined --> [*]: mời người kế tiếp
  expired --> [*]: mời người kế tiếp
  invalidated --> [*]: đóng vacancy slot_taken
```

| Entity | Từ → Đến | Ai gây ra | Điều kiện |
|---|---|---|---|
| `slot_vacancies` | (mới) → `open` | Hủy lịch, mở lại slot | Slot `booked` → `available` |
| `slot_vacancies` | `open` → `filled` | API-05 | Chấp nhận thành công |
| `slot_vacancies` | `open` → `exhausted` / `too_late` / `slot_taken` | Offer Engine | Hết ứng viên / dưới 30 phút / slot không còn trống |
| `waitlist_entries` | `waiting` → `fulfilled` | API-05 | Chấp nhận thành công (BR-28) |
| `waitlist_entries` | `waiting` → `removed` | Chừa cho US-03 | |

### 4.5 Seed

`seed.js` không seed 4 bảng mới và không đổi (tránh lặp HT-GAP-01). Test của chức năng mới tạo dữ liệu riêng và không dùng slot mẫu 1 đến 12 (SR-11). Dữ liệu demo tạo bằng lệnh `npm run demo:offer -- [patientId] [minutes]`: tạo slot 3 ngày sau không giao giờ với slot của bác sĩ và lịch của bệnh nhân, một lượt chờ, một vacancy và một đề xuất `pending`.

---

## 5. API Contract

### 5.1 Quy ước chung

| Nội dung | Giá trị |
|---|---|
| Base path | `/api` |
| Xác thực | Header `X-Demo-User-Id: <users.id>`. Thiếu: `401 { "error": "Thiếu tài khoản demo" }` |
| Phân quyền | Sai vai trò: `403 { "error": "Không đủ quyền" }` |
| Định dạng | Request JSON; thành công `{ "data": ... }`; lỗi `{ "error": "<thông báo tiếng Việt>" }` |
| Ngày, giờ | Ngày `YYYY-MM-DD`, giờ `HH:MI` (giờ Việt Nam, BR-25); mốc thời gian (`expiresAt`, `createdAt`...) là ISO 8601 UTC |
| Lỗi chung của endpoint mới | Body không phải JSON: `400 "Dữ liệu gửi lên không hợp lệ"`; vi phạm chỉ mục duy nhất chưa bắt riêng: `409 "Khung giờ không còn trống"`; lỗi khác: `500 "Lỗi hệ thống, vui lòng thử lại"`. Không trả chi tiết SQL |
| Thứ tự kiểm lỗi | Body → xác thực → vai trò → định dạng mã (400) → tồn tại (404) → chủ sở hữu (403) → dữ liệu đầu vào (400) → trạng thái trong giao dịch (409) |

### 5.2 Danh mục endpoint mới

| Mã | Method, path | Role | Request | Response thành công | Mã lỗi | US / BR |
|---|---|---|---|---|---|---|
| API-01 | `POST /api/waitlist` | staff | `{ patientId, specializationId, doctorId?, priority }` | `201 { data: entry }` | 400 "Thiếu thông tin bắt buộc", "Mức ưu tiên không hợp lệ", "Bác sĩ không thuộc chuyên khoa đã chọn"; 404 "Không tìm thấy bệnh nhân", "Không tìm thấy chuyên khoa", "Không tìm thấy bác sĩ"; 409 "Bệnh nhân đã có lượt chờ cho chuyên khoa này" | US-11; BR-08, BR-14, BR-26, C-1 |
| API-02 | `GET /api/waitlist?specializationId=&status=` | staff | | `200 { data: [entry] }` theo thứ tự BR-03, kèm mức ưu tiên | 400 "Trạng thái không hợp lệ" | US-13; BR-03, BR-24 |
| API-03 | `GET /api/offers?date=` | staff | `date` là ngày slot | `200 { data: [vacancy kèm danh sách đề xuất] }` | 400 "Ngày không hợp lệ" | US-13; BR-22, BR-24 |
| API-04 | `GET /api/my-offers` | patient | | `200 { data: [offer] }`, tối đa 20, đề xuất còn hiệu lực đứng đầu rồi mới nhất trước. Trường: `id`, `status`, `doctorName`, `specialization`, `room`, `date`, `startTime`, `endTime`, `expiresAt`, `createdAt`, `respondedAt`, `appointmentId`. Đề xuất `pending` đã quá hạn trả `expired` (không ghi DB) | 403 "Không đủ quyền" (staff gọi) | US-04; BR-20, BR-24, BR-E09 |
| API-05 | `POST /api/offers/:id/accept` | patient | `{ type? }` (`in_person` / `online`; thiếu trường thì `in_person`) | `201 { data: appointment }`, cùng dạng phần tử của `GET /api/my-appointments` | Xem bảng 5.3 | US-05; BR-15, BR-17, BR-19, BR-23, BR-27, BR-28 |
| API-06 | `POST /api/offers/:id/decline` | patient | `{}` | `200 { data: offer }` (`declined`) | 400 "Mã đề xuất không hợp lệ"; 404 "Không tìm thấy đề xuất"; 403 "Không đủ quyền"; 409 "Đề xuất đã hết hạn", "Đề xuất không còn hiệu lực" | US-06; BR-05, BR-16 |
| API-07 | `GET /api/notifications` | patient, staff | | `200 { data: [notification] }` của chính bệnh nhân, hoặc của vai trò staff; mới nhất trước | | US-04, US-13; BR-20, BR-24, C-3 |

Câu thông báo của API-01, 02, 03, 06, 07 theo văn phong hệ thống; được chỉnh câu chữ khi làm task nhưng giữ mã HTTP và điều kiện.

### 5.3 Mã lỗi của API-05 theo thứ tự kiểm

| # | HTTP | `error` | Khi nào | AC |
|---:|---|---|---|---|
| 1 | 400 | Dữ liệu gửi lên không hợp lệ | Body không phải JSON | AC-05.10 |
| 2 | 401 | Thiếu tài khoản demo / Tài khoản demo không hợp lệ / Không tìm thấy tài khoản demo | Middleware sẵn có | |
| 3 | 403 | Không đủ quyền | Không phải `patient` | AC-05.4 |
| 4 | 400 | Mã đề xuất không hợp lệ | `id` không phải số nguyên dương 1 đến 2147483647 | AC-05.10 |
| 5 | 404 | Không tìm thấy đề xuất | Không tồn tại | AC-05.10 |
| 6 | 403 | Không đủ quyền | Đề xuất của bệnh nhân khác (kiểm trước giao dịch: chủ sở hữu không đổi) | AC-05.4 |
| 7 | 400 | Hình thức khám không hợp lệ | `type` có mặt nhưng khác `in_person` / `online` (kể cả `null`, `""`) | AC-05.10, BR-27 |
| 8 | 409 | Đề xuất đã hết hạn | Trạng thái `expired`; hoặc còn `pending` nhưng `expires_at <= now()` (đổi luôn thành `expired`) | AC-05.6 |
| 9 | 409 | Đề xuất không còn hiệu lực | `accepted`, `declined`, `invalidated` | AC-05.5, AC-05.9 |
| 10 | 409 | Khung giờ không còn trống | Slot không `available`, hoặc vi phạm chỉ mục duy nhất | AC-05.7, AC-05.9 |
| 11 | 409 | Khung giờ đã thay đổi | Ngày, giờ bắt đầu hoặc giờ kết thúc khác ảnh chụp | AC-05.11 |
| 12 | 409 | Bạn đã có lịch trùng giờ | Có lịch `booked` / `confirmed` cùng ngày, khoảng giờ giao nhau | AC-05.8 |
| 13 | 409 | Đề xuất không còn hiệu lực | Lượt chờ không còn `waiting` hoặc không thuộc bệnh nhân này; rollback | BR-28 |
| 14 | 500 | Lỗi hệ thống, vui lòng thử lại | Lỗi ngoài dự kiến; chi tiết chỉ ghi log | AC-05.10 |

**Hiệu ứng khi thành công** (một giao dịch, khóa theo DC-7): slot `booked`; tạo lịch `booked` đúng `type`; đề xuất `accepted` (ghi `responded_at`, `appointment_id`); lượt chờ `fulfilled`; vacancy `filled` (ghi `closed_at`); 1 thông báo staff loại `offer_accepted`, không chứa mức ưu tiên. Lịch được đọc lại trong giao dịch trước `commit`.

### 5.4 Ví dụ payload

Dữ liệu chỉ mang tính minh họa.

```http
GET /api/my-offers
X-Demo-User-Id: 1
```

```json
{ "data": [ {
  "id": 1, "status": "pending",
  "doctorName": "BS. Phạm Mạnh Hùng", "specialization": "Tim mạch", "room": "A-201",
  "date": "2099-05-10", "startTime": "09:00", "endTime": "09:30",
  "expiresAt": "<thời điểm tạo + 15 phút>", "createdAt": "<thời điểm tạo>",
  "respondedAt": null, "appointmentId": null } ] }
```

```http
POST /api/offers/1/accept
X-Demo-User-Id: 1
Content-Type: application/json

{ "type": "online" }
```

```json
{ "data": {
  "id": 3, "patientId": 1, "patientName": "Nguyễn Minh An", "patientPhone": "0901 000 001",
  "slotId": 13, "status": "booked", "type": "online", "createdAt": "<thời điểm tạo lịch>",
  "doctorId": 1, "doctorName": "BS. Phạm Mạnh Hùng", "specialization": "Tim mạch", "room": "A-201",
  "date": "2099-05-10", "startTime": "09:00", "endTime": "09:30" } }
```

```text
POST /api/offers/1/accept (lần hai)          → 409 {"error":"Đề xuất không còn hiệu lực"}
POST /api/offers/1/accept (bệnh nhân khác)   → 403 {"error":"Không đủ quyền"}
POST /api/offers/1/accept (body "{not json") → 400 {"error":"Dữ liệu gửi lên không hợp lệ"}
GET  /api/my-offers (staff)                  → 403 {"error":"Không đủ quyền"}
```

```http
POST /api/waitlist
X-Demo-User-Id: 2
Content-Type: application/json

{ "patientId": 1, "specializationId": 1, "doctorId": null, "priority": "urgent" }
```

```json
{ "data": { "id": 5, "patientId": 1, "specializationId": 1, "doctorId": null,
  "priority": "urgent", "status": "waiting", "createdAt": "<thời điểm tạo>" } }
```

### 5.5 Endpoint cũ: hợp đồng giữ nguyên, hành vi nội bộ bổ sung

| Endpoint | Request / response / mã lỗi | Hành vi bổ sung |
|---|---|---|
| HT-API-16 `POST /api/appointments/:id/cancel` | Không đổi | Ghi vacancy `cancelled` (kèm `source_appointment_id`) trong cùng giao dịch hủy, `on conflict do nothing`; chọn ứng viên chạy sau, ngoài giao dịch này (AC-09.11) |
| HT-API-11 `PUT /api/slots/:id` | Không đổi (thứ tự lỗi giữ nguyên) | Kiểm tra và ghi đưa vào một giao dịch có khóa dòng (HT-GAP-10); khi `booked` → `available` ghi vacancy `reopened` |
| HT-API-12 `POST /api/appointments` | Không đổi | Slot có đề xuất `pending` vẫn `available` nên đặt trực tiếp được (BR-15); đề xuất đó sẽ `invalidated` ở lượt quét kế tiếp |
| HT-API-06 đến HT-API-09 | Không đổi | Slot có đề xuất `pending` vẫn hiện là trống |
| Mọi endpoint cũ | Không đổi | Bộ xử lý lỗi mới chỉ gắn cho `/api/offers`, `/api/my-offers`, `/api/waitlist`, `/api/notifications` |

### 5.6 Tác vụ nền Offer Engine

Mỗi lượt (mặc định 10 giây), mỗi bước bọc `try / catch`, ghi log và không dừng vòng lặp (SR-07):

| Bước | Việc làm | Kết quả |
|---|---|---|
| 1 | Đề xuất `pending` có `expires_at <= now()` → `expired` bằng câu lệnh có điều kiện (DC-9); ghi thông báo bệnh nhân | EVT-05 |
| 2 | Lấy vacancy `open` cũ nhất bằng `for update skip locked`; mỗi vacancy một giao dịch | |
| 3 | Khóa slot. Slot không còn `available` → đề xuất `pending` của vacancy (nếu có) `invalidated` + thông báo; vacancy `slot_taken` | EVT-06, EVT-07 |
| 4 | Còn dưới `OFFER_MIN_LEAD_MINUTES` tới giờ khám (DC-8) → vacancy `too_late` | EVT-07 |
| 5 | Vacancy đã có đề xuất `pending` → bỏ qua lượt này | |
| 6 | Chọn ứng viên: lượt `waiting`, đúng chuyên khoa, đúng bác sĩ nếu có; loại người đang có đề xuất `pending`, người đã có đề xuất cho vacancy này, người vừa hủy slot (`source_appointment_id`), người trùng giờ; sắp theo BR-03, BR-09 | |
| 7 | Không còn ứng viên → vacancy `exhausted` + thông báo staff. Có ứng viên → tạo đề xuất (chụp ngày giờ slot, `expires_at = now() + X`) + thông báo bệnh nhân | EVT-07 / EVT-02 |

Khi tiến trình khởi động lại, lượt quét đầu tiên xử lý bù đề xuất quá hạn (AC-10.8). `server.js` xuất hàm chạy một lượt để test gọi trực tiếp, không chờ đồng hồ.

---

## 6. Component → File Mapping & Convention

### 6.1 Ánh xạ thành phần

| Thành phần | File | Loại | Trách nhiệm | Task |
|---|---|---|---|---|
| CMP-01 Migration | `src/db/migrate.js` | Sửa | Nối DDL mục 4.2, idempotent | T1 |
| CMP-02 Repository lượt chờ | `src/repositories/waitlistRepository.js` | Mới | Thêm, liệt kê theo BR-03, kết thúc lượt chờ (`markFulfilled`) | T3, T5 |
| CMP-03 Repository đề xuất | `src/repositories/offerRepository.js` | Mới | Đọc, khóa, đổi trạng thái có điều kiện, hết hạn hàng loạt, liệt kê cho bệnh nhân | T4, T5, T6, T7 |
| CMP-04 Repository vacancy | `src/repositories/vacancyRepository.js` | Mới | Ghi outbox, lấy vacancy `open` bằng `skip locked`, khóa, đóng | T2, T4, T5 |
| CMP-05 Repository thông báo | `src/repositories/notificationRepository.js` | Mới | Ghi, liệt kê theo người nhận | T5, T7 |
| CMP-06 Service danh sách chờ | `src/services/waitlistService.js` | Mới | API-01, API-02, API-03 | T3, T7 |
| CMP-07 Service đề xuất | `src/services/offerService.js` | Mới | API-04, API-05, API-06, API-07 | T5, T6, T7 |
| CMP-08 Offer Engine | `src/workers/offerEngine.js` | Mới | Mục 5.6; chỉ gọi repository | T4, T6 |
| CMP-09 Route | `src/routes/waitlist.routes.js` | Mới | API-01 đến API-07, `demoAuth`, `requireRole`, không ghép `...req.body` | T3, T5, T6, T7 |
| CMP-10 Hủy lịch | `src/services/appointmentService.js` | Sửa | `cancelAppointment` ghi vacancy trước `commit` | T2 |
| CMP-11 Sửa slot | `src/services/slotService.js` | Sửa | `updateSlot` vào giao dịch có khóa dòng; ghi vacancy khi `booked` → `available` | T2 |
| CMP-12 Khởi động | `server.js` | Sửa | Gắn router và CMP-16 trước handler 404 `/api`; khởi động CMP-08 nếu cờ bật | T5, T8 |
| CMP-13 Giao diện bệnh nhân | `public/index.html`, `js/views/patient.js`, `js/main.js`, `js/ui.js`, `js/state.js`, `styles.css` | Sửa | Khu "Đề xuất cho tôi" ở đầu trang: đếm ngược, chọn hình thức khám, Nhận / Từ chối, khóa nút khi đang gửi, hỏi lại 15 giây | T9 |
| CMP-14 Giao diện nhân viên | `public/js/views/staff.js`, `index.html` | Sửa | Form thêm lượt chờ, bảng danh sách chờ, tiến trình đề xuất, thông báo | T10 |
| CMP-15 Test tích hợp | `tests/waitlist.test.js` | Mới | Test đặt tên theo mã AC, test đồng thời | Mọi task |
| CMP-16 Xử lý lỗi | `src/middleware/featureErrorHandler.js` | Mới | Lỗi nghiệp vụ trả đúng thông báo; body hỏng 400; 23505 → 409; còn lại 500 tiếng Việt | T5 |
| CMP-17 Test đơn vị | `tests/waitlist.unit.test.js` | Mới | Mock repository và kết nối: thứ tự kiểm, commit, rollback, release | T5 |
| CMP-18 Dữ liệu demo | `scripts/demo-offer.js`, script `demo:offer` | Mới | Tạo đề xuất demo khi chưa có Offer Engine | T5 |
| Repository cũ | `appointmentRepository.js`, `slotRepository.js` | Sửa (chỉ thêm) | `hasOverlappingActive`; `findDetailedById(id, client?)`; `findForUpdate` trả thêm ngày giờ | T5 |
| Lỗi dùng chung | `src/errors.js` | Sửa | `httpError` gắn cờ `isAppError` (không dùng `expose` vì body-parser cũng đặt) | T5 |
| Cấu hình | `src/db/pool.js`, `docker-compose.yml`, `package.json` | Sửa | Cổng 15432; script `test` chạy tuần tự, `test:coverage`, `demo:offer`; không thêm dependency | T5 |
| Tài liệu | `README.md`, `MEDBOOK.md`, `doc/data-model.md`, `doc/backend-flows.md` | Sửa | Bảng mới, luồng mới, cách chạy demo | Mọi task |

**Không sửa (cố ý):** `src/middleware/demoAuth.js`, `requireRole.js`, `src/services/authService.js`, `src/repositories/doctorRepository.js`, `userRepository.js`, `src/routes/auth.routes.js`, `doctors.routes.js`, `appointments.routes.js`, `src/utils/validate.js`, `src/db/seed.js`, `tests/api.test.js`, `public/js/api.js`, `public/js/views/login.js`, `Dockerfile`.

### 6.2 Quy ước lập trình

| Nội dung | Quy ước |
|---|---|
| Phân lớp | Route chỉ đọc request, gọi service, trả `{ data }`; service chứa quy tắc và giao dịch; repository chỉ chạy SQL. Service không gọi service khác |
| Truy cập dữ liệu | SQL thuần qua `pg`, luôn tham số hóa; chọn cột tường minh, đổi tên sang camelCase ngay trong SQL |
| Giao dịch | `client = await pool.getClient()`, `begin` / `commit`, `rollback` trong `catch`, `release` trong `finally` (mẫu `bookAppointment`, ADR-004); repository nhận `client` khi chạy trong giao dịch |
| Đồng thời | Khóa `select ... for update` theo DC-7; Offer Engine dùng `skip locked`; đổi trạng thái có điều kiện `where status = 'pending'` |
| Lỗi | `httpError(status, message)` tiếng Việt cho lỗi dự kiến; lỗi khác để CMP-16 xử lý |
| Đầu vào | Kiểm định dạng trước khi chạm SQL; không ghép `...req.body` |
| Thời gian | So giờ theo `Asia/Ho_Chi_Minh` trong SQL; mốc thời gian `timestamptz` |
| Đặt tên | File `camelCase.js`; bảng, cột `snake_case`; JSON `camelCase`; trạng thái lưu tiếng Anh, nhãn hiển thị tiếng Việt |
| Truy vết | Chú thích mã BR / AC / DC ở chỗ hiện thực quy tắc |
| Kiểm thử | `node:test`, chạy tuần tự trên PostgreSQL thật; mỗi test tự tạo dữ liệu, không dùng slot mẫu 1 đến 12; 14 test cũ phải đạt |
| Phong cách | CommonJS, dấu chấm phẩy, ESLint `eslint:recommended` không lỗi |

---

## 7. Non-functional Requirements

| ID | Nhóm | Yêu cầu | Ngưỡng | Cơ chế | Cách kiểm | Nguồn |
|---|---|---|---|---|---|---|
| NFR-01 | Độ trễ | Slot trống được xử lý (tạo đề xuất hoặc đóng vacancy) | ≤ 1 chu kỳ quét, mặc định 10 giây; tối đa 60 giây | CMP-08 chạy mỗi `ENGINE_INTERVAL_SECONDS` | Test gọi một lượt quét và kiểm kết quả (T4) | C-2, BR-12 |
| NFR-02 | Độ trễ | Chuyển người kế tiếp sau khi hết hạn hoặc từ chối | ≤ 60 giây | Như NFR-01 | Test hết hạn rồi chạy một lượt quét (T6) | BR-12 |
| NFR-03 | Thời hạn | Thời hạn phản hồi X | 15 phút, cấu hình `OFFER_TTL_MINUTES`; hết hạn được chặn ở thời điểm chấp nhận, không đợi lượt quét | API-05 kiểm `expires_at` sau khi khóa | AC-05.6 (test tích hợp và unit) | BR-11, SR-03 |
| NFR-04 | Đồng thời | Một slot có tối đa một lịch hoạt động; bên thua nhận 409 tiếng Việt, không 500 | 0 slot có hai lịch hoạt động | DC-1, DC-5, DC-6, DC-7 | AC-05.9: hai yêu cầu song song, đúng một 201 | BR-E03, SR-01 |
| NFR-05 | Đồng thời | Không deadlock giữa luồng mới và luồng cũ | Thứ tự khóa cố định | DC-7 `slot_vacancies` → `slot_offers` → `slots` → `appointments` | Rà code; test đồng thời | D-1, SR-10 |
| NFR-06 | Nhất quán | Chấp nhận đề xuất là nguyên tử | Lỗi ở bất kỳ bước nào thì không bảng nào đổi | Một giao dịch, rollback khi lỗi, luôn trả kết nối | Unit test rollback, release | NT-V |
| NFR-07 | Bảo mật | Bệnh nhân chỉ thao tác, chỉ xem đề xuất của mình | 403 khi sai chủ, sai vai trò | Kiểm chủ sở hữu ở service; `requireRole` | AC-04.3, AC-05.4 | BR-E09, SR-04 |
| NFR-08 | Riêng tư | Không lộ mức ưu tiên, thứ hạng cho bệnh nhân | 0 trường nhạy cảm trong API-04, API-05, thông báo bệnh nhân | Chọn cột tường minh trong repository | AC-04.2 kiểm danh sách khóa trả về | BR-24, SR-05 |
| NFR-09 | Xử lý lỗi | Không lộ chi tiết kỹ thuật | 100% lỗi của API mới là thông báo tiếng Việt; không có câu SQL, tên bảng, lỗi phân tích JSON | Kiểm đầu vào trước SQL; CMP-16 | AC-05.10; test body hỏng; unit test lỗi DB | HT-GAP-06, SR-06 |
| NFR-10 | Tương thích | Không phá hệ thống cũ | 16 endpoint, 14 test cũ giữ nguyên; không thêm dependency ngoài `express`, `pg` | Chỉ thêm endpoint, bảng, chỉ mục; migrate idempotent | Bộ test cũ chạy lại; so `package.json` | NT-I, NT-II |
| NFR-11 | Thời gian | Mọi phép so giờ khám theo một múi giờ | `Asia/Ho_Chi_Minh` | DC-8; giao diện hiển thị theo giờ Việt Nam | AC-09.9, slot cách 29 và 31 phút (test của T4) | BR-25, SR-12 |
| NFR-12 | Khả dụng | Khởi động lại không mất trạng thái, xử lý bù đề xuất quá hạn | Lượt quét đầu sau khởi động | Trạng thái chỉ nằm trong DB; DC-9 | AC-10.8 (test của T8) | SR-08 |
| NFR-13 | Vận hành | Tắt nhanh tính năng mà không ảnh hưởng đặt, hủy lịch | Một biến môi trường | `WAITLIST_ENGINE_ENABLED=false` | Chạy ứng dụng với cờ tắt, test cũ vẫn qua (T8) | `03-architecture-decision.md` mục 6 |
| NFR-14 | Trải nghiệm | Bệnh nhân thấy đề xuất mới mà không tải lại trang | Hỏi lại 15 giây một lần; đếm ngược mỗi giây | CMP-13 | Kiểm thủ công trên giao diện | BR-20, SR-02 |
| NFR-15 | Quy mô | Tải thấp, một bệnh viện, một tiến trình | Không đặt chỉ tiêu tải; truy vấn chọn ứng viên có chỉ mục | DC-10 | Rà kế hoạch truy vấn khi có số liệu | R-15, `03-architecture-decision.md` mục 1 |

Độ sẵn sàng (uptime) chưa có chỉ tiêu: case study không cho số liệu, và tiến trình chưa có chính sách tự khởi động lại (OQ-01).

---

## 8. Open Questions

Các vấn đề dưới đây **cố ý nằm ngoài phạm vi implement** của MVP. AI Developer hiện thực đúng theo cột "Giá trị dùng trong MVP" và không tự thay đổi. Không câu nào chặn phát triển.

| ID | Câu hỏi | Giá trị dùng trong MVP | Người quyết định | Tác động nếu thay đổi | Thời hạn |
|---|---|---|---|---|---|
| OQ-01 | Chỉ tiêu độ sẵn sàng; có thêm `restart: unless-stopped` cho container không (SR-08) | Chưa có; khởi động lại thì lượt quét đầu xử lý bù | IT vận hành | Một dòng trong `docker-compose.yml` | T8 |
| OQ-02 | Có sửa seed ghi đè lịch mẫu khi khởi động lại không (SR-11, HT-GAP-01) | Không sửa; test và demo tránh slot mẫu | IT | Sửa `seed.js` thành upsert không ghi đè | Việc riêng ngoài tính năng |
| OQ-03 | Có luật nâng mức ưu tiên theo thời gian chờ không (SR-13) | Không; đo thời gian chờ theo mức | Lãnh đạo chuyên môn | Business Rule mới, sửa truy vấn chọn ứng viên | Sau 4 tuần đo |
| OQ-04 | Có kênh SMS / email cho mức `urgent` không (SR-02, Q-17) | Chỉ trong ứng dụng | Business Owner | Thêm Notification Service, dependency mới | Sau 4 tuần đo |
| OQ-05 | AC riêng cho US-06, US-11, US-13 | Chưa có; test của T3, T6, T10 dựa trên Blueprint và AC-10.1, AC-10.10 | Nhóm phát triển, Medical Staff | Thêm test theo AC mới | Trước khi làm T3, T6, T10 |
| OQ-06 | Giá trị X, ngưỡng sát giờ, kênh thông báo có phù hợp thực tế không (Q-05, Q-17, Q-19) | X = 15 phút, sát giờ 30 phút, trong ứng dụng | Medical Staff, Patient | Đổi biến môi trường | Sau 4 tuần đo |
| OQ-07 | Mức ưu tiên và quyền xem có đạt yêu cầu chuyên môn, pháp chế không (Q-02, Q-22) | 3 mức, chỉ staff thấy, lưu người tạo | Chuyên môn y tế, pháp chế | Đổi CHECK, thêm bảng lưu vết (US-12) | Trước khi dùng dữ liệu thật |
| OQ-08 | Khi bệnh nhân bấm Nhận một đề xuất đã quá hạn, có ghi thông báo "hết hạn" không | Không; bệnh nhân đã nhận 409 ngay. Thông báo EVT-05 do lượt quét ghi | Nhóm phát triển | Thêm 1 dòng thông báo trong `acceptOffer` | T6 |

---

## 9. Handoff Checklist

| # | Tiêu chí | Trạng thái | Bằng chứng |
|---|---|---|---|
| 1 | Phạm vi trong / ngoài rõ ràng, có đính chính so với tài liệu yêu cầu | ☑ Đạt | Mục 1.4, 1.5, 1.8 |
| 2 | Business Rules đã đóng băng, mỗi quy tắc có mã, cách hiện thực, lý do và nguồn quyết định | ☑ Đạt | Mục 2 (12 BR-E, 28 BR) |
| 3 | Story Must có AC dạng Given / When / Then | ☑ Đạt một phần | Mục 3.1, Phụ lục A (4 story, 38 AC); US-06, US-11, US-13 ghi ở OQ-05 |
| 4 | AC phủ Happy Path, Alternative, Exception, Decline, Timeout, Slot không còn, Dữ liệu sai, Conflict cho luồng chính | ☑ Đạt | Mục 3.2, 3.3 |
| 5 | Data Model có DDL chạy được, ràng buộc toàn vẹn và trạng thái | ☑ Đạt | Mục 4.2, 4.3, 4.4 |
| 6 | API Contract có method, path, role, request, response, mã lỗi và ví dụ payload | ☑ Đạt | Mục 5.2, 5.3, 5.4 |
| 7 | Hành vi của endpoint cũ được mô tả, hợp đồng giữ nguyên | ☑ Đạt | Mục 5.5 |
| 8 | Mỗi thành phần ánh xạ tới file cụ thể; có danh sách file không sửa | ☑ Đạt | Mục 6.1 |
| 9 | Quy ước lập trình và ràng buộc kỹ thuật được nêu rõ | ☑ Đạt | Mục 1.9, 6.2 |
| 10 | NFR có ngưỡng đo được và cách kiểm chứng | ☑ Đạt | Mục 7 (NFR-01 đến NFR-15) |
| 11 | Open Questions nằm ngoài phạm vi implement, có người quyết định và giá trị dùng trong MVP | ☑ Đạt | Mục 8 |
| 12 | Truy vết hai chiều Business Rule ↔ User Story ↔ AC ↔ API ↔ file | ☑ Đạt | Cột truy vết ở mục 2.2, 3.1, 5.2, 6.1; ma trận cuối Phụ lục A |

**Kết luận:** Specification Package đủ điều kiện bàn giao cho giai đoạn phát triển. Task hiện thực đầu tiên: T5, kèm T1 (mục 1.7).

---

## Phụ lục A: Acceptance Criteria đầy đủ

Ký hiệu: S là slot đang xét; P1, P2, P3 là bệnh nhân trong danh sách chờ theo thứ tự BR-03; X là thời hạn phản hồi, 15 phút (Q-05). "Đề xuất còn hiệu lực": đã gửi, chưa được chấp nhận hay từ chối, chưa quá X. Cột cuối ghi quyết định (Q) mà AC dựa vào; "Không cần" nghĩa là chỉ dựa trên quy tắc có sẵn.

### User Story ID: US-09

"Là nhân viên, tôi muốn bệnh nhân phù hợp nhất được tự động xác định và nhận đề xuất khi có khung giờ trống, để không phải rà soát và so sánh thủ công."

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

### User Story ID: US-05

"Là bệnh nhân, tôi muốn chấp nhận đề xuất trong thời hạn, để có lịch khám ở khung giờ đó."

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

### User Story ID: US-04

"Là bệnh nhân, tôi muốn nhận được đề xuất khung giờ kèm bác sĩ, thời gian khám và hạn phản hồi, để kịp quyết định."

Bổ sung khi hiện thực T5: API-05 chỉ dùng được khi bệnh nhân thấy được đề xuất, nên làm kèm API-04 và khu "Đề xuất cho tôi" (phần tối thiểu của T7, T9). AC bám Blueprint API-04, CMP-13 và các quy tắc đã chốt, không thêm quy tắc mới.

| AC ID | Loại tình huống | Given | When | Then | Business Rule | Quyết định áp dụng |
| --- | --- | --- | --- | --- | --- | --- |
| AC-04.1 | Happy Path | P1 có đề xuất còn hiệu lực cho S | P1 mở ứng dụng | Đề xuất hiện ở đầu trang của P1, không phải tìm trong menu; có bác sĩ, chuyên khoa, phòng, ngày và giờ khám, hạn phản hồi theo giờ Việt Nam kèm thời gian còn lại, lựa chọn hình thức khám (mặc định trực tiếp) và nút Nhận. Giao diện tự hỏi lại định kỳ nên đề xuất mới hiện ra mà không phải tải lại trang | BR-04, BR-20, BR-25, BR-27 | Q-05, Q-17, Q-27 |
| AC-04.2 | Exception (dữ liệu nhạy cảm) | Như AC-04.1, lượt chờ của P1 có mức ưu tiên `urgent` | P1 xem đề xuất của mình | Không thấy mức ưu tiên, thứ hạng, mã lượt chờ hay bất kỳ thông tin nào của bệnh nhân khác | BR-24 | Q-22 |
| AC-04.3 | Exception (quyền) | Đề xuất còn hiệu lực thuộc P1; P2 không có đề xuất | P2 xem đề xuất của mình; nhân viên gọi chức năng xem đề xuất của bệnh nhân | P2 thấy danh sách rỗng, không thấy đề xuất của P1; nhân viên bị từ chối vì không đủ quyền | BR-E09, BR-E12 | Không cần |
| AC-04.4 | Alternative (không có, hoặc đã đóng) | (a) P1 không có đề xuất nào; (b) đề xuất của P1 đã quá X nhưng lượt quét chưa chạy; (c) P1 vừa chấp nhận đề xuất | P1 xem đề xuất của mình | (a) Báo "Chưa có đề xuất nào cho bạn". (b) Đề xuất hiện là "đã hết hạn", không còn nút Nhận. (c) Đề xuất hiện là "đã nhận" và cho biết lịch đã có trong "Lịch của tôi" | BR-04, BR-28 | Q-05, Q-28 |

### User Story ID: US-10

"Là nhân viên, tôi muốn khung giờ tự chuyển cho bệnh nhân kế tiếp khi người trước từ chối hoặc không phản hồi, để không phải gọi lần lượt từng người."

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

### Ma trận truy vết User Story → Acceptance Criteria

| User Story | AC chính | AC liên quan ở story khác | Tổng AC chính |
|---|---|---|---|
| US-09 | AC-09.1 đến AC-09.13 | AC-10.3, AC-10.6 | 13 |
| US-05 | AC-05.1 đến AC-05.11 | AC-04.4, AC-10.7 | 11 |
| US-10 | AC-10.1 đến AC-10.10 | AC-09.6, AC-09.7, AC-05.6 | 10 |
| US-04 | AC-04.1 đến AC-04.4 | AC-05.1 | 4 |
| US-06 | Dùng AC-10.1, AC-10.10 | AC-05.5, AC-09.6 | 0 |
| US-11, US-13 | Chưa có (OQ-05) | AC-09.10 | 0 |

**Tổng:** 4 User Story có AC riêng, 38 Acceptance Criteria.
