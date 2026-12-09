# Output 5: MoSCoW Prioritization

Mức áp dụng là cột **Human quyết định**; chỗ khác với AI được in đậm.

> Các quyết định chốt ở mức workshop. Chưa có stakeholder bệnh viện thật xác nhận.

| ID | User Story (rút gọn) | AI đề xuất | Human quyết định | Lý do | Ghi chú (phụ thuộc, tận dụng, độ phức tạp ước tính) |
| --- | --- | --- | --- | --- | --- |
| US-09 | Tự xác định ứng viên và gửi đề xuất | Must | Must | Lõi của BG-1, BG-2; thiếu thì không có tính năng | Cần US-11. Gắn vào luồng hủy lịch (HT-API-16) và mở lại slot (HT-API-11). Cao |
| US-04 | Nhận đề xuất | Must | Must | Bệnh nhân phải biết mới phản hồi được | Cần US-09. Hệ thống chưa có thông báo. Trung bình |
| US-05 | Chấp nhận đề xuất | Must | Must | Bước tạo giá trị: slot được lấp (BG-4) | Cần US-04. Theo cơ chế đặt lịch có khóa sẵn (HT-BR-07). Cao |
| US-06 | Từ chối đề xuất | Must | Must | [YC] nêu rõ; giải phóng slot sớm | Cần US-04. Thấp |
| US-10 | Tự chuyển người kế tiếp | Must | Must | [YC] nêu rõ; thiếu thì nhân viên lại gọi điện (BG-3) | Cần US-09. Chưa có tác vụ nền để xử lý hết hạn. Cao |
| US-11 | Nhân viên thêm bệnh nhân vào danh sách chờ | Must | Must | Không có dữ liệu chờ thì US-09 không chạy | Theo Q-08. Trung bình |
| US-13 | Theo dõi danh sách chờ và tiến trình | Should | **Must** | Giữ giám sát của con người | Human nâng: hệ thống tự chọn và không cần duyệt trước (Q-21) nên phải có giám sát. Trung bình |
| US-14 | Báo khi hết ứng viên | Should | Should | Tránh slot bị bỏ quên | Cần US-10, Q-20. Thấp |
| US-07 | Báo khi đề xuất hết hiệu lực | Should | Should | [YC] yêu cầu thông báo đầy đủ | Cần US-04. Thấp |
| US-12 | Cập nhật mức ưu tiên | Should | Should | Tình trạng thay đổi khi chờ; MVP vẫn gán được lúc thêm | Cần US-11, Q-02. Thấp |
| US-01 | Bệnh nhân tự đăng ký chờ | Should | Should | Tăng trải nghiệm; US-11 đã đủ cho luồng chính | Làm sau MVP theo Q-08. Trung bình |
| US-03 | Rời danh sách chờ | Should | Should | Giảm đề xuất lãng phí | Cần US-01 hoặc US-11. Thấp |
| US-02 | Xem trạng thái lượt chờ | Could | Could | Có ích, không ảnh hưởng luồng chính | Q-22. Thấp |
| US-15 | Xem kết quả lấp slot | Could | Could | Cần để đo thành công, nhưng chưa có ngưỡng | Q-23. Trung bình |
| US-18 | Điều chỉnh X | Could | **Won't** | X có thể đặt cố định lúc đầu | Human hạ: không thêm vai trò Admin (Q-24), X đặt qua cấu hình triển khai. Thấp |
| US-08 | Bệnh nhân chuyển sang slot sớm hơn | Won't | Won't | Mâu thuẫn BR-E06, ngoài phạm vi MVP (Q-16) | Q-15, Q-16. Cao |
| US-16 | Nhân viên đổi lịch | Won't | Won't | [YC] không yêu cầu; hệ thống chưa có | Đã chốt theo Q-16, cần báo lãnh đạo vì có trong tên chức năng. Cao |
| US-17 | Thông báo cho bác sĩ | Won't | Won't | Bác sĩ không đăng nhập, chưa có kênh | Nhân viên báo bác sĩ ngoài hệ thống (Q-18). Trung bình |

**AI đề xuất:** 6 Must, 6 Should, 3 Could, 3 Won't. **Human quyết định:** 7 Must, 5 Should, 2 Could, 4 Won't (Current Release).

## MVP đã chốt

US-11 → US-09 → US-04 → US-05 / US-06 → US-10, kèm US-13 để nhân viên giám sát. Bảy story Must này đi trọn từ "có người chờ" đến "slot được lấp hoặc hết ứng viên".

## Quyết định Human ở các trường hợp cần xem xét

1. **US-13: Should → Must.** Hệ thống tự chọn bệnh nhân mà không duyệt trước, nên giám sát là điều kiện an toàn.
2. **US-18: Could → Won't.** Không thêm vai trò Admin; X đặt qua cấu hình triển khai là đủ.
3. **US-17: giữ Won't.** Bác sĩ không đăng nhập; nhân viên tiếp tục báo. Chấp nhận BR-E04 chưa được hệ thống đáp ứng.
4. **US-16, US-08: giữ Won't.** Phiên bản đầu không đổi lịch hẹn đã có; phải nói rõ với stakeholder.
5. **US-11 vào MVP, US-01 làm sau.** Nhân viên gán được mức ưu tiên ngay lúc thêm.
6. **US-12: giữ Should.** MVP gán mức lúc thêm; làm ngay sau MVP.

## Câu hỏi thảo luận

| Câu hỏi | Trả lời |
| --- | --- |
| AI và Human có chọn khác nhau không? | Có, 2/18 story: US-13 (Should → Must), US-18 (Could → Won't) |
| Nguyên nhân khác biệt? | AI xét luồng có chạy được không; quyết định cuối xét thêm trách nhiệm an toàn người bệnh (US-13) và việc giữ 2 vai trò (US-18) |
| Quyết định nào phụ thuộc giá trị nghiệp vụ mà AI khó tự xác định? | Mức giám sát (US-13), tầm quan trọng của đổi lịch (US-16), thông báo bác sĩ (US-17) |
| Story nào AI đánh giá cao nhưng chưa nên triển khai? | Không có trong nhóm Must. US-18 được AI xếp Could nhưng chưa nên làm |

## Human checkpoint

- [x] Đã điền đủ cột Human quyết định
- [x] Đã ghi chỗ khác với AI và lý do: US-13, US-18
