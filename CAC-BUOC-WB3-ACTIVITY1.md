# Các bước WB-3 Activity 1: AI-Assisted Development

Tài liệu này đối chiếu từng bước của WB-3 Activity 1 với slide Session 3 (slide 5 đến 10, 12, 13, 14). Mỗi bước ghi rõ:
- **Input:** từng mục slide liệt kê gồm những gì trong bài, nằm ở file nào, mục nào.
- **Ở giữa:** từng việc slide giao cho AI và cho Human, trong bài đã làm cụ thể gì, kết quả ghi ở đâu.
- **Output:** từng mục slide liệt kê gồm những gì, nằm ở file nào, mục nào.

Đường dẫn tính từ thư mục chứa file này. Coding task đã chọn: **T5 "Bệnh nhân chấp nhận đề xuất"** (US-05, API-05), kèm T1 (nền dữ liệu) và phần tối thiểu của T7 (API-04), T9 (nút Nhận).

Thư mục mã nguồn:

```
WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev
```

Trong gói có hai bản `Day03` giống hệt nhau (`WB3_Activity1_DevelopmentPackage/Day03/` và `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/Day03/`). Tài liệu này ghi bản trong mã nguồn.

---

## Tổng quan

```mermaid
flowchart LR
  IN[Input từ Day 2<br/>Specification Package<br/>+ mã nguồn hiện có] --> B0[Bước 0<br/>Plan & Task<br/>Decomposition]
  B0 --> B1[Bước 1<br/>Build Context]
  B1 --> B2[Bước 2<br/>Implement]
  B2 --> B3[Bước 3<br/>Unit Test]
  B3 --> B4[Bước 4<br/>Code Review]
  B4 --> B5[Bước 5<br/>Quality Gate]
  B5 --> OUT[Development Package<br/>Ready for QA]
```

| WB-3 | Slide | Tên bước | Output chính |
|---|---|---|---|
| Bước 0 | Slide 6 "Lập kế hoạch" | Plan & Task Decomposition | `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/Day03/activity1-development/task-plan.md`, `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/Day03/activity1-development/tasks.md` |
| Bước 1 | Slide 5 "Hiểu ngữ cảnh" | Build Context | `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/Day03/activity1-development/development-context.md` |
| Bước 2 | Slide 7 "Sinh mã nguồn" | Implement | Source code, `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/Day03/activity1-development/coding-log.md` |
| Bước 3 | Slide 8 "Kiểm thử đơn vị" | Test | Test code, `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/Day03/activity1-development/unit-test-report.md` |
| Bước 4 | Slide 9 "Review Code" | AI-Assisted Code Review | `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/Day03/activity1-development/review-report.md` |
| Bước 5 | Slide 10 "Development Quality Gate" | Quality Gate | `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/Day03/activity1-development/development-handoff.md`, `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/Day03/activity1-development/api-specification.md` |

Slide 13 đặt Review trước Test; slide 12 và WB-3 đặt Test trước Review. Bài làm theo WB-3.

Ở Bước 0, slide 6 ghi input là "Development Context". Trong WB-3, Bước 0 làm trước Bước 1, nên input thực tế là Specification Package và mã nguồn hiện có (bảng ở Bước 0 ghi rõ).

---

## Input từ Day 2 (dùng chung cho mọi bước)

Slide 5 gọi input này là **AI-Ready Specification Package**, gồm 7 mục. WB-3 yêu cầu đặt nó vào repo tại `doc/specs/waitlist-feature.md`. Bảng dưới ghi từng mục gồm những gì, nằm ở mục nào của spec, và lấy từ tài liệu WB-2 nào.

