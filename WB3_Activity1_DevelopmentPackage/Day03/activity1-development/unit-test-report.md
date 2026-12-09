# Unit Test Report: T5 Bệnh nhân chấp nhận đề xuất

**Bước 3: Unit Testing.** Test viết từ AC, không suy ra từ code (NT-VIII). Hai lớp test:
- **Test tích hợp** qua HTTP (`node:test`, `fetch`) trên PostgreSQL thật, cùng phong cách `tests/api.test.js`. Đây là lớp chính, vì giá trị của task nằm ở giao dịch, khóa dòng và chỉ mục duy nhất.
- **Test đơn vị có mock** cho những nhánh không chạm tới được qua HTTP: lỗi `23505`, thứ tự `commit` / `rollback`, lỗi ở bước đọc lịch, thứ tự kiểm tra đầu vào, bộ xử lý lỗi.

## 1. Thành phần của Unit Test Package

| Thành phần | Nội dung | Vị trí |
| --- | --- | --- |
| Test case | Kịch bản, AC / BR, kết quả mong đợi, dữ liệu | Mục 3 |
| Mã nguồn test | `node:test` (framework có sẵn của dự án, không thêm thư viện) | `tests/waitlist.test.js` (36 test tích hợp), `tests/waitlist.unit.test.js` (18 test đơn vị) |
| Dữ liệu test | Dữ liệu mẫu, dữ liệu dựng riêng cho từng test, mock | Mục 5 |
| Kết quả chạy | 68 / 68 đạt | Mục 2 |
| Báo cáo độ phủ | Dòng, nhánh, hàm theo từng file | Mục 6 |
| Kiểm chứng chất lượng test | Mutation thủ công | Mục 7 |

## 2. Kết quả

| Bộ test | Loại | Số test | Đạt | Không đạt |
| --- | --- | ---: | ---: | ---: |
| `tests/api.test.js` (14 test cũ, không sửa) | Hồi quy 16 API cũ | 14 | 14 | 0 |
| `tests/waitlist.test.js` (mới) | Tích hợp: HTTP thật, CSDL thật | 36 | 36 | 0 |
| `tests/waitlist.unit.test.js` (mới) | Đơn vị: pool, repository, response là mock | 18 | 18 | 0 |
| **Tổng** | | **68** | **68** | **0** |

Lệnh chạy (với `DATABASE_URL` trỏ tới CSDL kiểm thử riêng, ví dụ `postgres://medbook:medbook@localhost:15432/medbook`):

```bash
npm test                 # toàn bộ 68 test
npm run test:coverage    # kèm báo cáo độ phủ (Node 22.5 trở lên)
npm run lint             # ESLint theo .eslintrc.json của dự án
```

- Chạy lặp **3 lần** liên tiếp: lần nào cũng 68/68. Không có test chập chờn.
- `npm run lint`: 0 lỗi.
- Diễn biến số test: 34 sau review vòng 1, 39 sau review vòng 2, 68 sau khi hoàn thiện (thêm 11 test tích hợp và 18 test đơn vị).

## 3. Các scenario đã kiểm thử

### 3.1 Test tích hợp theo AC (bản đầu)

