**Chưa sẵn sàng bàn giao QA để nghiệm thu US-05.** Có hai sai lệch có thể khiến bệnh nhân nhận kết quả sai ngay ở luồng thông thường: cùng một đề xuất quá hạn nhưng API trả hai thông báo khác nhau, và việc chỉ sửa giờ kết thúc vẫn cho phép đặt lịch theo đề xuất cũ.

Tôi đã review tĩnh `git diff main..HEAD -- src tests server.js package.json` và đối chiếu với các tài liệu được chỉ định. Tôi không sửa file và không chạy `npm test` vì bộ test gọi `migrateAndSeed({ reset: true })`. Kết quả 34/34 là số liệu trong báo cáo có sẵn.

### Các phát hiện

**CX-01 · Major · Đề xuất đã chuyển sang `expired` trả sai lý do từ chối**  
`src/services/offerService.js:46`, `tests/waitlist.test.js:206`

- **Tác động.** Lần đầu bệnh nhân bấm nhận một đề xuất `pending` đã quá hạn, API ghi `expired` và báo “Đề xuất đã hết hạn”. Bấm lại ngay sau đó, API báo “Đề xuất không còn hiệu lực” vì điều kiện `status !== "pending"` chạy trước. Bệnh nhân cũng nhận thông báo chung này nếu lượt quét đã xử lý trước. AC-05.6 yêu cầu báo rõ đã hết hạn. Test hiện tại chỉ kiểm lần bấm đầu.
- **Đề xuất.** Sau kiểm tra chủ sở hữu, trả 409 “Đề xuất đã hết hạn” cho trạng thái `expired`, giữ thông báo chung cho các trạng thái đóng còn lại. Thêm test gọi lại sau lần hết hạn đầu tiên và kiểm tra vẫn không có lịch.
- **Độ chắc chắn.** Đã xác minh từ code.

**CX-02 · Major · Chỉ đổi giờ kết thúc vẫn chấp nhận được đề xuất cũ**  
`src/db/migrate.js:88`, `src/services/offerService.js:57`, `tests/waitlist.test.js:355`

- **Tác động.** Với slot 09:00–09:30, nếu nhân viên chỉ đổi giờ kết thúc sang 10:00, ngày và giờ bắt đầu vẫn khớp ảnh chụp. Khi các điều kiện khác hợp lệ, API tạo lịch 09:00–10:00. Test đang đổi đồng thời cả hai đầu giờ nên không bắt được trường hợp này. Code làm đúng thiết kế ảnh chụp trong blueprint, nhưng ảnh chụp đó không đủ để thực thi câu “slot bị sửa giờ thì đề xuất không chấp nhận được” của BR-23 và AC-05.11.
- **Đề xuất.** Thống nhất phạm vi “sửa giờ” giữa AC và blueprint theo NT-VII. Để đáp ứng BR-23 như đang viết, lưu thêm giờ kết thúc lúc phát đề xuất, so cả khoảng khi chấp nhận và thêm test chỉ thay `endTime`.
- **Độ chắc chắn.** Đã xác minh từ code về hành vi. Điểm cần thống nhất là phạm vi của yêu cầu.

**CX-03 · Major · Yêu cầu đến trước hạn có thể bị tính là đến muộn**  
`src/services/offerService.js:34`, `src/services/offerService.js:41`, `src/repositories/offerRepository.js:18`

- **Tác động.** AC-05.2 lấy mốc hệ thống **nhận yêu cầu**. Trong code, truy vấn đọc sơ bộ và việc lấy kết nối đều diễn ra trước `BEGIN`, còn PostgreSQL `now()` lấy mốc bắt đầu giao dịch. Nếu API nhận yêu cầu khi còn một giây nhưng mất hai giây để có kết nối, một offer vẫn `pending` sẽ bị đổi sang `expired`. Đây là sai lệch trong xử lý yêu cầu thật, độc lập với độ chập chờn của test một giây.
- **Đề xuất.** Ghi nhận thời điểm tiếp nhận ở đầu luồng HTTP và dùng mốc thời gian thống nhất đó để so hạn. Vẫn đọc lại trạng thái dưới khóa để tôn trọng giao dịch đã thắng theo EF-9. Thêm test chủ động trì hoãn bước trước `BEGIN` trong khi offer vẫn `pending`.
- **Độ chắc chắn.** Đã xác minh từ code về mốc thời gian. Kịch bản chờ kết nối chưa được chạy lại.

