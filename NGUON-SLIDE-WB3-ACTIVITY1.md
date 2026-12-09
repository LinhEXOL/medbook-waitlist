# Nguồn số liệu cho từng slide (WB-3 Activity 1)

File này đi kèm bộ slide thuyết trình. Slide không ghi đường dẫn file; khi cần mở file chứng minh, tra theo số slide ở bảng dưới.

Đường dẫn tính từ thư mục `WB3_Activity1_DevelopmentPackage/`. Các file `.md` không ghi thư mục nằm trong `Day03/activity1-development/`. Các file WB-2 nằm trong `source-code/medbook-day3-activity1-dev/bai-nop/day2/`.

| Slide | Phần | Tiêu đề slide | Lấy số liệu từ |
| ---: | --- | --- | --- |
| 3 | TỔNG QUAN | Activity 1 gồm 6 bước, output nối thành input | Session_3.pdf slide 12, 13 |
| 4 | TỔNG QUAN - BỐI CẢNH | Slot trống vẫn đang được lấp bằng tay | BusinessProblem.md |
| 6 | 00 - INPUT | Input là Specification Package gồm 7 phần | doc/specs/waitlist-feature.md; bai-nop/day2/ |
| 7 | 00 - INPUT | 18 User Story, nhóm chốt 7 Must cho MVP | UserStories.md, PrioritizedBacklog.md, AcceptanceCriteria.md |
| 8 | 00 - INPUT | 28 câu hỏi làm rõ đã chốt, vài giả định còn mở | RequirementClarificationLog.md, RequirementReview.md mục 4 |
| 9 | 00 - INPUT | T5 giữ 6 quy tắc cũ, hiện thực 10 quy tắc mới | BusinessRules.md; development-context.md mục 2 |
| 10 | 00 - INPUT | Kiến trúc Option B: thêm outbox và Offer Engine | 02-architecture-alternatives.md, 03-architecture-decision.md, 04-architecture-blueprint.md |
| 12 | BƯỚC 01 - PLAN & TASK DECOMPOSITION | Input, AI, Output và Human của bước lập kế hoạch | Session_3.pdf slide 6; task-plan.md |
| 13 | BƯỚC 01 - PLAN & TASK DECOMPOSITION | AI chia feature thành 10 coding task | task-plan.md mục 1 |
| 14 | BƯỚC 01 - PLAN & TASK DECOMPOSITION | T5 chỉ phụ thuộc T1, nên làm và test độc lập | task-plan.md mục 2 |
| 15 | BƯỚC 01 - PLAN & TASK DECOMPOSITION | Chọn T5: rủi ro dồn vào đây, đủ AC kiểm chứng | task-plan.md mục 3, 6 |
| 16 | BƯỚC 01 - PLAN & TASK DECOMPOSITION | Coding plan liệt kê tới từng file | tasks.md; change-summary.md |
| 17 | BƯỚC 01 - PLAN & TASK DECOMPOSITION | Thêm 2 API, giữ 16 API cũ, thêm 4 bảng | tasks.md mục Thay đổi API, Thay đổi cơ sở dữ liệu |
| 18 | BƯỚC 01 - PLAN & TASK DECOMPOSITION | 6 rủi ro đã có cách xử lý trước khi code | task-plan.md mục 4, 5 |
| 19 | BƯỚC 01 - PLAN & TASK DECOMPOSITION | Output: Coding Task List, Selected Task, Coding Plan | task-plan.md mục 1 đến 6; tasks.md |
| 21 | BƯỚC 02 - BUILD CONTEXT | AI chuyển 7 input thành 7 output cho riêng T5 | Session_3.pdf slide 5; development-context.md |
| 22 | BƯỚC 02 - BUILD CONTEXT | Context chỉ giữ phần T5 cần, từ AC tới bảng | development-context.md mục 1, 2, 3 |
| 23 | BƯỚC 02 - BUILD CONTEXT | AI đọc code thật: hàm nào tái dùng, mở rộng | development-context.md mục 4, 6, 7, 8 |
| 24 | BƯỚC 02 - BUILD CONTEXT | Human xác nhận các điểm AI chưa chắc | development-context.md mục 9, 10 |
| 26 | BƯỚC 03 - IMPLEMENT | Coding Plan vào, vòng lặp AI và Developer, code ra | Session_3.pdf slide 7; tasks.md, task-plan.md; development-context.md mục 10 |
| 27 | BƯỚC 03 - IMPLEMENT | Mỗi phần của Coding Plan được dùng khi code | tasks.md; task-plan.md mục 4, 5; development-context.md mục 9 |
| 28 | BƯỚC 03 - IMPLEMENT | Vòng lặp AI và Developer chạy qua 4 đợt | coding-log.md mục 2.1, 2.2, 3, 4 |
| 29 | BƯỚC 03 - IMPLEMENT | Output: Source Code gồm 5 phần, 798 dòng thêm | change-summary.md mục 1, 2, 3; coding-log.md mục 5 |
| 30 | BƯỚC 03 - IMPLEMENT | acceptOffer: kiểm trước, rồi khóa theo thứ tự | src/services/offerService.js; api-specification.md |
| 31 | BƯỚC 03 - IMPLEMENT | AI đề xuất, con người quyết ở 5 điểm | Session_3.pdf slide 7; coding-log.md mục 2.2, 4 |
| 32 | BƯỚC 03 - IMPLEMENT | Chức năng chạy được trên hệ thống thật | Day03/README.md; development-handoff.md mục 4 |
| 34 | BƯỚC 04 - AI-ASSISTED CODE REVIEW | Input: 5 thành phần đưa vào review | review-report.md (phần đầu); unit-test-report.md mục 2, 3.1 |
| 35 | BƯỚC 04 - AI-ASSISTED CODE REVIEW | 3 vòng review, mỗi vòng bắt loại lỗi khác | review-report.md mục 2.1, 2.2, 2.3 |
| 36 | BƯỚC 04 - AI-ASSISTED CODE REVIEW | Output: AI Review Summary gồm 5 phần | review-report.md mục 1 đến 9 |
| 37 | BƯỚC 04 - AI-ASSISTED CODE REVIEW | Human sửa 20 issue, từ chối 1, ghi nợ 4 | review-report.md mục 3, 4, 5 |
| 39 | BƯỚC 05 - TEST | Input: Source Code và kế hoạch kiểm thử | unit-test-report.md mục 8; task-plan.md mục 5; tasks.md Nhóm 8 |
| 40 | BƯỚC 05 - TEST | AI Test Designer đi qua 6 bước của Session 3 | unit-test-report.md mục 2, 3, 7 |
| 41 | BƯỚC 05 - TEST | Output: Unit Test Package gồm 5 phần | unit-test-report.md mục 1, 2, 3, 5, 6, 7 |
| 42 | BƯỚC 05 - TEST | 68/68 test đạt, mỗi test mang mã AC | unit-test-report.md mục 2, 4, 6, 7; tests/waitlist.test.js |
| 43 | BƯỚC 05 - TEST | AI sinh test nhanh, Human xác nhận hành vi | Session_3.pdf slide 8; unit-test-report.md mục 5, 9, 10 |
| 45 | BƯỚC 06 - QUALITY GATE | Input: Development Package gồm 7 phần | Session_3.pdf slide 10; development-handoff.md mục 10 |
| 46 | BƯỚC 06 - QUALITY GATE | AI kiểm 7 tiêu chí, cả 7 đều đạt | development-handoff.md mục 8.1 |
| 47 | BƯỚC 06 - QUALITY GATE | Output: Development Decision là PASS | development-handoff.md mục 8.2, 9 |
| 48 | BƯỚC 06 - QUALITY GATE | QA cần biết 3 hạn chế trước khi kiểm thử | development-handoff.md mục 7 |
| 49 | BƯỚC 06 - QUALITY GATE | Development Package: output của 6 bước | Session_3.pdf slide 13, 14; Day03/activity1-development/ |
| 51 | 07 - HUMAN-AI COLLABORATION | AI tăng tốc, Human giữ quyền quyết định | quy-trinh/Activity1-QuyTrinh.md mục 3, 4 |
| 52 | 07 - BÀI HỌC | Chất lượng code đi theo chất lượng context | quy-trinh/Activity1-QuyTrinh.md mục 4; Session_3.pdf slide 14 |
| 54 | PHỤ LỤC A1 - CÁCH CHẠY | Dựng tình huống có đề xuất để demo | Day03/README.md; development-handoff.md mục 4 |
| 55 | PHỤ LỤC A2 - CHUẨN BỊ HỎI ĐÁP | Gợi ý trả lời các câu hỏi dễ gặp | task-plan.md, review-report.md, unit-test-report.md |