| # | Scenario | AC / BR | Expected behavior | Test data / precondition |
| --- | --- | --- | --- | --- |
| 1 | Chấp nhận hợp lệ, chọn `online` | AC-05.1, BR-E08, BR-27, BR-28 | 201; lịch `booked`, `online`; slot `booked`; đúng 1 lịch hoạt động; offer `accepted`; lượt chờ `fulfilled`; vacancy `filled`; có trong "Lịch của tôi"; response không có `priority`/`urgent` (BR-24, CX-09); gửi lại thì 409 "Đề xuất không còn hiệu lực" | Slot 2099-05-10 09:00 bác sĩ 1; đề xuất cho An, hạn 15 phút |
| 2 | Không gửi `type` | AC-05.1, BR-27 | 201, `in_person` | Như #1 |
| 3 | Thông báo staff | AC-05.1, BR-20, BR-24 | Đúng 1 thông báo `staff`, kind `offer_accepted`, không chứa mức ưu tiên | Lượt chờ mức `urgent` |
| 4 | Còn 1 giây tới hạn | AC-05.2 | 201 | `expires_at = now() + 1s` |
| 5 | Có lịch khác không trùng giờ | AC-05.3, BR-19 | 201; lịch cũ vẫn `booked` | An có lịch 14:00 bác sĩ 2 |
| 6 | Bệnh nhân khác chấp nhận hộ | AC-05.4, BR-E09 | 403 "Không đủ quyền"; offer `pending`; slot `available` | Linh gọi offer của An |
| 7 | Staff gọi API của bệnh nhân | AC-05.4 | 403 | User 2 |
| 8 | Đề xuất đã từ chối | AC-05.5 | 409 "Đề xuất không còn hiệu lực"; không có lịch | offer `declined` |
| 9 | Đề xuất quá hạn | AC-05.6, BR-04, EF-4 | 409 "Đề xuất đã hết hạn"; offer → `expired`; slot vẫn `available`; bấm lại vẫn báo "đã hết hạn" (CX-01) | `expires_at = now() - 1 phút` |
| 10 | Slot đã có lịch của người khác | AC-05.7, BR-E03 | 409 "Khung giờ không còn trống"; lịch Linh giữ nguyên; offer `pending` | Linh có lịch ở S |
| 11 | Slot bị staff chặn giờ | AC-05.7 | 409 "Khung giờ không còn trống" | `PUT /api/slots/:id {status: booked}` |
| 12 | Có lịch trùng giờ | AC-05.8, BR-17, BR-E02 | 409 "Bạn đã có lịch trùng giờ"; lịch vừa đặt giữ nguyên | An tự đặt 09:15-09:45 bác sĩ 2 |
| 13 | Biên: lịch liền kề 08:30-09:00 | AC-05.8 (Q-T5) | 201, không bị coi là trùng | |
| 14 | **Đồng thời**: chấp nhận 2 lần cùng lúc | AC-05.9 | Kết quả [201, 409]; đúng 1 lịch hoạt động | `Promise.all` |
| 15 | **Đồng thời**: chấp nhận cùng lúc với đặt trực tiếp | AC-05.9, HT-BR-08 | Kết quả [201, 409]; không có 5xx; đúng 1 lịch hoạt động | An nhận đề xuất, Linh `POST /api/appointments` |
| 16 | **Đồng thời**: chấp nhận đúng lúc chạm hạn, chạy cùng lượt quét (5 vòng) | AC-10.7, DC-6, EF-9 | Mỗi vòng chỉ 1 trong 2 kết quả: (201, `accepted`, 1 lịch, lượt quét đổi 0 dòng) hoặc (409 "đã hết hạn", `expired`, 0 lịch) | Đề xuất hạn 150 ms; sau 140 ms bắn đồng thời accept và câu lệnh quét **có điều kiện `expires_at <= now()`** (viết lại theo CX-07) |
| 17 | Mã đề xuất sai định dạng | AC-05.10 | 400 "Mã đề xuất không hợp lệ" cho `abc`, `0`, `-5`, `1.5`, `12abc`, `99999999999`; offer giữ nguyên | |
| 18 | Mã đề xuất không tồn tại | AC-05.10 | 404 "Không tìm thấy đề xuất" | id 999999 |
| 19 | `type` không hợp lệ | AC-05.10, BR-27 | 400 "Hình thức khám không hợp lệ"; không đổi dữ liệu | `type`: `"video"`, `null`, `""` (CX-06) |
| 20 | Staff sửa giờ slot | AC-05.11, BR-23 | 409 "Khung giờ đã thay đổi" | `PUT /api/slots/:id {startTime: 10:00}` |

### 3.2 Test tích hợp bổ sung sau code review