| # | Mục trên slide | Gồm những gì (trong bài) | Mục trong `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/doc/specs/waitlist-feature.md` | Tài liệu WB-2 gốc |
|---|---|---|---|---|
| 1 | Yêu cầu nghiệp vụ | Bài toán; 5 mục tiêu BG-1 đến BG-5 và chỉ số; 5 actor; phạm vi trong / ngoài MVP; 18 User Story kèm MoSCoW (7 Must: US-11, US-09, US-04, US-05, US-06, US-10, US-13) | Mục 1.1, 1.2, 1.3, 1.4, 3.1 | `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/bai-nop/day2/activity1-requirement/BusinessProblem.md`; `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/bai-nop/day2/activity1-requirement/UserStories.md`; `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/bai-nop/day2/activity1-requirement/PrioritizedBacklog.md` |
| 2 | Thiết kế kiến trúc | Phương án B (outbox trong PostgreSQL + Offer Engine chạy nền 10 giây); sơ đồ thành phần; 4 bảng mới và DDL; 18 thành phần CMP-01 đến CMP-18 ánh xạ sang file; thứ tự khóa DC-7 | Mục 1.6, 4, 6.1 | `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/bai-nop/day2/03-architecture-decision.md` mục 6; `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/bai-nop/day2/04-architecture-blueprint.md` mục 0 đến 3 |
| 3 | Business Rules | 12 quy tắc hiện có BR-E01 đến BR-E12; 28 quy tắc mới BR-01 đến BR-28, mỗi quy tắc có cách hiện thực, lý do, nguồn quyết định Q-xx; 6 tham số cấu hình | Mục 2.1, 2.2, 2.3 | `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/bai-nop/day2/activity1-requirement/BusinessRules.md`; `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/bai-nop/day2/activity1-requirement/RequirementClarificationLog.md` (28 câu Q-01 đến Q-28) |
| 4 | Tiêu chí chấp nhận | 38 AC dạng Given / When / Then: AC-09.1 đến 09.13, AC-05.1 đến 05.11, AC-04.1 đến 04.4, AC-10.1 đến 10.10; bảng độ phủ 8 loại tình huống; luồng Gherkin | Mục 3.2, 3.3, Phụ lục A | `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/bai-nop/day2/activity1-requirement/AcceptanceCriteria.md` |
| 5 | Ràng buộc & hạn chế | 15 ràng buộc RB-01 đến RB-15 (8 nguyên tắc NT-I đến NT-VIII, C-1 đến C-3) kèm cách kiểm chứng; đính chính so với code thật (không Notification Service, không API đổi lịch, không Admin); hiện trạng hệ thống và khoảng trống HT-GAP; 8 Open Questions | Mục 1.5, 1.8, 1.9, 8 | `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/bai-nop/day2/01-impact-analysis.md` (D-1 đến D-8); `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/context/boi-canh-chung/10-nguyen-tac-va-rang-buoc.md`; `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/context/boi-canh-chung/08-khoang-trong.md` |
| 6 | API Contract | Quy ước chung; 7 endpoint mới API-01 đến API-07 (method, path, role, request, response, mã lỗi); 14 mã lỗi của API-05 theo thứ tự kiểm; ví dụ payload; hành vi của endpoint cũ; các bước của Offer Engine | Mục 5.1 đến 5.6 | `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/bai-nop/day2/04-architecture-blueprint.md` mục 4 (API và Event Catalogue) |
| 7 | Thuộc tính chất lượng | 15 NFR (NFR-01 đến NFR-15): độ trễ, đồng thời, nhất quán, bảo mật, riêng tư, xử lý lỗi, tương thích, múi giờ, khả dụng, vận hành, trải nghiệm, quy mô; 16 rủi ro SR-01 đến SR-16 | Mục 7 | `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/bai-nop/day2/04-architecture-blueprint.md` mục 7; `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/bai-nop/day2/05-1-security-reliability-review.md` |

Slide 12 ghi thêm input **mã nguồn hiện có, Data Model & APIs** (trạng thái trước khi làm task):

| Mục | Gồm những gì | File |
|---|---|---|
| Existing Source Code & Modules | Route, service, repository, middleware của 16 endpoint cũ; mẫu giao dịch khóa dòng `bookAppointment` | `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/src/` (đặc biệt `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/src/services/appointmentService.js`, `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/src/repositories/slotRepository.js`, `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/src/repositories/appointmentRepository.js`) |
| Test hiện có | 14 test hồi quy | `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/tests/api.test.js` |
| Data Model | 6 bảng cũ, chỉ mục `one_active_appointment_per_slot` | `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/doc/data-model.md` mục 1 đến 9; `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/context/boi-canh-chung/04-du-lieu.md` |
| APIs hiện có | 16 endpoint HT-API-01 đến HT-API-16 | `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/context/boi-canh-chung/05-api.md`; `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/doc/backend-flows.md` mục 1 đến 7 |
| Kiến trúc và quyết định cũ | ADR-001 đến ADR-007 (ví dụ ADR-004 giao dịch khóa dòng, ADR-005 migration) | `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/doc/adr/` |

---

## Bước 0: Plan & Task Decomposition (slide 6)

**Mục tiêu:** phân rã chức năng thành các coding task làm độc lập được và chọn một phạm vi vừa thời lượng (35 phút).

### Input

| Mục trên slide | Gồm những gì (trong bài) | File, mục |
|---|---|---|
| Yêu cầu chức năng | 7 story Must và AC của chúng | `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/doc/specs/waitlist-feature.md` mục 3.1, Phụ lục A |
| Kiến trúc hệ thống | Phương án B; 15 thành phần CMP-01 đến CMP-15 của Blueprint | `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/bai-nop/day2/04-architecture-blueprint.md` mục 1 |
| Mã nguồn hiện có | Route, service, repository cũ | `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/src/` |
| API hiện có | 16 endpoint cũ | `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/context/boi-canh-chung/05-api.md` |
| Mô hình dữ liệu | 6 bảng cũ, 4 bảng mới ENT-01 đến ENT-04 | `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/bai-nop/day2/04-architecture-blueprint.md` mục 3.1 |
| Business Rules | BR-E01 đến E12, BR-01 đến BR-28 | `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/doc/specs/waitlist-feature.md` mục 2 |
| Ràng buộc & giới hạn | NT-I đến NT-VIII, thời lượng workshop | `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/doc/specs/waitlist-feature.md` mục 1.9 |

### Ở giữa: AI làm gì

