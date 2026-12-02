# Nội dung trình bày Activity 1 (5 phút)

Theo mục Deliverables của WB-3 Activity 1. Các quyết định AI đề xuất trong Development Package đã được nhóm xác nhận.

## 1. Task thực hiện

- Feature được phân rã thành **8 coding task** theo lát dọc: CT-01 Danh sách chờ, **CT-02 Tự động đề xuất khi slot trống**, CT-03 Phản hồi đề xuất, CT-04 Hết hạn, CT-05 Giám sát và slot đang giữ, CT-06 Hủy do bác sĩ, CT-07 Mục chờ nâng cao, CT-08 Kết quả lần trống.
- Nhóm chọn **CT-02** (US-05, giá trị cốt lõi và rủi ro kỹ thuật cao nhất), kèm phần tối thiểu của CT-01, 03, 04, 05 để chạy được luồng đầu cuối.

## 2. Implementation Summary

- **Mới:** 3 repository (`vacancy`, `waitlist`, `offer`), 2 service (`offerService` là Offer Engine, `waitlistService`), 2 route (6 endpoint), `worker.js` (vòng xử lý 10 giây), `featureErrorHandler`, view `waitlist.js`; 4 bảng mới.
- **Sửa:** `cancelAppointment` (+4 dòng ghi "lần trống"), `slotService` (giao dịch, BR-34), seed, migrate, UI staff / bệnh nhân.
- **Giữ nguyên:** 16 endpoint cũ, 14 test cũ, dependencies, `docker-compose.yml`.

## 3. Verification

- Unit test: **40/40 pass** (26 test mới, có 6 test đồng thời), coverage dòng 91%.
- Code review AI (agent độc lập): **12 issue**, 4 Major. Hai lỗi thật mà test không bắt được:
  - **CR-01:** đổi giờ slot đang giữ làm slot kẹt `booked` vĩnh viễn.
  - **CR-02:** "Chặn giờ" slot đang giữ bị hoàn tác khi lần trống kết thúc.
  - Cả hai đã sửa và có test chứng minh.

## 4. Human–AI Collaboration

- **AI làm tốt:** sinh nhanh migration, repository, service đúng phân lớp; viết test đồng thời; review tìm ra lỗi nhánh mà test bỏ sót.
- **Human phải điều chỉnh / quyết định:**
  - AI làm hỏng xuống dòng CRLF của file gốc.
  - AI để service gọi service (vi phạm nguyên tắc III).
  - AI gắn nhầm mã AC cho một test.
  - Chọn phạm vi task.
  - Quyết định Accept / Defer từng issue review; giữ thông báo lỗi theo BR-37 khi tài liệu mâu thuẫn (CR-03).

## 5. Quality Gate Decision

- AI đánh giá **6/6 tiêu chí Đạt** và đề xuất **PASS – Ready for QA**.
- Điều kiện: chạy lại `npm ci && npm test && npm run lint` trên máy thật, vì sandbox không có npm nên test chạy bằng shim.
- Quyết định cuối của nhóm: **PASS – Ready for QA**, có điều kiện chạy lại test và lint trên máy thật.