| # | Scenario | AC / BR | Expected behavior | Nguồn |
| --- | --- | --- | --- | --- |
| 21 | Đề xuất đã bị lượt quét đánh dấu `expired` trước khi bấm | AC-05.6 | 409 "Đề xuất đã hết hạn" (không phải câu chung) | CX-01 |
| 22 | Lượt quét chạy trên đề xuất còn hạn | AC-10.7 | Lượt quét đổi 0 dòng; bệnh nhân vẫn nhận được (201) | CX-07 |
| 23 | Staff **chỉ** đổi giờ kết thúc | AC-05.11, BR-23 | 409 "Khung giờ đã thay đổi" | CX-02 |
| 24 | Lượt chờ đã `removed`, hoặc thuộc bệnh nhân khác | BR-28 | 409 "Đề xuất không còn hiệu lực"; offer `pending`, slot `available`, vacancy `open`, không có lịch, không có thông báo | CX-04 |
| 25 | Chỉ mục duy nhất DC-1 → DC-4 | NT-V | Bản ghi trùng bị DB từ chối (`23505`); sau khi bản ghi cũ rời trạng thái thì tạo lại được | CX-08 |
| 17+ | Id `99999999999` | AC-05.10 | 400 thay vì 500 lộ lỗi PostgreSQL | RV-01 |

**Chứng minh test bổ sung có giá trị.** Chạy `tests/waitlist.test.js` trên code service và repository **trước khi sửa**: 5 test fail (CX-01 ×2, CX-02, CX-04, CX-06). Sau khi sửa: toàn bộ pass.


### 3.3 Test tích hợp bổ sung khi hoàn thiện

| # | Scenario | AC / BR | Expected behavior | Test data / precondition |
| --- | --- | --- | --- | --- |
| 26 | Người khác gửi kèm hình thức khám sai | AC-05.4, Q-T2 | 403 "Không đủ quyền", không phải 400; offer `pending` | Linh gọi offer của An với `type: "video"` |
| 27 | Body không phải JSON | AC-05.10, Q-T9 | 400 "Dữ liệu gửi lên không hợp lệ"; không chứa `token`, `JSON`, `position`; offer `pending`, slot `available` | Body `{not json` |
| 28 | Endpoint cũ nhận body hỏng | NT-I | Vẫn báo lỗi theo handler chung như trước, không bị bộ xử lý lỗi mới thay đổi | `POST /api/appointments` body `{not json` |
| 29 | Lịch trả về khớp "Lịch của tôi" | AC-05.1, CX-05 | Dòng trả về từ API-05 giống hệt dòng tương ứng trong `GET /api/my-appointments` | `type: "online"` |
| 30 | Xem đề xuất đang chờ | AC-04.1 | 200; đủ bác sĩ, phòng, ngày, giờ bắt đầu, giờ kết thúc, `expiresAt` | Đề xuất cho An |
| 31 | API-04 không lộ dữ liệu nhạy cảm | AC-04.2, BR-24 | Không có `priority`, `rank`, `position`, mã lượt chờ, mã vacancy, mã bệnh nhân; không xuất hiện `urgent`, `high`, `normal` | Lượt chờ mức `urgent` |
| 32 | Chỉ thấy đề xuất của mình | AC-04.3, BR-E09 | Linh nhận danh sách rỗng; staff nhận 403 | Đề xuất của An |
| 33 | Đề xuất quá hạn chưa được quét | AC-04.4 (b), AC-05.6, Q-T10 | API-04 trả `expired`; CSDL vẫn `pending` | `expires_at = now() - 1 phút` |
| 34 | Sau khi nhận | AC-04.4 (c), AC-05.1 | API-04 trả `accepted` kèm `appointmentId` đúng lịch vừa tạo | |
| 35 | Lệnh demo | task-plan A-1 | `createDemoOffer` tạo đề xuất nhận được qua API-05 (201); gọi lần hai khi đã có đề xuất chờ thì báo lỗi, không chèn trùng | Bệnh nhân An, hạn 15 phút |
| 36 | Chưa có đề xuất nào | AC-04.4 (a) | API-04 trả 200 với `data: []` | Bệnh nhân An, chưa có đề xuất |

### 3.4 Test đơn vị có mock