| Việc trên slide ("AI Planning Engine") | Trong bài AI đã làm | Kết quả ở |
|---|---|---|
| Phân tích tác động | Đối chiếu từng CMP với phần code bị chạm | `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/Day03/activity1-development/task-plan.md` mục 1, cột "Thành phần bị ảnh hưởng" |
| Xác định module ảnh hưởng | Gắn mỗi task với CMP cụ thể (route, service, repository, UI) | `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/Day03/activity1-development/task-plan.md` mục 1 |
| Xác định thay đổi API | API-01 đến API-07 chia vào T3, T5, T6, T7 | `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/Day03/activity1-development/task-plan.md` mục 1; `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/Day03/activity1-development/tasks.md` mục "Thay đổi API" |
| Xác định thay đổi UI | T9 giao diện bệnh nhân, T10 giao diện nhân viên | `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/Day03/activity1-development/task-plan.md` mục 1 |
| Xác định thay đổi dữ liệu | T1: 4 bảng, chỉ mục DC-1 đến DC-4, DC-10 | `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/Day03/activity1-development/task-plan.md` mục 1; `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/Day03/activity1-development/tasks.md` mục "Thay đổi cơ sở dữ liệu" |
| Phân tích phụ thuộc | Sơ đồ phụ thuộc T1 đến T10 | `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/Day03/activity1-development/task-plan.md` mục 2 |
| Ưu tiên và phân rã nhiệm vụ | 10 task, mỗi task có ưu tiên, độ phức tạp; T5 tách tiếp thành 28 việc cấp file | `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/Day03/activity1-development/task-plan.md` mục 1; `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/Day03/activity1-development/tasks.md` |
| Nhận diện rủi ro & giả định | R-1 đến R-6, A-1 | `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/Day03/activity1-development/task-plan.md` mục 4 |
| Chiến lược kiểm thử đơn vị | Test tích hợp theo AC, test đơn vị có mock, hồi quy, độ phủ | `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/Day03/activity1-development/task-plan.md` mục 5 |

### Ở giữa: Human làm gì

| Việc trên slide ("Con người xác nhận") | Trong bài Human đã quyết | Ghi ở |
|---|---|---|
| Ưu tiên công việc | Chọn T5: rủi ro cao nhất (đồng thời, chủ sở hữu, hết hạn), có 11 AC đầy đủ | `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/Day03/activity1-development/task-plan.md` mục 3 |
| Ước lượng công sức | T5 mức Medium; loại T4 vì 13 AC, độ phức tạp High, vượt 35 phút | `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/Day03/activity1-development/task-plan.md` mục 3 |
| Đánh giá kỹ thuật | Tái dùng mẫu `bookAppointment` (ADR-004) nên ít rủi ro kiến trúc | `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/Day03/activity1-development/task-plan.md` mục 3 |
| Phạm vi triển khai | T5 kèm T1; thêm phần tối thiểu của T7 (API-04), T9 (nút Nhận) vì chỉ có API-05 thì bệnh nhân không biết mình có đề xuất | `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/Day03/activity1-development/task-plan.md` mục 3, 6 |

### Output

| Mục trên slide ("Coding Plan") | Gồm những gì (trong bài) | File, mục |
|---|---|---|
| Phân rã nhiệm vụ | 10 task T1 đến T10; 28 việc T5-01 đến T5-28 chia 9 nhóm | `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/Day03/activity1-development/task-plan.md` mục 1; `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/Day03/activity1-development/tasks.md` |
| Module bị ảnh hưởng | Cột thành phần của từng task | `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/Day03/activity1-development/task-plan.md` mục 1 |
| Thay đổi API cần thiết | API-04, API-05 (task chọn); API khác theo task | `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/Day03/activity1-development/tasks.md` mục "Thay đổi API" |
| Thay đổi UI cần thiết | Khu "Đề xuất cho tôi" | `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/Day03/activity1-development/tasks.md` nhóm 6 |
| Thay đổi cơ sở dữ liệu | 4 bảng, 4 chỉ mục duy nhất, 3 chỉ mục thường | `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/Day03/activity1-development/tasks.md` mục "Thay đổi cơ sở dữ liệu" |
| Phụ thuộc | Sơ đồ T1 đến T10; sơ đồ 9 nhóm việc | `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/Day03/activity1-development/task-plan.md` mục 2; `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/Day03/activity1-development/tasks.md` mục "Phụ thuộc giữa các nhóm" |
| Rủi ro & giả định | R-1 đến R-6, A-1 | `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/Day03/activity1-development/task-plan.md` mục 4 |
| Chiến lược Unit Test | 4 hướng: tích hợp, đơn vị có mock, hồi quy, độ phủ | `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/Day03/activity1-development/task-plan.md` mục 5 |
| Selected Task (slide 13) | T5 kèm T1, T7 (API-04), T9 (nút Nhận) | `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/Day03/activity1-development/task-plan.md` mục 3, 6 |

---

## Bước 1: Build Context (slide 5)

**Mục tiêu:** chuyển Specification Context ("Chúng ta cần xây dựng cái gì?") thành Development Context ("Chúng ta sẽ coding như thế nào?") cho đúng task đã chọn, không tóm tắt toàn bộ spec.

### Input

7 mục của AI-Ready Specification Package, chi tiết ở bảng "Input từ Day 2" phía trên. Riêng cho T5, phần được dùng:

| Mục trên slide | Phần được dùng cho T5 | File, mục |
|---|---|---|
| Yêu cầu nghiệp vụ | US-05 (chấp nhận), US-04 (xem đề xuất) | `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/doc/specs/waitlist-feature.md` mục 3.1 |
| Thiết kế kiến trúc | CMP-01 đến CMP-05, CMP-07, CMP-09, CMP-12, CMP-13; luồng chính bước 9, 10; exception EF-4 đến EF-9 | `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/bai-nop/day2/04-architecture-blueprint.md` mục 1, 2.1, 2.2 |
| Business Rules | BR-04, BR-06, BR-15, BR-17, BR-19, BR-20, BR-23, BR-24, BR-27, BR-28; BR-E02, BR-E03, BR-E08, BR-E09 | `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/doc/specs/waitlist-feature.md` mục 2 |
| Tiêu chí chấp nhận | AC-05.1 đến 05.11, AC-10.7, AC-04.1 đến 04.4 | `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/doc/specs/waitlist-feature.md` Phụ lục A |
| Ràng buộc & hạn chế | NT-I đến NT-VIII; HT-GAP-03, 06, 07, 09, 12, 23 | `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/doc/specs/waitlist-feature.md` mục 1.8, 1.9 |
| API Contract | API-04, API-05 | `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/doc/specs/waitlist-feature.md` mục 5.2, 5.3 |
| Thuộc tính chất lượng | NFR-03 đến NFR-11, NFR-14; SR-01, SR-03, SR-04, SR-05, SR-06, SR-10, SR-16 | `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/doc/specs/waitlist-feature.md` mục 7; `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/bai-nop/day2/05-1-security-reliability-review.md` |
| (thêm) Mã nguồn thật | `bookAppointment`, `slotRepository.findForUpdate`, `appointmentRepository.create`, `httpError`, `toInt`, `demoAuth`, `requireRole`, `server.js` | `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/src/services/appointmentService.js`; `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/src/repositories/slotRepository.js`; `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/src/repositories/appointmentRepository.js`; `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/src/errors.js`; `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/src/utils/validate.js`; `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/src/middleware/demoAuth.js`; `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/src/middleware/requireRole.js`; `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/server.js` |

### Ở giữa: AI làm gì ("AI phân tích & chuyển đổi context")

| Việc trên slide | Trong bài AI đã làm | Kết quả ở (file `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/Day03/activity1-development/development-context.md`) |
|---|---|---|
| Liên kết yêu cầu với module | Mỗi AC ghi "Cách dùng trong task" (hàm, câu lệnh nào thực hiện) | Mục 1 |
| Ánh xạ kiến trúc sang coding | CMP → file → hàm; ENT → bảng, cột, ràng buộc | Mục 3.1, 4, 5 |
| Xác định module bị ảnh hưởng | 13 module với mức ảnh hưởng (mới / sửa / chỉ dùng lại / không đổi) | Mục 3.1 |
| Suy luận phụ thuộc | D-1 (chưa có T4), D-2 (thứ tự làm), D-3 (hàm cũ được dùng lại) | Mục 8 |
| Phân tích code hiện có | Đọc `bookAppointment` làm mẫu giao dịch; chỉ ra hàm nào tái dùng, hàm nào mở rộng | Mục 4, 6 |
| Phát hiện khoảng trống & rủi ro | K-1 deadlock, K-2 lỗi 23505 lộ SQL, K-3 test chạy song song, K-4 bộ xử lý lỗi đổi endpoint cũ | Mục 8 |
| Đề xuất chiến lược coding | 9 bước của `acceptOffer`, cách làm `listMyOffers`, cách giao diện hỏi lại | Mục 10 |

### Ở giữa: Human làm gì ("Human Validation")

| Việc trên slide | Trong bài Human đã quyết | Ghi ở (file `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/Day03/activity1-development/development-context.md`) |
|---|---|---|
| Kiểm tra & xác nhận giả định | Q-T3 (quá hạn thì không ghi thông báo bệnh nhân), Q-T5 (định nghĩa trùng giờ), Q-T10 (API-04 hiển thị hết hạn, không ghi DB) | Mục 9 |
| Làm rõ điểm chưa rõ ràng | Q-T1 câu chữ lỗi; Q-T2 thứ tự kiểm khi nhiều lỗi cùng lúc; Q-T9 body không phải JSON | Mục 9 |
| Phê duyệt chiến lược coding | Duyệt 9 bước của `acceptOffer` | Mục 10 ("Phê duyệt") |
| Bổ sung context còn thiếu | Q-T6 thêm cột `slot_end` (Blueprint thiếu); Q-T7 lượt chờ phải đổi đúng 1 dòng; Q-T8 làm thêm API-04 và khu "Đề xuất cho tôi" | Mục 9 |

### Output ("AI-Ready Development Context")

| Mục trên slide | Gồm những gì (trong bài) | File, mục |
|---|---|---|
| Module bị ảnh hưởng | 13 module; 4 nhóm bảng; 5 dòng API | `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/Day03/activity1-development/development-context.md` mục 3.1, 3.2, 3.3 |
| File mã nguồn liên quan | 19 thành phần (file, hàm) tái dùng hoặc thay đổi; danh sách file phải đọc trước | `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/Day03/activity1-development/development-context.md` mục 4, 6 |
| Phụ thuộc | D-1 đến D-3 | `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/Day03/activity1-development/development-context.md` mục 8 |
| Luật nghiệp vụ cần áp dụng | 16 AC kèm cách dùng; 12 BR kèm chỗ hiện thực | `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/Day03/activity1-development/development-context.md` mục 1, 2 |
| Chiến lược coding | 9 bước `acceptOffer`, `listMyOffers`, giao diện | `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/Day03/activity1-development/development-context.md` mục 10 |
| Ràng buộc lập trình | NT-I đến NT-VIII áp cụ thể cho T5; rủi ro K-1 đến K-4 | `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/Day03/activity1-development/development-context.md` mục 7, 8 |
| Quy ước lập trình | CommonJS, repository nhận `client`, alias camelCase, mẫu route `try / catch` | `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/Day03/activity1-development/development-context.md` mục 7 (dòng "Quy ước code") |
| (thêm) DTO, trạng thái | 4 bảng, chuyển trạng thái, request / response | `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/Day03/activity1-development/development-context.md` mục 5 |
| (thêm) Giả định, câu hỏi | Q-T1 đến Q-T10, đã xác nhận | `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/Day03/activity1-development/development-context.md` mục 9 |

