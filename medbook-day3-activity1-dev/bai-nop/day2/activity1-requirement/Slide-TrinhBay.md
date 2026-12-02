# Slide trình bày Activity 1 (5 phút): MedBook, Dynamic Appointment Rescheduling & Waiting List Management

> **Cần người làm bài xác nhận trước khi trình bày.** Mọi quyết định "Human" trong package (Human Checkpoint Bước 1 đến Bước 6, câu trả lời trong Clarification Log, quyết định xử lý R-01..R-20, cột "Human quyết định" ở Bước 6) do **agent đóng vai Human (AI)** điền thay người làm bài. Các quyết định cần xác nhận nhất:
> - Q1: v1 có vế Rescheduling (staff hủy lịch bị ảnh hưởng, đưa bệnh nhân vào danh sách chờ với cờ "bị ảnh hưởng"), không làm "đổi lịch trực tiếp".
> - R-01 / BR-33: thêm chức năng mới "Hủy do bác sĩ / bệnh viện" (endpoint mới, endpoint cũ giữ nguyên).
> - R-02 / BR-34: slot đang giữ chỉ giải phóng qua "Thu hồi đề xuất".
> - R-03 / BR-35: đổi ngữ nghĩa BR-08, HT-BR-14; tạo đề xuất là giao dịch tách, lỗi không hoàn tác thao tác gốc.
> - R-04 / BR-23, BR-41: đề xuất quá hạn xử lý chậm nhất 1 phút, không phụ thuộc truy cập.
> - R-08, R-12, R-16, R-18: chấp nhận rủi ro cho v1.
> - Bước 6: nâng US-04, US-08, US-09, US-18 từ Should lên Must (MVP 13 story).

---

## 1. Business Problem

- **Business Goal:** tự động xác định bệnh nhân phù hợp; đề xuất khung giờ phù hợp; giảm thời gian điều phối; tăng tỷ lệ sử dụng lịch khám; cải thiện trải nghiệm bệnh nhân.
- **2 pain point quan trọng nhất:**
  1. Slot trống bị bỏ trong khi bệnh nhân vẫn phải chờ lâu (hủy lịch, bác sĩ đổi lịch, bệnh viện điều chỉnh kế hoạch).
  2. Nhân viên điều phối thủ công: rà danh sách chờ nằm ngoài hệ thống, gọi từng người, tự đặt lại lịch; chậm và dễ sai.
- **Stakeholder chính:** bệnh nhân trong danh sách chờ và bệnh nhân có lịch bị ảnh hưởng; Medical Staff (vai trò `staff`); bác sĩ / hội đồng chuyên môn (quyết định mức ưu tiên y tế, không đăng nhập); Business Owner; IT.

## 2. Requirement Clarification

- **3 câu hỏi làm rõ quan trọng nhất:**
  1. **Q1** "Rescheduling" gồm những gì? Quyết định phạm vi toàn bộ story. Trả lời: v1 lấp slot trống từ danh sách chờ và xử lý bệnh nhân bị ảnh hưởng qua danh sách chờ với cờ "bị ảnh hưởng"; không làm đổi lịch trực tiếp.
  2. **Q4 / Q5** Thứ tự ưu tiên và định nghĩa mức ưu tiên y tế? Quyết định ai được mời trước, ảnh hưởng công bằng. Tạm: mức ưu tiên (3 mức) → cờ "bị ảnh hưởng" → đúng bác sĩ → thời điểm vào danh sách.
  3. **Q14** Trong lúc chờ phản hồi, slot có bị người khác đặt không? Trả lời: không, slot được giữ chỗ (`booked`, chưa có lịch hẹn) trong giao dịch có khóa dòng.
- **Còn lại:** 49 câu còn hiệu lực, 44 Answered. **Assumed:** Q4, Q5 (bác sĩ / hội đồng chuyên môn), Q13 hạn 30 phút, Q15 ngưỡng 3 giờ (Business Owner, nhân viên điều phối). **Open:** Q27 chỉ số thành công (chưa có số liệu nền).

## 3. Requirement Package

- **3 user story ưu tiên nhất:**
  - **US-05** Hệ thống tự chọn bệnh nhân phù hợp nhất và gửi đề xuất khi có slot trống.
  - **US-11** Bệnh nhân chấp nhận đề xuất trong thời hạn và chọn hình thức khám.
  - **US-06** Hệ thống tự mời người kế tiếp khi người được mời từ chối hoặc hết hạn.