| # | Scenario | AC / BR | Mock | Expected behavior |
| --- | --- | --- | --- | --- |
| U1 | Mã đề xuất sai (8 giá trị, kể cả rỗng, khoảng trắng, vượt `integer`) | AC-05.10 | Repository, pool | 400; không gọi CSDL, không mở giao dịch |
| U2 | Đề xuất không tồn tại | AC-05.10 | `offerRepository.findById` trả `null` | 404; không mở giao dịch |
| U3 | Không phải chủ, gửi kèm hình thức sai | AC-05.4, Q-T2 | Như trên | 403; không mở giao dịch |
| U4 | Hình thức khám `null`, `""`, `"video"`, `"IN_PERSON"`; thiếu trường | BR-27 | Như trên | 400 sau khi đã xác nhận chủ; thiếu trường thì `in_person` |
| U5 | Nhận thành công | AC-05.1, DC-7, CX-05 | Toàn bộ repository, `pool.getClient`, client giả | Khóa đúng thứ tự vacancy → offer → slot; trình tự `begin`, tạo lịch, đọc lịch **trong** giao dịch, `commit`, `release` |
| U6 | Nội dung thông báo staff | BR-20, BR-24 | `notificationRepository.create` | Người nhận `staff`, kind `offer_accepted`, không chứa mức ưu tiên |
| U7 | Quá hạn | AC-05.6, RV-02 | `offerRepository.findForUpdate` trả `expired: true` | 409; `begin`, `commit`, `release`; không `rollback` sau `commit`; không tạo lịch |
| U8 | Slot không còn trống | AC-05.7 | Slot `booked` | 409; `rollback`; không tạo lịch |
| U9 | Chỉ đổi giờ kết thúc | AC-05.11, BR-23 | Slot `end_time` khác ảnh chụp | 409 "Khung giờ đã thay đổi" |
| U10 | Trùng giờ | AC-05.8 | `hasOverlappingActive` trả `true` | 409; không đổi slot; `rollback` |
| U11 | Lượt chờ không còn `waiting` | BR-28, CX-04 | `markFulfilled` trả `null` | 409; `rollback` cả lịch vừa tạo; không ghi thông báo |
| U12 | Vi phạm chỉ mục duy nhất | RV-07, DC-5 | `appointmentRepository.create` ném lỗi `23505` | 409 "Khung giờ không còn trống", không lộ tên ràng buộc; `rollback` |
| U13 | Lỗi khi đọc lịch sau khi ghi | CX-05 | `findDetailedById` ném lỗi | `rollback`; không có lịch nào được commit |
| U14 | Lỗi nghiệp vụ tới handler | AC-05.10 | Express `res`, `console.error` | Giữ mã và thông báo; không ghi log |
| U15 | Body JSON hỏng tới handler | AC-05.10 | Lỗi giống hệt `body-parser` (`entity.parse.failed`, `status` 400, `expose` true) | 400 "Dữ liệu gửi lên không hợp lệ", không trả thông báo gốc |
| U16 | Lỗi `23505` tới handler | AC-05.9 | Như trên | 409, không lộ tên ràng buộc |
| U17 | Lỗi hệ thống tới handler | AC-05.10 | Như trên | 500 "Lỗi hệ thống, vui lòng thử lại"; chi tiết chỉ ghi log |
| U18 | `httpError` | AC-05.10 | | Có `statusCode`, `isAppError = true` |

## 4. Độ bao phủ AC và BR

| AC | Test | | BR | Test |
| --- | --- | --- | --- | --- |
| AC-05.1 | #1, #2, #3, #29, #34, U5 | | BR-04 | #4, #9, U7 |
| AC-05.2 | #4 | | BR-06, BR-E03 | #10, #11, #14, #15, U8, U12 |
| AC-05.3 | #5 | | BR-15 | #6, #9 (slot vẫn `available` khi chưa nhận) |
| AC-05.4 | #6, #7, #26, U3 | | BR-17, BR-E02 | #12, #13, U10 |
| AC-05.5 | #8 | | BR-19 | #5 |
| AC-05.6 | #9, #21, #33, U7 | | BR-20 | #3, U6 |
| AC-05.7 | #10, #11, U8 | | BR-23 | #20, #23, U9 |
| AC-05.8 | #12, #13, U10 | | BR-24 | #1, #3, #31, U6 |
| AC-05.9 | #14, #15, U12, U16 | | BR-27 | #1, #2, #19, U4 |
| AC-05.10 | #17, #18, #19, #27, U1, U2, U14 đến U18 | | BR-28 | #1, #24, U11 |
| AC-05.11 | #20, #23, U9 | | BR-E09 | #6, #32 |
| AC-10.7 | #16, #22 | | DC-1 đến DC-4 | #25 |
| AC-04.1 → AC-04.4 (US-04) | #30 đến #34, #36 | | NT-I (hợp đồng cũ) | #28, 14 test hồi quy |