---

## Bước 2: Implement (slide 7)

**Mục tiêu:** AI tăng tốc lập trình; con người bảo đảm tính đúng đắn.

### Input ("Coding Plan")

| Mục trên slide | Gồm những gì (trong bài) | File, mục |
|---|---|---|
| Phân rã nhiệm vụ | 28 việc T5-01 đến T5-28 | `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/Day03/activity1-development/tasks.md` |
| Module bị ảnh hưởng | 13 module | `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/Day03/activity1-development/development-context.md` mục 3.1 |
| Thay đổi API | API-04, API-05 | `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/Day03/activity1-development/tasks.md` mục "Thay đổi API" |
| Thay đổi UI | Khu "Đề xuất cho tôi" | `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/Day03/activity1-development/tasks.md` nhóm 6 |
| Thay đổi cơ sở dữ liệu | 4 bảng, 7 chỉ mục | `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/Day03/activity1-development/tasks.md` mục "Thay đổi cơ sở dữ liệu" |
| Phụ thuộc | Thứ tự migration → repository → service → route → test → giao diện → tài liệu | `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/Day03/activity1-development/task-plan.md` mục 6; `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/Day03/activity1-development/tasks.md` mục "Phụ thuộc giữa các nhóm" |
| Rủi ro & giả định | R-1 đến R-6; K-1 đến K-4 | `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/Day03/activity1-development/task-plan.md` mục 4; `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/Day03/activity1-development/development-context.md` mục 8 |
| Chiến lược kiểm thử | Test theo AC, test đồng thời | `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/Day03/activity1-development/task-plan.md` mục 5 |

### Ở giữa: AI làm gì và Human làm gì ("AI + Developer Collaboration")

| Vòng trên slide | Trong bài | Ghi ở (file `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/Day03/activity1-development/coding-log.md`) |
|---|---|---|
| AI sinh mã | Đợt 1: migration, 4 repository, `offerService.acceptOffer`, route API-05 | Mục 2 |
| Developer review | Developer xác nhận bản tóm tắt trước khi code; rà diff đợt 1 | Mục 2.1, 2.2 |
| AI tinh chỉnh | Đợt 2, 3: sửa theo 17 issue của review vòng 1, 2 (RV-xx, CX-xx) | Mục 3 |
| Developer xác nhận | Đợt 4: hoàn thiện 9 vấn đề (thứ tự kiểm tra, bộ xử lý lỗi, đọc lịch trong giao dịch, API-04, giao diện, lệnh demo, cổng 15432, tài liệu, AC-04) | Mục 4 |

| "AI hỗ trợ tốt" (slide) | Trong bài |
|---|---|
| Sinh hàm, phương thức | `acceptOffer`, `listMyOffers`, các hàm repository |
| Hoàn thiện đoạn code | Mở rộng `findForUpdate`, `findDetailedById` mà không đổi lời gọi cũ |
| Giải thích code | Chú thích mã BR / AC / DC ngay trong code |
| Refactoring | Gọi `pool.getClient()` qua đối tượng để test đơn vị thay được |
| Tạo tài liệu | `README.md`, `MEDBOOK.md`, `doc/data-model.md`, `doc/backend-flows.md` |

| "Con người quyết định" (slide) | Trong bài Human đã quyết |
|---|---|
| Coding style | Giữ nguyên kiểu xuống dòng CRLF của file gốc (AI đổi sang LF làm diff phình to) |
| Logic nghiệp vụ | Thứ tự kiểm tra Q-T2; kiểm chủ sở hữu trước khi khóa |
| Thiết kế & kiến trúc | Bộ xử lý lỗi riêng chỉ gắn cho API mới để không phá 16 endpoint cũ |
| Bảo mật | Không ghép `...req.body`; không lộ lỗi SQL hay lỗi phân tích JSON |
| Quyết định cuối cùng | Chạy test tuần tự thay vì nới lỏng test; đổi cổng CSDL sang 15432 vì Windows giữ cổng 55432 |

### Output ("Source Code")

| Mục trên slide | Gồm những gì (trong bài) | File |
|---|---|---|
| UI | Khu "Đề xuất cho tôi": thẻ đề xuất, đếm ngược, chọn hình thức khám, nút Nhận (khóa khi đang gửi), hỏi lại 15 giây | `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/public/index.html`; `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/public/js/views/patient.js`; `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/public/js/main.js`; `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/public/js/ui.js`; `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/public/js/state.js`; `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/public/styles.css` |
| API | API-04 `GET /api/my-offers`, API-05 `POST /api/offers/:id/accept`; gắn router và bộ xử lý lỗi | `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/src/routes/waitlist.routes.js`; `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/server.js` |
| Business Logic | `acceptOffer` (giao dịch khóa dòng), `listMyOffers` | `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/src/services/offerService.js` |
| (Business Logic) xử lý lỗi | Lỗi nghiệp vụ, body hỏng, 23505, 500 | `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/src/middleware/featureErrorHandler.js`; `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/src/errors.js` |
| (Business Logic) truy cập dữ liệu | 4 repository mới; 2 repository cũ mở rộng | `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/src/repositories/offerRepository.js`; `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/src/repositories/vacancyRepository.js`; `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/src/repositories/waitlistRepository.js`; `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/src/repositories/notificationRepository.js`; `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/src/repositories/appointmentRepository.js`; `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/src/repositories/slotRepository.js` |
| (Business Logic) dữ liệu | 4 bảng mới, chỉ mục; cổng 15432 | `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/src/db/migrate.js`; `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/src/db/pool.js`; `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/docker-compose.yml` |
| Documentation | Mô tả API mới, bảng mới, luồng mới, cách chạy demo | `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/README.md`; `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/MEDBOOK.md`; `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/doc/data-model.md` mục 10; `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/doc/backend-flows.md` mục 8, 9 |
| Commit-ready Code | Script `test`, `test:coverage`, `demo:offer`; lệnh demo; tổng hợp thay đổi | `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/package.json`; `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/scripts/demo-offer.js`; `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/Day03/activity1-development/change-summary.md`; `WB3_Activity1_DevelopmentPackage/feature-waitlist.diff` |
| Coding log (WB-3) | Task đã làm, 4 đợt, file thay đổi, BR đã hiện thực, giả định, phần còn lại | `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/Day03/activity1-development/coding-log.md` mục 1 đến 8 |

