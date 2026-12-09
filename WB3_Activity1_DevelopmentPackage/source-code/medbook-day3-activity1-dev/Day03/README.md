# Day 3 · Activity 1 · AI-Assisted Development

Chức năng: **Dynamic Appointment Rescheduling & Waiting List Management** (MedBook)
Coding task: **T5 "Bệnh nhân chấp nhận đề xuất"** (US-05, API-05), kèm T1 và phần tối thiểu của T7 (API-04), T9 (nút Nhận)
Nhánh mã nguồn: `feature/waitlist`

| Bước | Tài liệu | Nội dung |
| --- | --- | --- |
| 0. Task Planning | `activity1-development/task-plan.md` | 10 coding task, phụ thuộc, task được chọn và lý do |
| 0. Coding Plan cấp file | `activity1-development/tasks.md` | 27 task gắn file, endpoint, bảng, AC / BR |
| 1. Development Context | `activity1-development/development-context.md` | US / AC, BR, module, dữ liệu, API bị ảnh hưởng, quy ước, phụ thuộc, giả định |
| 2. Coding | `activity1-development/coding-log.md` | 4 đợt, file thay đổi, BR đã hiện thực, phần còn lại |
| 3. Unit Testing | `activity1-development/unit-test-report.md` | 68/68 test đạt (14 hồi quy, 36 tích hợp, 18 đơn vị có mock), độ phủ, mutation |
| 4. Code Review | `activity1-development/review-report.md` | Code quality, 25 issue qua 3 vòng, bảo mật, bảo trì, tái cấu trúc, hành động đề xuất |
| 5. Quality Gate | `activity1-development/development-handoff.md` | Checklist 7 hạng mục, 6 tiêu chí, PASS, sẵn sàng cho QA |
| Bổ sung | `activity1-development/api-specification.md` | Hợp đồng API-04, API-05 cho QA |
| Bổ sung | `activity1-development/change-summary.md` | Những gì đã thay đổi, những gì giữ nguyên |
| Quy trình | `quy-trinh/Activity1-QuyTrinh.md` | Công cụ, cách làm việc với AI, Human Checkpoint từng bước |

**Chạy thử:**

```bash
docker compose up db -d
export DATABASE_URL="postgres://medbook:medbook@localhost:15432/medbook"
npm ci && npm run db:migrate && npm run db:seed
npm run demo:offer          # tạo một đề xuất cho Nguyễn Minh An
npm start                   # http://localhost:4300, đăng nhập an@medbook.local / demo123
```

**Kiểm thử:** `npm test` (dừng `npm start` trước), `npm run test:coverage`, `npm run lint`.
