# Quy trình làm Activity 1: AI-Assisted Development

Tài liệu này ghi lại cách nhóm làm việc với AI để tạo Development Package: công cụ đã dùng, AI làm gì, con người kiểm soát ở đâu. Các tài liệu nộp trong `activity1-development/` chỉ chứa kết quả; phần quá trình nằm ở đây.

## 1. Công cụ

| Vai trò | Công cụ | Dùng ở bước |
| --- | --- | --- |
| AI Developer (viết code, test, tài liệu; review vòng 1 và vòng 3) | Claude Code | Bước 0 đến 5 |
| AI Reviewer độc lập (review vòng 2, chỉ đọc) | Codex CLI, model `gpt-6.2-astra`, reasoning effort `high`, sandbox chỉ đọc | Bước 4 |
| Kiểm thử | `node:test`, PostgreSQL 16 (Docker), độ phủ có sẵn của Node | Bước 3 |
| Lint | ESLint 8 theo `.eslintrc.json` của dự án | Bước 2 đến 5 |

Lệnh chạy review vòng 2:

```bash
codex exec -m gpt-6.2-astra -c model_reasoning_effort=high -s read-only -o codex-review-output.md - < prompt.md
```

Prompt vòng 2 gồm: vai trò reviewer, phạm vi diff, danh sách tài liệu đối chiếu, 6 khía cạnh review của workbook, và yêu cầu "không sửa file, không lặp lại RV-01 đến RV-08". Nguyên văn kết quả: `review-vong2-nguyen-van.md`.

## 2. Human Checkpoint từng bước

| Bước | AI đề xuất | Human kiểm tra và quyết định |
| --- | --- | --- |
| 0. Task Planning | Phân rã 10 task theo thành phần của Blueprint; đề xuất T5 | Chọn T5 thay vì T4 (T4 độ phức tạp cao, vượt thời lượng). Ở vòng hoàn thiện, mở rộng sang phần tối thiểu của T7, T9 vì chỉ có API-05 thì bệnh nhân không biết mình có đề xuất, và chức năng chỉ thử được bằng `curl` |
| 1. Development Context | Trích US, AC, BR, file liên quan; đề xuất câu chữ lỗi | Xác nhận câu chữ lỗi (Q-T1), rút gọn nội dung thông báo staff (Q-T4); ở vòng hoàn thiện chốt lại thứ tự kiểm tra (Q-T2) cho khớp với code và AC-05.4 |
| 2. Coding | Viết migration, repository, service, route | Phát hiện CRLF bị đổi thành LF làm diff phình to; chạy test tuần tự thay vì nới lỏng test; đổi cổng CSDL vì Windows giữ chỗ cổng 55432 |
| 3. Unit Testing | Sinh test từ AC, mutation thủ công | Chỉ dùng mock ở những chỗ test qua HTTP không chạm tới (lỗi `23505`, lỗi sau ghi, thứ tự commit / rollback). Không mock CSDL trong test tích hợp, vì giá trị của task nằm ở khóa dòng và chỉ mục duy nhất |
| 4. Code Review | Vòng 1 thử động; vòng 2 do một AI khác đọc tĩnh; vòng 3 đối chiếu tài liệu với code cuối | Từ chối RV-03 (giữ đúng AC-05.4); xếp RV-04 vào TECH DEBT thay vì sửa endpoint cũ; không chấp nhận nguyên văn mức Major của CX-03; quyết định sửa RV-06 chỉ trong phạm vi API mới để không phá 16 endpoint cũ |
| 5. Quality Gate | Tổng hợp bằng chứng, đề xuất PASS | Kiểm lại từng tiêu chí với bằng chứng. Ở vòng hoàn thiện phát hiện quality gate từng ghi "11/11 AC đạt" trong khi AC-05.10 chưa đạt với body không phải JSON; sửa code rồi mới giữ kết luận PASS |

## 3. AI làm tốt gì, con người phải điều chỉnh gì

| AI làm tốt | AI làm sai, con người phải sửa | Quyết định chỉ con người làm được |
| --- | --- | --- |
| Phân rã task bám Blueprint; dựng giao dịch đúng thứ tự khóa; sinh test có mã AC; mutation thủ công; tìm ra RV-01 bằng cách thử server thật | Đổi CRLF thành LF làm hỏng diff; viết sai đột biến M4 lần đầu; bộ test đầu không bắt được RV-01; test AC-10.7 ban đầu mô phỏng lượt quét sai điều kiện (CX-07); đổi âm thầm `type: null` (CX-06) | Chọn task và phạm vi; câu chữ lỗi; từ chối RV-03; xếp TECH DEBT; thêm cột `slot_end` lệch so với Blueprint (Q-T6); hạ mức CX-03 |
| AI thứ hai (review độc lập) phát hiện lỗi logic nghiệp vụ và lỗ hổng bộ test mà AI đầu bỏ sót, đáng chú ý nhất là CX-02 nằm ngay trong Blueprint | Thứ tự kiểm tra trong code lệch với Development Context; tài liệu dự án chưa cập nhật; quality gate kết luận đạt khi bằng chứng chưa đủ (đều phát hiện ở vòng 3) | Đặt mình vào vị trí bệnh nhân: bệnh nhân phải thấy được đề xuất và nhận được trên giao diện, không thể chỉ có API |

## 4. Bài học

- Review động và review tĩnh bổ sung cho nhau: vòng 1 bắt được lỗi chỉ lộ ra khi chạy thật, vòng 2 bắt được lỗi logic và lỗi của chính bộ test.
- Một bản review cuối đối chiếu tài liệu với code là cần thiết: sau nhiều vòng sửa, tài liệu dễ lệch khỏi code (thứ tự kiểm tra, cột `end_time`, số dòng trích dẫn).
- Quality gate phải dựa trên bằng chứng chạy được, không dựa trên số AC "có test".