---

## Bước 3: Test (slide 8)

**Mục tiêu:** AI giúp sinh unit test nhanh hơn; con người xác nhận hành vi đúng.

### Input

| Mục trên slide | Gồm những gì (trong bài) | File |
|---|---|---|
| Business Logic | `acceptOffer`, `listMyOffers` | `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/src/services/offerService.js` |
| API | API-04, API-05 | `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/src/routes/waitlist.routes.js` |
| UI Logic | Hiển thị trạng thái, đếm ngược | `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/public/js/views/patient.js` |
| Coding Plan | Chiến lược kiểm thử | `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/Day03/activity1-development/task-plan.md` mục 5 |
| Dependencies | PostgreSQL thật, 4 repository, `pool` | `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/Day03/activity1-development/development-context.md` mục 4, 8 |
| Test Strategy | Tích hợp theo AC, đơn vị có mock, hồi quy, độ phủ | `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/Day03/activity1-development/task-plan.md` mục 5; AC ở `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/doc/specs/waitlist-feature.md` Phụ lục A |

### Ở giữa: AI làm gì ("AI Test Designer")

| Việc trên slide | Trong bài AI đã làm | Kết quả ở (file `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/Day03/activity1-development/unit-test-report.md`) |
|---|---|---|
| Phân tích source code | Tìm nhánh chạm được qua HTTP và nhánh chỉ chạm được bằng mock | Mục 1 |
| Thiết kế test cases | 36 scenario tích hợp (happy, alternative, exception, timeout, conflict, invalid) và 18 scenario đơn vị | Mục 3.1 đến 3.4 |
| Sinh unit test code | Test tích hợp đặt tên theo mã AC; test đơn vị mock repository và kết nối | Mục 1 |
| Thực thi kiểm thử | `npm test` 3 lần liên tiếp | Mục 2 |
| Đánh giá kết quả | Bảng AC / BR được phủ; độ phủ dòng, nhánh; mutation 10 đột biến | Mục 4, 6, 7 |
| Unit Test Results | 68/68 đạt | Mục 2, 10 |

### Ở giữa: Human làm gì ("Con người quyết định")

| Việc trên slide | Trong bài Human đã quyết |
|---|---|
| Chạy unit tests | Chạy lại toàn bộ, kể cả 14 test cũ, 3 lần |
| Xác minh kết quả | Đối chiếu từng AC với test; phát hiện AC-05.10 chưa đạt khi body không phải JSON |
| Sửa lỗi & điều chỉnh test | Sửa test AC-10.7 mô phỏng sai điều kiện quét (CX-07); viết lại đột biến M4 |
| Cải thiện test coverage | Chỉ dùng mock ở chỗ HTTP không chạm tới (lỗi 23505, thứ tự commit / rollback); không mock CSDL trong test tích hợp |
| Chấp nhận kết quả test | Chấp nhận 68/68, lint 0 lỗi |

### Output ("Unit Test Package")

| Mục trên slide | Gồm những gì (trong bài) | File, mục |
|---|---|---|
| Test Cases (scenario & data) | 36 scenario tích hợp, 18 scenario đơn vị | `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/Day03/activity1-development/unit-test-report.md` mục 3 |
| Unit Test Source Code | 36 test tích hợp; 18 test đơn vị có mock; 14 test hồi quy giữ nguyên | `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/tests/waitlist.test.js`; `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/tests/waitlist.unit.test.js`; `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/tests/api.test.js` |
| Test Data (samples & mocks) | Dữ liệu tạo trong từng test; mock repository, kết nối giả | `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/Day03/activity1-development/unit-test-report.md` mục 5; dữ liệu demo `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/scripts/demo-offer.js` |
| Test Results (pass / fail) | 68/68 đạt (14 + 36 + 18), 3 lần liên tiếp | `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/Day03/activity1-development/unit-test-report.md` mục 2 |
| Coverage Report | `offerService.js` 100% dòng, 97.8% nhánh; toàn dự án 86.8% dòng | `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/Day03/activity1-development/unit-test-report.md` mục 6 |
| (thêm) Chất lượng test | Mutation thủ công 10/10 đột biến bị bắt | `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/Day03/activity1-development/unit-test-report.md` mục 7 |
| (thêm) Chưa kiểm thử, giả định | Trường hợp khó kiểm, hạn chế | `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/Day03/activity1-development/unit-test-report.md` mục 8, 9 |

Lệnh chạy trong `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev`: `npm test`, `npm run test:coverage`, `npm run lint`.

---

