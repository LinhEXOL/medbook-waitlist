# Nguồn số liệu cho từng slide (WB-3 Activity 1)

File này đi kèm bộ slide thuyết trình. Slide không ghi đường dẫn file; khi cần mở file chứng minh, tra theo số slide ở bảng dưới.

Đường dẫn tính từ thư mục `WB3_Activity1_DevelopmentPackage/`. Các file `.md` không ghi thư mục nằm trong `Day03/activity1-development/`. Các file WB-2 nằm trong `source-code/medbook-day3-activity1-dev/bai-nop/day2/`.

| Slide | Phần | Tiêu đề slide | Lấy số liệu từ |
| ---: | --- | --- | --- |
| 3 | TỔNG QUAN | Quy trình phát triển với AI gồm 6 bước | Session_3.pdf slide 12, 13 |
| 4 | TỔNG QUAN - BỐI CẢNH | Slot trống vẫn đang được lấp bằng tay | BusinessProblem.md |
| 6 | 00 - INPUT | Đầu vào: Specification Package từ Day 2 | doc/specs/waitlist-feature.md; bai-nop/day2/ |
| 7 | 00 - INPUT | 18 User Story, nhóm chốt 7 Must cho MVP | UserStories.md, PrioritizedBacklog.md, AcceptanceCriteria.md |
| 8 | 00 - INPUT | 28 câu hỏi làm rõ đã chốt, vài giả định còn mở | RequirementClarificationLog.md, RequirementReview.md mục 4 |
| 9 | 00 - INPUT | T5 giữ 6 quy tắc cũ, hiện thực 10 quy tắc mới | BusinessRules.md; development-context.md mục 2 |
| 10 | 00 - INPUT | Kiến trúc Option B: thêm outbox và Offer Engine | 02-architecture-alternatives.md, 03-architecture-decision.md, 04-architecture-blueprint.md |
| 12 | BƯỚC 01 - PLAN & TASK DECOMPOSITION | Lập kế hoạch: từ đặc tả đến Coding Plan | Session_3.pdf slide 6; task-plan.md |
| 13 | BƯỚC 01 - PLAN & TASK DECOMPOSITION | AI chia feature thành 10 coding task | task-plan.md mục 1 |
| 14 | BƯỚC 01 - PLAN & TASK DECOMPOSITION | T5 chỉ phụ thuộc T1, nên làm và test độc lập | task-plan.md mục 2 |
| 15 | BƯỚC 01 - PLAN & TASK DECOMPOSITION | Chọn T5: rủi ro dồn vào đây, đủ AC kiểm chứng | task-plan.md mục 3, 6 |
| 16 | BƯỚC 01 - PLAN & TASK DECOMPOSITION | T5 chạm 29 file: 11 file mới, 18 file sửa | tasks.md; change-summary.md |
| 17 | BƯỚC 01 - PLAN & TASK DECOMPOSITION | Thêm 2 API, giữ 16 API cũ, thêm 4 bảng | tasks.md mục Thay đổi API, Thay đổi cơ sở dữ liệu |
| 18 | BƯỚC 01 - PLAN & TASK DECOMPOSITION | 6 rủi ro đã có cách xử lý trước khi code | task-plan.md mục 4, 5 |
| 19 | BƯỚC 01 - PLAN & TASK DECOMPOSITION | Kết quả lập kế hoạch: Coding Plan cho T5 | task-plan.md mục 1 đến 6; tasks.md |
| 21 | BƯỚC 02 - BUILD CONTEXT | Xây dựng Development Context cho T5 | Session_3.pdf slide 5; development-context.md |
| 22 | BƯỚC 02 - BUILD CONTEXT | Context gồm luật, module, dữ liệu và API của T5 | development-context.md mục 1, 2, 3 |
| 23 | BƯỚC 02 - BUILD CONTEXT | AI đọc code hiện có để tái dùng và mở rộng | development-context.md mục 4, 6, 7, 8 |
| 24 | BƯỚC 02 - BUILD CONTEXT | Human xác nhận các điểm AI chưa chắc | development-context.md mục 9, 10 |
| 26 | BƯỚC 03 - IMPLEMENT | Sinh mã nguồn theo vòng lặp AI và Developer | Session_3.pdf slide 7; tasks.md, task-plan.md; development-context.md mục 10 |
| 27 | BƯỚC 03 - IMPLEMENT | Coding Plan dẫn dắt từng bước khi code | tasks.md; task-plan.md mục 4, 5; development-context.md mục 9 |
| 28 | BƯỚC 03 - IMPLEMENT | Mã nguồn hoàn thành qua 4 đợt | coding-log.md mục 2.1, 2.2, 3, 4 |
| 29 | BƯỚC 03 - IMPLEMENT | Kết quả: 29 file, thêm 798 dòng, không thêm thư viện | change-summary.md mục 1, 2, 3; coding-log.md mục 5 |
| 30 | BƯỚC 03 - IMPLEMENT | Luồng chấp nhận: kiểm tra trước, khóa theo thứ tự | src/services/offerService.js; api-specification.md |
| 31 | BƯỚC 03 - IMPLEMENT | Những điểm Developer không làm theo AI | Session_3.pdf slide 7; coding-log.md mục 2.2, 4 |
| 32 | BƯỚC 03 - IMPLEMENT | Chức năng chạy được trên hệ thống thật | Day03/README.md; development-handoff.md mục 4 |
| 34 | BƯỚC 04 - AI-ASSISTED CODE REVIEW | Đầu vào của code review | review-report.md (phần đầu); unit-test-report.md mục 2, 3.1 |
| 35 | BƯỚC 04 - AI-ASSISTED CODE REVIEW | 3 vòng review, mỗi vòng bắt loại lỗi khác | review-report.md mục 2.1, 2.2, 2.3 |
| 36 | BƯỚC 04 - AI-ASSISTED CODE REVIEW | Kết quả review: AI Review Summary | review-report.md mục 1 đến 9 |
| 37 | BƯỚC 04 - AI-ASSISTED CODE REVIEW | Human sửa 20 issue, từ chối 1, để lại 4 TECH DEBT | review-report.md mục 3, 4, 5 |
| 39 | BƯỚC 05 - TEST | Đầu vào của kiểm thử đơn vị | unit-test-report.md mục 8; task-plan.md mục 5; tasks.md Nhóm 8 |
| 40 | BƯỚC 05 - TEST | Quy trình thiết kế và chạy test | unit-test-report.md mục 2, 3, 7 |
| 41 | BƯỚC 05 - TEST | Kết quả kiểm thử: Unit Test Package | unit-test-report.md mục 1, 2, 3, 5, 6, 7 |
| 42 | BƯỚC 05 - TEST | 68/68 test đạt, mỗi test mang mã AC | unit-test-report.md mục 2, 4, 6, 7; tests/waitlist.test.js |
| 43 | BƯỚC 05 - TEST | AI sinh test nhanh, Human xác nhận hành vi | Session_3.pdf slide 8; unit-test-report.md mục 5, 9, 10 |
| 45 | BƯỚC 06 - QUALITY GATE | Hồ sơ đưa vào Quality Gate | Session_3.pdf slide 10; development-handoff.md mục 10 |
| 46 | BƯỚC 06 - QUALITY GATE | Quality Checklist: 7/7 tiêu chí đạt | development-handoff.md mục 8.1 |
| 47 | BƯỚC 06 - QUALITY GATE | Kết luận: PASS, Ready for QA | development-handoff.md mục 8.2, 9 |
| 48 | BƯỚC 06 - QUALITY GATE | QA cần biết 3 hạn chế trước khi kiểm thử | development-handoff.md mục 7 |
| 49 | BƯỚC 06 - QUALITY GATE | Development Package bàn giao cho QA | Session_3.pdf slide 13, 14; Day03/activity1-development/ |
| 51 | 07 - HUMAN-AI COLLABORATION | AI tăng tốc, Human giữ quyền quyết định | quy-trinh/Activity1-QuyTrinh.md mục 3, 4 |
| 52 | 07 - BÀI HỌC | Chất lượng code đi theo chất lượng context | quy-trinh/Activity1-QuyTrinh.md mục 4; Session_3.pdf slide 14 |
| 54 | PHỤ LỤC A1 - CÁCH CHẠY | Dựng tình huống có đề xuất để demo | Day03/README.md; development-handoff.md mục 4 |
| 55 | PHỤ LỤC A2 - CHUẨN BỊ HỎI ĐÁP | Gợi ý trả lời các câu hỏi dễ gặp | task-plan.md, review-report.md, unit-test-report.md |