**CX-04 · Major · Có thể trả 201 dù lượt chờ không chuyển sang `fulfilled`**  
`src/repositories/waitlistRepository.js:3`, `src/services/offerService.js:71`, `src/db/migrate.js:84`

- **Tác động.** `markFulfilled` chỉ cập nhật dòng còn `waiting` nhưng không trả số dòng đã đổi. Nếu offer còn `pending` và lượt chờ đã là `removed`, giao dịch vẫn chốt lịch, đóng vacancy và báo thành công. Ngoài ra, hai khóa ngoại `waitlist_entry_id` và `patient_id` độc lập. Nếu dữ liệu tạo offer ghép nhầm lượt của P2 vào offer của P1, kiểm tra chủ sở hữu vẫn cho P1 nhận và service có thể kết thúc lượt chờ của P2. Schema cho phép cả hai trạng thái đầu vào này. Chưa có bằng chứng một request bệnh nhân có thể tự tạo chúng.
- **Đề xuất.** Cập nhật lượt chờ theo cả `id`, `patient_id` và `status = 'waiting'`, dùng `RETURNING id`. Nếu không cập nhật đúng một dòng, rollback toàn bộ. Thêm test dùng fixture bất nhất và kiểm tra cả lịch, slot, offer, lượt chờ, vacancy và thông báo sau khi từ chối.
- **Độ chắc chắn.** Đã xác minh từ code về hành vi với các dữ liệu trên. Khả năng luồng nghiệp vụ tạo ra chúng là suy luận cần kiểm chứng khi tích hợp.

**CX-05 · Major · API còn một truy vấn có thể thất bại sau khi đã chốt lịch**  
`src/services/offerService.js:81`, `src/services/offerService.js:92`, `src/repositories/appointmentRepository.js:31`

- **Tác động.** Sau `commit`, service trả kết nối rồi mới đọc chi tiết lịch để dựng phản hồi. Nếu riêng truy vấn cuối lỗi, bệnh nhân nhận lỗi dù lịch đã được đặt và thông báo staff đã được ghi. Gửi lại trả 409 vì offer đã `accepted`. Đây cũng là mẫu của `bookAppointment` hiện có, nhưng việc tái dùng mẫu này mang cùng rủi ro vào API mới.
- **Đề xuất.** Cho truy vấn chi tiết dùng cùng `client`, đọc DTO trước `commit`, rồi trả DTO đã đọc sau khi commit thành công. Kiểm thử lỗi đọc chi tiết để xác nhận mọi thay đổi được rollback.
- **Độ chắc chắn.** Đã xác minh từ code về thứ tự giao dịch và hậu quả nếu truy vấn cuối lỗi.

**CX-06 · Minor · `type` sai có thể âm thầm tạo lịch trực tiếp**  
`src/services/offerService.js:24`, `tests/waitlist.test.js:342`

- **Tác động.** Cả `{"type": null}` và `{"type": ""}` đều được đổi thành `in_person`. Với offer hợp lệ, bệnh nhân nhận 201 và tiêu thụ đề xuất. Hợp đồng API-05 nêu hai giá trị hợp lệ, cho phép bỏ trường để dùng mặc định và yêu cầu 400 khi giá trị sai. Test chỉ thử `"video"`.
- **Đề xuất.** Chỉ áp dụng mặc định khi thiếu `type`. Thêm hai trường hợp trên, kiểm tra 400 và offer vẫn `pending`.
- **Độ chắc chắn.** Đã xác minh từ code.

**CX-07 · Minor · Test tranh chấp với lượt quét cho phép hết hạn sớm 15 phút**  
`tests/waitlist.test.js:54`, `tests/waitlist.test.js:300`, `tests/waitlist.test.js:305`