## Bước 4: Review Code (slide 9)

**Mục tiêu:** code chạy đúng chưa chắc là code chất lượng. AI phát hiện vấn đề; con người quyết định chất lượng có đủ để bàn giao không.

### Input ("Development Package")

| Mục trên slide | Gồm những gì (trong bài) | File |
|---|---|---|
| Source Code | Code mới và code sửa của Bước 2 | `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/src/`; `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/public/`; `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/scripts/`; `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/server.js` |
| Unit Test Results | 68/68, độ phủ, mutation | `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/Day03/activity1-development/unit-test-report.md` |
| Coding Standards | Quy ước code, ESLint | `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/Day03/activity1-development/development-context.md` mục 7; `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/.eslintrc.json` |
| Architecture Guidelines | 8 nguyên tắc; ADR cũ | `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/context/boi-canh-chung/10-nguyen-tac-va-rang-buoc.md`; `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/doc/adr/` |
| Business Rules | BR, AC của task | `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/doc/specs/waitlist-feature.md` mục 2, Phụ lục A |

### Ở giữa: AI làm gì ("AI Code Reviewer")

| Việc trên slide | Trong bài AI đã làm | Kết quả ở (file `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/Day03/activity1-development/review-report.md`) |
|---|---|---|
| Phân tích source code | 3 vòng: vòng 1 chạy thử trên server thật; vòng 2 một AI khác đọc tĩnh độc lập; vòng 3 đối chiếu tài liệu với code cuối | Mục 2.1, 2.2, 2.3 |
| Phát hiện vấn đề | 25 issue: RV-01 đến RV-08, CX-01 đến CX-09, CR-01 đến CR-08 | Mục 2 |
| Chất lượng mã | Chỉ số, tuân thủ quy ước, 8 nguyên tắc | Mục 1.1, 1.2, 1.3 |
| Rủi ro bảo mật | SEC-01 đến SEC-09 | Mục 6 |
| Khả năng bảo trì | MT-01 đến MT-05 | Mục 7 |
| Hiệu năng, quy ước | Trong chỉ số và tuân thủ quy ước | Mục 1 |
| Đề xuất refactoring | RF-01 đến RF-05 | Mục 8 |
| AI Review Summary | Recommended Actions, kết luận | Mục 9, 12 |

### Ở giữa: Human làm gì ("Con người quyết định")

| Việc trên slide | Trong bài Human đã quyết | Ghi ở (file `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/Day03/activity1-development/review-report.md`) |
|---|---|---|
| Business logic | Từ chối RV-03 để giữ đúng AC-05.4 | Mục 3 |
| Architecture | Sửa RV-06 chỉ trong phạm vi API mới, không phá 16 endpoint cũ | Mục 3, 4 |
| Coding convention | Nhận các sửa về quy ước, lint | Mục 4 |
| Trade-offs | Xếp RV-04 vào TECH DEBT thay vì sửa endpoint cũ | Mục 3, 5 |
| Accept / Reject changes | Không nhận nguyên mức Major của CX-03; chạy lại test sau khi sửa | Mục 3, 4, 5, 10 |

### Output ("AI Review Summary")

| Mục trên slide | Gồm những gì (trong bài) | File, mục |
|---|---|---|
| Code Quality Report | Chỉ số, quy ước, 8 nguyên tắc | `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/Day03/activity1-development/review-report.md` mục 1 |
| Security Findings | SEC-01 đến SEC-09 | `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/Day03/activity1-development/review-report.md` mục 6 |
| Maintainability Issues | MT-01 đến MT-05 | `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/Day03/activity1-development/review-report.md` mục 7 |
| Refactoring Suggestions | RF-01 đến RF-05 | `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/Day03/activity1-development/review-report.md` mục 8 |
| Recommended Actions | Việc cần làm, người làm, thời điểm, trạng thái | `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/Day03/activity1-development/review-report.md` mục 9 |
| (thêm) Issue và quyết định | 25 issue, Human Decision, đã / chưa xử lý | `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/Day03/activity1-development/review-report.md` mục 2, 3, 4, 5 |
| (thêm) Kết quả sau sửa, rủi ro còn lại | Chạy lại 68/68; rủi ro còn lại; kết luận | `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/Day03/activity1-development/review-report.md` mục 10, 11, 12 |
| (quy trình) Bản review vòng 2 nguyên văn | | `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/Day03/quy-trinh/review-vong2-nguyen-van.md` |

---

## Bước 5: Development Quality Gate (slide 10)

**Mục tiêu:** AI đánh giá mức độ sẵn sàng; con người quyết định có chuyển giao sang QA không.

### Input ("Development Package")

| Mục trên slide | Gồm những gì (trong bài) | File |
|---|---|---|
| Development Context (objectives, scope, constraints) | Output Bước 1 | `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/Day03/activity1-development/development-context.md` |
| Coding Plan (tasks, APIs, dependencies) | Output Bước 0 | `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/Day03/activity1-development/task-plan.md`; `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/Day03/activity1-development/tasks.md` |
| Source Code (business logic, UI, API) | Output Bước 2 | `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/src/`; `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/public/`; `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/Day03/activity1-development/coding-log.md` |
| Unit Test Results (pass / fail, coverage) | Output Bước 3 | `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/Day03/activity1-development/unit-test-report.md` |
| AI Review Summary (issues, recommendations) | Output Bước 4 | `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/Day03/activity1-development/review-report.md` |
| Coding Standards & Architecture Guidelines | Quy ước, 8 nguyên tắc | `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/Day03/activity1-development/development-context.md` mục 7; `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/context/boi-canh-chung/10-nguyen-tac-va-rang-buoc.md` |
| Business Rules | BR, AC | `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/doc/specs/waitlist-feature.md` mục 2, Phụ lục A |