**11/11 AC của US-05 có test.** Không AC nào trong phạm vi bị bỏ trống.

## 5. Dữ liệu test và mock

| Loại | Nội dung |
| --- | --- |
| Dữ liệu mẫu | `src/db/seed.js` của dự án: bệnh nhân Nguyễn Minh An (user 1, bệnh nhân 1), Trần Hà Linh (user 3, bệnh nhân 2), nhân viên Điều phối viên Mai (user 2); bác sĩ Phạm Mạnh Hùng (Tim mạch, phòng A-201) |
| Dữ liệu dựng riêng | Hàm `createOffer` trong `tests/waitlist.test.js` tạo slot, lượt chờ, vacancy, đề xuất bằng SQL thay cho Offer Engine (T4) chưa có. Slot dùng ngày 2099-05-10 để không đụng slot mẫu 1 đến 12 (SR-11). Hạn tùy chỉnh (`expiresIn`) để thử còn hạn, sát hạn, quá hạn |
| Mock (test đơn vị) | `pool.getClient` trả client giả ghi lại trình tự `begin` / `commit` / `rollback` / `release`; `offerRepository`, `vacancyRepository`, `waitlistRepository`, `notificationRepository`, `slotRepository`, `appointmentRepository`; Express `res`; `console.error`. Mock của `node:test` (`t.mock.method`, `t.mock.fn`) tự khôi phục sau mỗi test |
| Không mock | CSDL trong test tích hợp: mock CSDL sẽ che mất đúng phần cần kiểm (khóa dòng, chỉ mục duy nhất, giao dịch) |

## 6. Báo cáo độ phủ

Công cụ: độ phủ có sẵn của Node (`npm run test:coverage`), không tính file test.

| File mới / sửa | Dòng | Nhánh | Hàm |
| --- | ---: | ---: | ---: |
| `src/services/offerService.js` | 100% | 97.8% | 100% |
| `src/routes/waitlist.routes.js` | 93.8% | 83.3% | 100% |
| `src/middleware/featureErrorHandler.js` | 100% | 84.6% | 100% |
| `src/repositories/offerRepository.js` | 100% | 70.0% | 100% |
| `src/repositories/vacancyRepository.js` | 100% | 60.0% | 100% |
| `src/repositories/waitlistRepository.js` | 100% | 100% | 100% |
| `src/repositories/notificationRepository.js` | 100% | 100% | 100% |
| `src/repositories/appointmentRepository.js` (sửa) | 91.8% | 81.3% | 90.0% |
| `src/repositories/slotRepository.js` (sửa) | 88.2% | 78.6% | 77.8% |
| `src/errors.js` (sửa) | 100% | 100% | 100% |
| `scripts/demo-offer.js` | 88.5% | 62.5% | 33.3% |
| **Toàn dự án** | **86.8%** | **79.9%** | **70.2%** |

- Nhánh thấp ở repository đến từ `rows[0] || null` không có dòng nào khớp: nhánh phòng thủ, không phải hành vi nghiệp vụ.
- Dòng chưa phủ ở `waitlist.routes.js` là nhánh `catch` của API-04 (truy vấn đọc lỗi), được bộ xử lý lỗi xử lý như mọi lỗi 500.
- Dòng chưa phủ ở `scripts/demo-offer.js` là phần đọc tham số dòng lệnh; hàm tạo đề xuất đã được test #35 chạy.
- Phần thấp nhất của toàn dự án là `doctorRepository.js`, `doctors.routes.js` (code cũ, ngoài phạm vi task).