- **AC minh họa (US-05, AC-05.1 Happy Path):**
  - *Given* slot S của bác sĩ A (Tim mạch) có lịch của P0, giờ bắt đầu còn ít nhất 3 giờ; P1 là mục chờ phù hợp duy nhất (đúng chuyên khoa, khoảng ngày, không trùng giờ, không giữ đề xuất khác).
  - *When* P0 hủy lịch.
  - *Then* tạo đúng 1 đề xuất "đang chờ" cho P1, hạn = lúc tạo + 30 phút; S `booked` không có lịch hẹn, staff thấy nhãn "đang giữ cho đề xuất"; P1 thấy bác sĩ, phòng, ngày giờ, hạn, lựa chọn hình thức khám, không thấy mức ưu tiên hay vị trí (API cũng không trả các trường này).

## 4. Requirement Review (20 vấn đề: 7 High, 12 Medium, 1 Low sau Human review)

| Gap (AI phát hiện) | Cách nhóm xử lý |
|---|---|
| **R-01** Hủy lịch do bác sĩ đổi lịch làm slot về `available` và lập tức mời bệnh nhân khác vào chính giờ bác sĩ không làm việc. | Sửa ngay: thêm chức năng "Hủy do bác sĩ / bệnh viện" (BR-33): hủy lịch, chuyển slot sang chặn giờ, gắn cờ "bị ảnh hưởng" trong một giao dịch; AC-09.1..09.5. |
| **R-02** Slot giữ chỗ trùng hình dạng dữ liệu với chặn giờ; `PUT /slots/:id` cũ cho mở lại / đổi giờ, gây đề xuất thứ hai hoặc lệch giờ. | Sửa ngay (BR-34): slot đang giữ chỉ giải phóng qua Thu hồi; giao diện ẩn sửa / chặn / mở; endpoint cũ không đổi nên có kiểm tra bù lúc chấp nhận. |
| **R-04** Hết hạn "xử lý khi có truy cập" khiến slot có thể bị giữ vô hạn. | Sửa yêu cầu (BR-23): xử lý chậm nhất 1 phút sau hạn, không phụ thuộc truy cập; cơ chế (bộ hẹn giờ trong tiến trình, không thêm dependency) chuyển Activity 2, ghi ADR. |

## 5. Prioritized Backlog

- **Must Have cho MVP (13):** US-01, US-02, US-04, US-05, US-06, US-07, US-08, US-09, US-10, US-11, US-12, US-17, US-18. (Should: US-03; Could: US-13, US-14, US-19; Won't: US-15, US-16.)
- **Quyết định Human khác AI:** **US-08 Thu hồi đề xuất: AI đề xuất Should, Human chọn Must.** Lý do: sau R-02, Thu hồi là cách duy nhất giải phóng slot đang giữ; không có thì khi bác sĩ nghỉ đột xuất slot bị giữ tới khoảng 155 phút và bệnh nhân vẫn chấp nhận được giờ bác sĩ không làm việc. (Tổng cộng 4 story khác AI: US-04, US-08, US-09, US-18, đều lên Must.)

## Thảo luận

1. **AI hỗ trợ tốt nhất ở bước nào?** Bước 2 (đặt câu hỏi làm rõ) và Bước 5 (review, gap analysis). AI đối chiếu nhanh và có hệ thống package với hệ thống thật (HT-BR, HT-GAP, 8 nguyên tắc), tìm ra 20 vấn đề như R-01, R-02 mà người viết requirement dễ bỏ sót vì chúng nằm ở chỗ giao giữa luồng cũ và luồng mới.
2. **Bước nào Human phải quyết định?** Trả lời câu hỏi làm rõ (phạm vi Q1, thứ tự và mức ưu tiên y tế Q4 / Q5 do bác sĩ chịu trách nhiệm), chọn cách xử lý từng gap (sửa, chuyển thiết kế hay chấp nhận rủi ro như R-08 xác thực demo) và chốt MoSCoW (Bước 6). Đây là quyết định giá trị nghiệp vụ, công bằng và rủi ro, AI chỉ đề xuất.