### Ở giữa: AI làm gì ("AI đánh giá", "Quality Checklist")

| Tiêu chí trên slide | Bằng chứng AI tổng hợp | Ghi ở |
|---|---|---|
| 1. Development Context đầy đủ | 10 mục, Q-T1 đến Q-T10 đã xác nhận | `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/Day03/activity1-development/development-handoff.md` mục 8.1 |
| 2. Coding Plan hoàn thành | 10 task, task chọn, 28 việc đã tick | `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/Day03/activity1-development/development-handoff.md` mục 8.1 |
| 3. Source Code hoàn chỉnh | Đủ 28 việc; không có endpoint ngoài API-04, API-05 | `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/Day03/activity1-development/development-handoff.md` mục 8.1 |
| 4. Unit Tests đạt yêu cầu | 68/68, 3 lần, độ phủ | `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/Day03/activity1-development/development-handoff.md` mục 8.1 |
| 5. AI Review Issues đã xử lý | 25 issue, đã xử lý / TECH DEBT | `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/Day03/activity1-development/development-handoff.md` mục 8.1 |
| 6. Coding Standards đáp ứng | Lint 0 lỗi, 8 nguyên tắc | `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/Day03/activity1-development/development-handoff.md` mục 8.1 |
| 7. Không có blocker hoặc rủi ro cao | Rủi ro còn lại, known issues | `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/Day03/activity1-development/development-handoff.md` mục 7, 8.1 |
| (AI hỗ trợ tốt) Đề xuất PASS / FAIL | Đề xuất PASS | `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/Day03/activity1-development/development-handoff.md` mục 8 |

### Ở giữa: Human làm gì ("Human Validation", "Con người quyết định")

| Việc trên slide | Trong bài Human đã quyết |
|---|---|
| Review evidence toàn diện | Kiểm lại từng tiêu chí bằng lệnh chạy được, không dựa vào số AC "có test" |
| Chấp nhận ngoại lệ hợp lý | Chấp nhận hạn chế: chưa có Offer Engine (T4) nên đề xuất tạo bằng `npm run demo:offer` |
| Đánh giá rủi ro & trade-offs | Giữ RV-04 là TECH DEBT; ghi vùng QA nên test kỹ |
| Quyết định chuyển giao QA | Phát hiện quality gate từng ghi "11/11 AC đạt" khi AC-05.10 chưa đạt; sửa code rồi mới chuyển giao |
| Final Decision: PASS / FAIL | **PASS**, Ready for QA |

### Output ("Development Decision")

| Mục trên slide | Gồm những gì (trong bài) | File, mục |
|---|---|---|
| PASS: Ready for QA | Quyết định cuối của Human | `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/Day03/activity1-development/development-handoff.md` mục 9 |
| Checklist kiểm tra chất lượng | 7 tiêu chí, kết quả, bằng chứng | `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/Day03/activity1-development/development-handoff.md` mục 8.1 |
| Tiêu chí hoàn thành của task | 6 tiêu chí | `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/Day03/activity1-development/development-handoff.md` mục 8.2 |
| Bàn giao Development Package cho QA | Task đã làm, thành phần đã đổi, BR / AC đã hiện thực, danh mục gói | `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/Day03/activity1-development/development-handoff.md` mục 1, 2, 3, 10 |
| Tiếp tục Integration Test và System Test | Cách chạy cho QA: môi trường, lệnh test, dựng tình huống có đề xuất | `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/Day03/activity1-development/development-handoff.md` mục 4 |
| (cho QA) Kết quả test, review | | `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/Day03/activity1-development/development-handoff.md` mục 5, 6 |
| (cho QA) Known issues, vùng rủi ro | TECH DEBT, vùng nên test kỹ | `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/Day03/activity1-development/development-handoff.md` mục 7 |
| (cho QA) API mới | API-04, API-05: request, response thật, 15 mã lỗi theo thứ tự, endpoint cũ bị ảnh hưởng, thay đổi dữ liệu | `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/Day03/activity1-development/api-specification.md` |

---

## Development Package hoàn chỉnh (slide 12, 14)

Đầu ra cuối của Activity 1, làm input cho Activity 2 (QA):

| Thành phần (slide 14) | File |
|---|---|
| Development Context | `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/Day03/activity1-development/development-context.md` |
| Coding Plan | `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/Day03/activity1-development/task-plan.md`; `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/Day03/activity1-development/tasks.md` |
| Source Code | `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/src/`; `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/public/`; `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/scripts/`; `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/server.js`; `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/tests/` |
| Unit Test Results | `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/Day03/activity1-development/unit-test-report.md` |
| AI Review Summary | `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/Day03/activity1-development/review-report.md` |
| Handoff, Quality Gate | `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/Day03/activity1-development/development-handoff.md` |
| API cho QA | `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/Day03/activity1-development/api-specification.md` |
| Coding log | `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/Day03/activity1-development/coding-log.md` |
| Mục lục Day 3 | `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/Day03/README.md` |
| Nhật ký quy trình (AI và Human từng bước) | `WB3_Activity1_DevelopmentPackage/source-code/medbook-day3-activity1-dev/Day03/quy-trinh/Activity1-QuyTrinh.md` |