- **Tác động.** Fixture tạo offer còn hạn 15 phút. Câu SQL mô phỏng lượt quét chỉ kiểm `pending`, thiếu điều kiện thời gian, rồi test chấp nhận kết quả `expired`. Cả năm vòng có thể xanh dù chỉ chạy cùng một thứ tự và dù lượt quét vừa làm hết hạn một offer còn hiệu lực. Test kiểm được tính loại trừ giữa hai trạng thái, nhưng chưa chứng minh tình huống đúng hạn của EF-9.
- **Đề xuất.** Dùng điều kiện hết hạn đúng với lượt quét, kiểm riêng rằng offer còn hạn không bị đổi, rồi dùng hai kết nối và khóa có kiểm soát để kiểm tra kết quả khi mỗi bên thắng. Kiểm cả số dòng lượt quét đã đổi.
- **Độ chắc chắn.** Đã xác minh từ code.

**CX-08 · Minor · Bộ test chưa bảo vệ bốn ràng buộc duy nhất mới của T1**  
`src/db/migrate.js:109`, `tests/waitlist.test.js:54`, `tests/waitlist.test.js:275`

- **Tác động.** Các test đồng thời bắt đầu sau khi đã có một offer và tranh quyền chấp nhận hoặc đặt lịch. Không test nào thử tạo hai offer `pending` cùng slot hoặc cùng bệnh nhân, hai vacancy `open` cùng slot, hay hai lượt `waiting` cùng bệnh nhân và chuyên khoa. Nếu bỏ một trong các chỉ mục DC-1 đến DC-4, các test hiện tại vẫn có thể xanh.
- **Đề xuất.** Với từng ràng buộc, thử hai bản ghi xung đột trên DB test và kiểm chỉ một bản ghi hợp lệ được giữ lại. Kiểm thêm rằng sau khi bản ghi đầu rời trạng thái thuộc chỉ mục, việc tạo bản ghi mới thành công.
- **Độ chắc chắn.** Đã xác minh từ code.

**CX-09 · Minor · Test BR-24 kiểm nhầm phía nhận dữ liệu**  
`tests/waitlist.test.js:141`, `tests/waitlist.test.js:145`, `tests/waitlist.test.js:151`

- **Tác động.** Test bỏ qua phản hồi `accept` và kiểm nội dung thông báo dành cho **staff**. Nếu API vô tình thêm `priority: "urgent"` vào JSON trả cho **bệnh nhân**, test vẫn xanh. Response hiện tại không chứa trường này.
- **Đề xuất.** Giữ kiểm tra người nhận thông báo ở test BR-20. Với BR-24, kiểm trực tiếp dữ liệu trả cho bệnh nhân bằng fixture đã có mức `urgent`.
- **Độ chắc chắn.** Đã xác minh từ code.

### Các khía cạnh còn lại

Trong diff, **không phát hiện** SQL injection, đường bỏ qua kiểm tra vai trò hoặc chủ sở hữu offer qua dữ liệu trong body, hay trường hợp thực tế làm lộ mức ưu tiên trong DTO hiện tại. **Không phát hiện** đảo thứ tự khóa hoặc chu trình deadlock mới giữa luồng accept, đặt trực tiếp và hủy lịch trong phần code được đối chiếu. Về khả năng bảo trì, **không phát hiện** vấn đề đáng kể bổ sung về phân lớp, dependency hoặc thay đổi hợp đồng endpoint cũ.

**Kết luận.** Chưa nên bàn giao bản này cho QA với trạng thái “sẵn sàng nghiệm thu”. Ưu tiên xử lý hai trường hợp quá hạn CX-01 và CX-03, chốt cách hiểu BR-23 ở CX-02, rồi bảo đảm kết quả HTTP và trạng thái đã commit nhất quán ở CX-04 và CX-05. Các kịch bản trên đủ cụ thể để dùng trực tiếp làm ca hồi quy cho lần bàn giao kế tiếp.