## 7. Kiểm chứng chất lượng test (mutation thủ công)

Cố ý làm hỏng từng kiểm tra trong `offerService.js`, chạy test, rồi khôi phục code. Mục đích là chứng minh test thật sự bắt được lỗi, chứ không chỉ "xanh".

| Đột biến | Test bắt được |
| --- | --- |
| M1 bỏ kiểm chủ sở hữu | Đạt: #6 fail |
| M2 bỏ kiểm trùng giờ | Đạt: #12 fail |
| M3 bỏ kiểm hạn | Đạt: #9 fail |
| M4 bỏ so ảnh chụp giờ | Đạt: #20 fail |
| M5 bỏ kiểm slot trống | Đạt: #10, #11 fail |
| M6 bỏ kiểm `pending` | Đạt: 4 test fail |
| M7 bỏ đổi lượt chờ sang `fulfilled` | Đạt: #1 fail |
| M8 bỏ bắt lỗi `23505` | **Bản đầu: không test nào fail** (khóa dòng chặn trước nên HTTP không chạm tới). **Sau khi thêm test đơn vị: U12 fail** |
| M9 kiểm hình thức khám trước chủ sở hữu | Đạt: #26, U3 fail |
| M10 đọc lịch sau `commit` | Đạt: U5, U13 fail |

10/10 đột biến bị test bắt.

## 8. Trường hợp chưa kiểm thử hoặc khó kiểm thử

| Trường hợp | Lý do | Cách bù |
| --- | --- | --- |
| Đề xuất do Offer Engine thật sinh ra (luồng hủy lịch → đề xuất → nhận) | Thuộc T2 và T4, chưa hiện thực | Kiểm thử đầu cuối khi có T2, T4 |
| Giao diện "Đề xuất cho tôi" (hiển thị, đếm ngược, chọn hình thức, nút Nhận) | Dự án không có công cụ kiểm thử giao diện | Đã chạy thử trên trình duyệt với tài khoản An và lệnh demo: đề xuất hiện ở đầu trang, đếm ngược chạy, nhận thành công thì lịch hiện trong "Lịch của tôi", không có lỗi console. QA kiểm thử E2E ở Activity 2 |
| AC-05.2 đúng mốc 1 giây | Phụ thuộc thời gian thực; máy rất chậm có thể làm test fail giả (RV-08) | Nếu CI chập chờn thì đổi thành 2 đến 3 giây |
| AC-10.7 | Test xác suất (5 vòng, hạn 150 ms): chứng minh bất biến "không bao giờ cả hai", không ép được bên nào thắng | Muốn tất định cần hook dừng giữa giao dịch, tức là kiểm implementation |
| Yêu cầu đến trước hạn nhưng chờ kết nối CSDL quá hạn (CX-03) | Cần trì hoãn nhân tạo trước `BEGIN` | TECH DEBT, theo dõi khi có tải thật |
| Đồng thời: nhận đề xuất cùng lúc với tự đặt một slot trùng giờ ở bác sĩ khác (RV-04) | Hai giao dịch khóa hai slot khác nhau | TECH DEBT; QA test đồng thời |
| Múi giờ | Task chỉ so `expires_at` với `now()` (đều là `timestamptz`) | Không có rủi ro múi giờ trong phạm vi này |

## 9. Các giả định và hạn chế

- `npm test` chạy tuần tự (`--test-concurrency=1`) vì hai file test tích hợp dùng chung một CSDL và cùng reset dữ liệu.
- Test tích hợp **xóa sạch dữ liệu** của CSDL mà nó trỏ tới, nên chỉ chạy trên CSDL thực hành, và dừng `npm start` trước khi chạy test.
- Báo cáo độ phủ cần Node 22.5 trở lên; `npm test` chạy được với Node 20.

## 10. Kết luận

Developer chấp nhận kết quả. Test đủ để chuyển sang Code Review: mọi AC trong phạm vi có test, các nhánh lỗi quan trọng có test đơn vị, 10/10 đột biến bị bắt.
