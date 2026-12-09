# Code Review Report: T5 Bệnh nhân chấp nhận đề xuất

**Bước 4: Code Review.**

- **Diff được review:** toàn bộ thay đổi trên nhánh `feature/waitlist` so với `main`.
- **Đầu vào:** `development-context.md`, `unit-test-report.md`, 8 nguyên tắc ở `context/boi-canh-chung/10-nguyen-tac-va-rang-buoc.md`, Architecture Blueprint.
- **Cách review:** ba vòng, mỗi vòng một cách nhìn khác nhau:
  - **Vòng 1, review động:** đọc diff, rồi thử các đầu vào biên trên server đang chạy. Kết quả RV-01 đến RV-08.
  - **Vòng 2, review tĩnh độc lập:** một người review không tham gia viết code đọc diff, đối chiếu từng dòng với AC, Blueprint và 8 nguyên tắc, chỉ được đọc, không sửa file. Kết quả CX-01 đến CX-09.
  - **Vòng 3, review hoàn thiện:** đối chiếu toàn bộ Development Package với code cuối cùng và với checklist chất lượng của dự án, chạy lại và thử trên giao diện. Kết quả CR-01 đến CR-08.
- Ở cả ba vòng, người review chỉ đề xuất; code chỉ được sửa sau khi Developer quyết định.

**Mức độ:** **Major** (sai AC, lộ dữ liệu kỹ thuật, kết luận sai); **Minor** (chất lượng, tài liệu, rủi ro thấp). Không có vấn đề **Critical** (mất dữ liệu, sai quyền).

## 1. Code Quality Report

### 1.1 Chỉ số

| Chỉ số | Kết quả | Ngưỡng của dự án | Đánh giá |
| --- | --- | --- | --- |
| Lint (`npm run lint`, `.eslintrc.json`: `eslint:recommended`, `no-unused-vars`, `no-undef`, `semi`) | 0 lỗi, 0 cảnh báo | 0 lỗi | Đạt |
| Test | 68 / 68 đạt (14 hồi quy, 36 tích hợp, 18 đơn vị), 3 lần liên tiếp | 100% đạt | Đạt |
| Độ phủ `offerService.js` | 100% dòng, 97.8% nhánh | Không có ngưỡng | Tốt |
| Độ phủ file mới khác | 93.8% đến 100% dòng | Không có ngưỡng | Tốt |
| Độ phủ toàn dự án | 86.8% dòng, 79.9% nhánh | Không có ngưỡng | Chấp nhận được (phần thấp là code cũ ngoài phạm vi) |
| Mutation thủ công | 10/10 đột biến bị bắt | Không có ngưỡng | Tốt |
| Dependency mới | 0 | 0 (NT-II) | Đạt |
| Hàm dài nhất | `acceptOffer` khoảng 80 dòng | Không có ngưỡng | Theo dõi, xem RF-01 |

Chi tiết ở `unit-test-report.md` mục 6, 7.

### 1.2 Tuân thủ quy ước lập trình

| Quy ước của dự án | Kết quả |
| --- | --- |
| CommonJS, `module.exports` ở cuối file | Đạt |
| SQL chữ thường, tham số `$n`, alias camelCase | Đạt |
| Route → service → repository; route không ghép `...req.body` | Đạt |
| Lỗi nghiệp vụ `httpError` tiếng Việt, response `{ data }` / `{ error }` | Đạt |
| Repository nhận `client` khi chạy trong giao dịch | Đạt |
| Chú thích ít, nói "vì sao", có mã AC / BR | Đạt |
| Kết thúc dòng CRLF như file có sẵn | Đạt |

### 1.3 Kiểm tra theo 8 nguyên tắc

| Nguyên tắc | Kết quả | Bằng chứng |
| --- | --- | --- |
| I. Không phá hợp đồng | Đạt | 14 test cũ đạt, không sửa; bộ xử lý lỗi mới chỉ gắn cho API mới, có test hồi quy #28 |
| II. Không thêm dependency | Đạt | `package.json` chỉ đổi script |
| III. Phân lớp | Đạt | Service không gọi service khác; repository không quyết định mã HTTP |
| IV. SQL tham số hóa | Đạt | Không có nối chuỗi giá trị vào SQL |
| V. Đồng thời an toàn | Đạt | Khóa dòng theo DC-7; cập nhật có điều kiện `status = 'pending'`; 4 chỉ mục duy nhất có test; 3 test đồng thời |
| VI. Quy tắc có mã | Đạt | Câu chữ lỗi mới ghi ở Q-T1 |
| VII. Tài liệu trước | Đạt sau CR-06 | |
| VIII. Test từ AC | Đạt | Tên test bắt đầu bằng mã AC / BR |

## 2. Issues phát hiện

### 2.1 Vòng 1: review động

| ID | Vấn đề | Vị trí | Mức độ | Tác động | Đề xuất | Phân loại |
| --- | --- | --- | --- | --- | --- | --- |
| RV-01 | Id đề xuất vượt kiểu `integer` (ví dụ `99999999999`) qua được validate. PostgreSQL ném lỗi `22003`, và handler chung trả nguyên văn `value "99999999999" is out of range for type integer`. **Đã tái hiện bằng cách gọi API trên server đang chạy** | `offerService.js` (`normalizeOfferId`)| **Major** | Vi phạm AC-05.10 (không lộ chi tiết kỹ thuật), nguyên tắc "không lộ SQL", SR-06. Bộ test hiện có không bắt được | Chặn `id > 2147483647` trong `normalizeOfferId`; thêm case vào test AC-05.10 | FIX NOW |
| RV-02 | Nhánh hết hạn `commit` rồi `throw`, nên `catch` lại gọi `rollback` khi không còn giao dịch. PostgreSQL sinh WARNING "there is no transaction in progress" mỗi lần | `offerService.js` (nhánh hết hạn) | Minor | Log nhiễu; người đọc dễ hiểu nhầm là lỗi giao dịch | Dùng cờ `committed`, chỉ `rollback` khi chưa commit | FIX NOW |
| RV-03 | Bệnh nhân B dò được đề xuất của người khác có tồn tại hay không: id không tồn tại trả 404, id của người khác trả 403 | `offerService.js` (kiểm 404, 403) | Minor | Lộ thông tin rất ít (chỉ biết id có tồn tại); không lộ nội dung đề xuất | Trả 404 cho cả hai trường hợp | Từ chối: AC-05.4 yêu cầu rõ "từ chối vì không đủ quyền", và `cancelAppointment` hiện tại cũng làm như vậy (403/404). Giữ nhất quán |
| RV-04 | Kiểm trùng giờ (BR-17) không tuần tự hóa theo bệnh nhân. Nếu P1 chấp nhận đề xuất **đồng thời** với việc tự đặt một slot trùng giờ ở bác sĩ khác, cả hai có thể cùng thành công vì khóa hai slot khác nhau | `offerService.js` (kiểm trùng giờ), `appointmentRepository.js` | Minor | Có thể sinh lịch trùng giờ trong cửa sổ vài ms. Bản thân luồng đặt trực tiếp vốn đã cho phép trùng giờ (HT-GAP-03; checkpoint Activity 1 quyết không sửa ở MVP) | Muốn chặn triệt để phải khóa theo bệnh nhân (ví dụ `pg_advisory_xact_lock(patient_id)`) ở **cả** hai luồng. Việc này đụng endpoint cũ, ngoài phạm vi task | TECH DEBT |
| RV-05 | `vacancyRepository.close` trả `null` mà không ai kiểm. Nếu vacancy đã bị đóng (do T4 sau này) trong khi đề xuất vẫn `pending`, việc chấp nhận vẫn thành công còn vacancy thì không đổi | `offerService.js` (gọi `close`), `vacancyRepository.js` | Minor | Hiện không xảy ra, vì chưa có T4. Theo Blueprint, engine không đóng vacancy khi còn đề xuất `pending` | Khi làm T4, thêm test nhất quán vacancy và offer | TECH DEBT |
| RV-06 | Handler lỗi chung trả `error.message` cho mọi lỗi 4xx/5xx (HT-GAP-06). Body JSON hỏng trả nguyên văn lỗi của `JSON.parse` (`Unexpected token 'n'…`) | `server.js` | Minor | Lộ chi tiết kỹ thuật. Lỗi có sẵn từ trước, ảnh hưởng cả 16 endpoint cũ | Sửa handler chung, nhưng làm vậy đổi hành vi endpoint cũ (NT-I), nên phải là task riêng | TECH DEBT |
| RV-07 | Nhánh bắt `23505` không có test (mutation M8 sống sót) | `offerService.js` | Minor (test quality) | Một refactor sau này có thể xóa lớp phòng thủ mà không ai biết | Giữ nhánh và ghi chú lý do. Test qua HTTP không chạm được nhánh này | TECH DEBT |
| RV-08 | Test AC-05.2 phụ thuộc đồng hồ thật (hạn còn 1 giây) | `tests/waitlist.test.js` (AC-05.2) | Minor (test quality) | Máy CI rất chậm có thể làm test fail giả | Theo dõi. Nếu chập chờn thì đổi thành 2-3 giây kèm ghi chú | TECH DEBT |

**Các điểm đã kiểm và không thấy vấn đề:** SQL injection (mọi câu lệnh tham số hóa); phân lớp; thứ tự khóa DC-7; bệnh nhân A nhận đề xuất của B (bị chặn, test #6); hai người cùng nhận một slot (bị chặn, test #14, #15); dependency mới (không có); migration chạy lại được; mức ưu tiên không lọt ra phía bệnh nhân.

### 2.2 Vòng 2: review tĩnh độc lập

Kết luận của người review vòng 2: "chưa sẵn sàng bàn giao QA để nghiệm thu US-05", 9 issue (5 Major, 4 Minor), không có Critical; không phát hiện SQL injection, bỏ qua kiểm tra chủ sở hữu, deadlock mới hay vi phạm phân lớp.

| ID | Vấn đề (tóm tắt) | Vị trí | Mức độ đề xuất | Developer kiểm chứng | Decision | Phân loại |
| --- | --- | --- | --- | --- | --- | --- |
| CX-01 | Đề xuất đã `expired` mà bấm lại thì nhận câu chung "không còn hiệu lực" thay vì "đã hết hạn" (trái AC-05.6) | `offerService.js` kiểm `status` | Major | **Đúng.** Có test mới fail trên code cũ | **Accept** | FIX NOW |
| CX-02 | Staff chỉ đổi **giờ kết thúc** thì vẫn chấp nhận được đề xuất cũ, vì ảnh chụp chỉ có ngày và giờ bắt đầu (trái BR-23, AC-05.11) | `migrate.js` (`slot_offers`), `offerService.js` | Major | **Đúng.** Lỗ hổng nằm ở chính Blueprint ENT-03 | **Accept.** Sửa tài liệu trước (`development-context.md` Q-T6, NT-VII), rồi thêm cột `slot_end` | FIX NOW |
| CX-03 | `now()` lấy mốc lúc **bắt đầu giao dịch**, không phải lúc nhận request. Chờ kết nối DB lâu có thể biến một yêu cầu đến đúng hạn thành quá hạn | `offerService.js`, `offerRepository.findForUpdate` | Major | Đúng về lý thuyết. Thực tế độ lệch chỉ vài ms (pool sẵn kết nối). Sửa triệt để phải truyền mốc thời gian từ app, mà đồng hồ app có thể lệch với đồng hồ DB | **Accept có điều chỉnh:** hạ xuống Minor | TECH DEBT |
| CX-04 | Lượt chờ không còn `waiting` (đã rút) hoặc thuộc bệnh nhân khác thì vẫn tạo lịch và trả 201, vì `markFulfilled` không kiểm số dòng | `waitlistRepository.js`, `offerService.js` | Major | **Đúng.** Có test mới fail trên code cũ | **Accept** | FIX NOW |
| CX-05 | Đọc chi tiết lịch **sau** `commit`. Nếu truy vấn cuối lỗi, bệnh nhân thấy lỗi dù lịch đã được đặt | `offerService.js` (cuối hàm) | Major | Đúng. Đây là cùng mẫu với `bookAppointment` có sẵn. Xác suất thấp: chỉ xảy ra khi DB lỗi ngay sau commit | **Accept có điều chỉnh:** hạ xuống Minor. Giữ nhất quán với mẫu hiện có; sửa cả hai chỗ trong một task riêng | TECH DEBT |
| CX-06 | `type: null` và `type: ""` bị đổi âm thầm thành `in_person` | `offerService.normalizeType` | Minor | **Đúng.** Trái tinh thần HT-GAP-09 | **Accept** | FIX NOW |
| CX-07 | Test AC-10.7 mô phỏng lượt quét **thiếu điều kiện thời gian**, nên đang làm hết hạn cả đề xuất còn 15 phút; chưa chứng minh được tình huống chạm hạn thật | `tests/waitlist.test.js` | Minor | **Đúng.** Test cũ chỉ chứng minh tính loại trừ | **Accept** | FIX NOW |
| CX-08 | Không test nào bảo vệ 4 chỉ mục duy nhất DC-1 → DC-4 | `tests/waitlist.test.js` | Minor | Đúng | **Accept** | FIX NOW |
| CX-09 | Test BR-24 kiểm thông báo cho **staff**, không kiểm response trả cho **bệnh nhân** | `tests/waitlist.test.js` | Minor | Đúng | **Accept** | FIX NOW |

### 2.3 Vòng 3: review hoàn thiện

| ID | Vấn đề | Vị trí | Mức độ | Tác động | Đề xuất | Phân loại |
| --- | --- | --- | --- | --- | --- | --- |
| CR-01 | Thứ tự kiểm tra trong code (hình thức khám trước, chủ sở hữu sau) khác Q-T2 của Development Context. Người khác gửi `type` sai nhận 400 thay vì 403 | `offerService.js`, `development-context.md` | Minor | Tài liệu và code không khớp; người khác biết thêm một bước xử lý | Kiểm chủ sở hữu trước hình thức khám, trước khi mở giao dịch; sửa Q-T2 và mục 10 Development Context | FIX NOW |
| CR-02 | Quality gate ghi đạt 11/11 AC, nhưng AC-05.10 "không lộ chi tiết kỹ thuật" chưa đạt khi body không phải JSON (RV-06) | `server.js`, `development-handoff.md` | Major | Kết luận quality gate không đúng bằng chứng | Bộ xử lý lỗi riêng cho API mới (giải quyết RV-06 trong phạm vi task mà không đổi endpoint cũ); sửa handoff | FIX NOW |
| CR-03 | Bệnh nhân không có cách nào biết mình có đề xuất; API-05 chỉ thử được bằng `curl` | Phạm vi task | Major | Chức năng không dùng được bởi người dùng thật; không demo được | Làm phần tối thiểu của T7 (API-04) và T9 (nút Nhận), cùng lệnh tạo đề xuất demo | FIX NOW |
| CR-04 | SQL demo trong handoff chèn cứng `id = 100` và không đẩy sequence; về sau tạo slot qua giao diện có thể trùng khóa chính | `development-handoff.md` mục 4.3 | Minor | Hỏng dữ liệu demo của QA | Lệnh `npm run demo:offer` dùng sequence và kiểm ràng buộc | FIX NOW |
| CR-05 | `pool.js` mặc định cổng 55432, `README.md`, `MEDBOOK.md` ghi 55432, trong khi `docker-compose.yml` đã đổi 15432 | `pool.js`, `README.md`, `MEDBOOK.md` | Minor | `npm start` không đặt `DATABASE_URL` không kết nối được | Đồng bộ 15432 | FIX NOW |
| CR-06 | Tài liệu dự án (`README.md`, `doc/data-model.md`, `doc/backend-flows.md`) chưa có 4 bảng mới và API-05, trái NT-VII | `doc/`, `README.md` | Minor | Người sau không biết bảng mới tồn tại | Thêm mục mới, không sửa nội dung cũ | FIX NOW |
| CR-07 | Không có test đơn vị có mock: nhánh `23505` (RV-07) và lỗi sau `commit` (CX-05) bị ghi là "khó kiểm thử" | `tests/` | Minor | Lớp phòng thủ cuối có thể bị xóa mà không ai biết | `offerService` gọi `pool.getClient()` qua đối tượng `pool` để thay bằng mock; thêm 18 test đơn vị | FIX NOW |
| CR-08 | `api-specification.md` ghi `findForUpdate` trả thêm `date`, `start_time`, thiếu `end_time` (đã thêm khi sửa CX-02) | `api-specification.md` | Minor | Tài liệu lệch code | Cập nhật | FIX NOW |

## 3. Human Decision

| Nhóm | Quyết định | Lý do |
| --- | --- | --- |
| RV-01, RV-02 | **Accept: sửa ngay** | RV-01 vi phạm trực tiếp AC-05.10, đã tái hiện; RV-02 sửa nhỏ |
| RV-03 | **Reject** | Trái câu chữ AC-05.4; nhất quán với `cancelAppointment` |
| RV-04, RV-05, RV-08 | **Accept: TECH DEBT** | RV-04 cần đụng endpoint cũ; RV-05 thuộc T4; RV-08 theo dõi |
| RV-06 | **Accept: sửa trong phạm vi API mới** (vòng 3, CR-02) | Bản đầu xếp TECH DEBT vì sửa handler chung sẽ đổi 16 endpoint cũ. Vòng 3 sửa bằng bộ xử lý lỗi riêng cho API mới, nên đạt AC-05.10 mà không phá NT-I. Handler chung của endpoint cũ vẫn là TECH DEBT |
| RV-07 | **Accept: sửa** (vòng 3, CR-07) | Test đơn vị có mock chạm được nhánh `23505` |
| CX-01, CX-02, CX-04, CX-06 đến CX-09 | **Accept: sửa ngay** | Đúng, có test fail trên code cũ |
| CX-03 | **Accept có điều chỉnh: hạ xuống Minor, TECH DEBT** | Độ lệch thực tế vài ms; sửa triệt để phải lấy giờ từ app, mà đồng hồ app có thể lệch đồng hồ CSDL |
| CX-05 | **Accept: sửa** (vòng 3) | Bản đầu hạ xuống Minor để nhất quán với `bookAppointment`. Vòng 3 sửa riêng cho API-05 bằng cách đọc lịch trong giao dịch (thêm tham số tùy chọn, không đổi `bookAppointment`) |
| CR-01 đến CR-08 | **Accept: sửa ngay** | Xem mục 2.3 |

## 4. Các issue đã xử lý

| ID | Sửa | Test chứng minh |
| --- | --- | --- |
| RV-01 | `normalizeOfferId` chặn `id > 2147483647` | AC-05.10 case `99999999999`: fail (500) trước khi sửa, pass sau khi sửa; U1 |
| RV-02 | Cờ `committed`; `catch` chỉ `rollback` khi chưa commit | AC-05.6 vẫn pass; U7 kiểm không có `rollback` sau `commit` |
| RV-06 | `featureErrorHandler` cho `/api/offers`, `/api/my-offers` | #27 (body hỏng trả 400 chung), #28 (endpoint cũ không đổi), U15 |
| RV-07 | Test đơn vị ném lỗi `23505` từ repository | U12; mutation M8 giờ bị bắt |
| CX-01 | `status === 'expired'` → 409 "Đề xuất đã hết hạn" | #9, #21 |
| CX-02 | Cột `slot_offers.slot_end`; so cả giờ kết thúc | #23, U9 |
| CX-04 | `markFulfilled` lọc `id`, `patient_id`, `status = 'waiting'`, có `returning`; không đổi được thì 409 và rollback | #24, U11 |
| CX-05 | `findDetailedById(id, client)` trong giao dịch, trước `commit` | #29, U5, U13 |
| CX-06 | Chỉ thiếu trường `type` mới dùng mặc định | #19, U4 |
| CX-07 | Viết lại AC-10.7: câu lệnh quét có `expires_at <= now()`; thêm test lượt quét không đụng đề xuất còn hạn | #16, #22 |
| CX-08 | Test chỉ mục DC-1 đến DC-4 | #25 |
| CX-09 | Kiểm response 201 cho bệnh nhân không chứa `priority`, `urgent`, `rank` | #1 |
| CR-01 | Kiểm chủ sở hữu trước hình thức khám; sửa Q-T2 | #26, U3; mutation M9 |
| CR-02 | Như RV-06; sửa quality gate trong handoff | #27 |
| CR-03 | API-04, khu "Đề xuất cho tôi", lệnh demo | #30 đến #36; chạy thử trên trình duyệt |
| CR-04 | `scripts/demo-offer.js`; bỏ SQL id cố định khỏi handoff | #35 |
| CR-05 | Cổng 15432 trong `pool.js`, `README.md`, `MEDBOOK.md` | Chạy `npm start` không đặt `DATABASE_URL` với `docker compose up db` |
| CR-06 | `doc/data-model.md` mục 10, `doc/backend-flows.md` mục 8, 9, `README.md`, `MEDBOOK.md` | Đọc lại |
| CR-07 | 18 test đơn vị có mock | U1 đến U18 |
| CR-08 | Cập nhật `api-specification.md` | Đọc lại |

## 5. Các issue chưa xử lý

| ID | Lý do | Chuyển tới |
| --- | --- | --- |
| RV-04 | Muốn chặn triệt để phải khóa theo bệnh nhân ở **cả** luồng đặt cũ | `development-handoff.md` mục 7 (TECH DEBT) |
| RV-05 | Thuộc T4 | T4 |
| RV-06 (phần endpoint cũ) | Sửa handler chung sẽ đổi hành vi 16 endpoint cũ | Task riêng |
| RV-08 | Theo dõi | QA |
| CX-03 | Độ lệch vài ms | TECH DEBT |
| RV-03 | Bị từ chối | |

## 6. Security Findings

| ID | Hạng mục | Phát hiện | Mức | Xử lý |
| --- | --- | --- | --- | --- |
| SEC-01 | Quyền theo vai trò | API-04, API-05 có `demoAuth`, `requireRole("patient")`; staff gọi bị 403 (test #7, #32) | Đạt | |
| SEC-02 | Quyền sở hữu | Kiểm `patient_id` ở service, trả 403 trước mọi kiểm tra khác và trước khi mở giao dịch (BR-E09, test #6, #26, U3); API-04 lọc theo người gọi (#32) | Đạt | |
| SEC-03 | SQL injection | Mọi câu lệnh tham số hóa; không nối chuỗi giá trị người dùng | Đạt | |
| SEC-04 | Dữ liệu nhạy cảm | Response API-05 và API-04 không có mức ưu tiên, thứ hạng, mã lượt chờ (BR-24, test #1, #31); thông báo staff không có mức ưu tiên (U6) | Đạt | |
| SEC-05 | Lộ thông tin lỗi | API mới không trả câu SQL, tên ràng buộc, lỗi phân tích JSON (test #27, U14 đến U17). Endpoint cũ vẫn trả `error.message` (HT-GAP-06) | Đạt cho API mới; endpoint cũ là TECH DEBT | RV-06 |
| SEC-06 | Dò sự tồn tại của đề xuất | 404 và 403 khác nhau nên biết được id có tồn tại (RV-03) | Low | Chấp nhận theo AC-05.4 |
| SEC-07 | Gán dữ liệu hàng loạt | Route chỉ lấy `id`, `type`, `patientId`; không ghép `...req.body` (HT-GAP-07) | Đạt | |
| SEC-08 | XSS ở giao diện | Mọi giá trị động trong khu "Đề xuất cho tôi" qua `escapeHtml` | Đạt | |
| SEC-09 | Xác thực | Header `X-Demo-User-Id` giả mạo được (SR-04, có từ trước) | Medium (có từ trước) | Chấp nhận trong phạm vi demo; thay trước khi dùng dữ liệu thật |

## 7. Maintainability Issues

| ID | Vấn đề | Vị trí | Mức | Ảnh hưởng |
| --- | --- | --- | --- | --- |
| MT-01 | `acceptOffer` dài khoảng 80 dòng, gom kiểm tra đầu vào, khóa, kiểm điều kiện và ghi | `offerService.js` | Low | Khó thêm nhánh khi làm T6 (từ chối) |
| MT-02 | Câu chữ lỗi và giá trị trạng thái (`pending`, `fulfilled`, `filled`...) viết dạng chuỗi rải ở service, repository, giao diện | Nhiều file | Low | Gõ sai không bị lint bắt; hiện được chặn bởi CHECK trong CSDL và test |
| MT-03 | Thông báo staff ghi dạng câu văn trong cột `message` | `offerService.js`, `notifications` | Low | Đổi câu chữ phải sửa code; khó dịch hoặc lọc |
| MT-04 | Ảnh chụp giờ khám so bằng chuỗi `HH24:MI:SS` | `offerRepository`, `slotRepository` | Low | Đổi định dạng ở một bên là so sai; hiện có test #20, #23 bảo vệ |
| MT-05 | Repo không có workflow CI chạy `lint`, `test` cho mỗi Pull Request | Gốc repo | Medium | Phải chạy tay |

## 8. Refactoring Suggestions

| ID | Đề xuất | Lợi ích | Rủi ro nếu làm ngay | Quyết định |
| --- | --- | --- | --- | --- |
| RF-01 | Tách `acceptOffer` thành các bước có tên: `assertOwnership`, `lockAndValidate`, `commitAcceptance` | Dễ đọc; dễ thêm `declineOffer` ở T6 dùng chung phần khóa | Thấp, có 35 test tích hợp và 13 test đơn vị bao quanh | Làm cùng T6 |
| RF-02 | Gom câu chữ lỗi và trạng thái vào hằng số trong một module | Giải quyết MT-02 | Thấp | Làm cùng T6 |
| RF-03 | Thông báo lưu `kind` và tham số, giao diện tự dựng câu | Giải quyết MT-03 | Trung bình: đổi cấu trúc `notifications` | Bàn khi làm T7 (API-07) |
| RF-04 | Khóa theo bệnh nhân (`pg_advisory_xact_lock(patient_id)`) ở cả luồng đặt cũ và API-05 | Giải quyết RV-04 | Trung bình: đụng endpoint cũ | Task riêng, cần Tech Lead duyệt |
| RF-05 | Dùng `featureErrorHandler` cho mọi router mới của danh sách chờ (T3, T6, T7) | Nhất quán; không lặp lại RV-06 | Không | Áp dụng từ T3 |

## 9. Recommended Actions

| Thứ tự | Hành động | Người thực hiện | Thời điểm | Trạng thái |
| --- | --- | --- | --- | --- |
| 1 | Sửa các issue FIX NOW của 3 vòng | Developer | Trước quality gate | Đã xong |
| 2 | Chạy lại toàn bộ test, lint, đo độ phủ | Developer | Trước quality gate | Đã xong: 68/68, lint 0 lỗi |
| 3 | QA kiểm thử E2E trên giao diện "Đề xuất cho tôi" theo góc nhìn bệnh nhân | QA | Activity 2 | Chờ QA |
| 4 | QA test đồng thời nhận đề xuất với tự đặt slot trùng giờ ở bác sĩ khác (RV-04) | QA | Activity 2 | Chờ QA |
| 5 | Báo Architect cập nhật Blueprint ENT-03 (cột `slot_end`) | Developer | Trước T4 | Mở |
| 6 | RF-01, RF-02, RF-05 | Developer | Cùng T6, T3 | Mở |
| 7 | Thêm workflow CI (MT-05) | Developer | Trước khi merge vào `main` | Mở |
| 8 | RF-04, sửa handler chung của endpoint cũ (RV-06), thay xác thực demo (SEC-09) | Tech Lead quyết | Task riêng | Mở |

## 10. Kết quả chạy lại Unit Tests

| Thời điểm | Tổng | Đạt | Không đạt |
| --- | ---: | ---: | ---: |
| Sau vòng 1 (RV-01, RV-02), 2 lần | 34 | 34 | 0 |
| Sau vòng 2 (CX-xx), 3 lần | 39 | 39 | 0 |
| Sau vòng 3 (CR-xx), 3 lần | 68 | 68 | 0 |

- `npm run lint`: 0 lỗi ở mọi lần.
- Test bổ sung được chạy trên code trước khi sửa để chứng minh có giá trị: vòng 1 (RV-01: 500 thay vì 400), vòng 2 (5 test fail), vòng 3 (#26, #27 fail trên code trước khi sửa; U3, U5, U13 fail khi đưa thứ tự kiểm tra và vị trí đọc lịch về như cũ, xem mutation M9, M10; U12 fail khi bỏ nhánh `23505`, mutation M8).
- Không có regression: 14 test cũ vẫn đạt.

## 11. Rủi ro còn lại

| Rủi ro | Mức | Ghi chú |
| --- | --- | --- |
| RV-04: nhận đề xuất đồng thời với tự đặt slot trùng giờ ở bác sĩ khác có thể tạo lịch trùng giờ | Low | Cửa sổ vài ms; luồng đặt cũ vốn cho phép trùng giờ (HT-GAP-03) |
| CX-03: hạn so với `now()` lúc bắt đầu giao dịch | Low | Lệch vài ms |
| Chưa có T2, T4: chưa có luồng đầu cuối "hủy lịch → đề xuất → nhận" | Theo kế hoạch | Demo bằng `npm run demo:offer` |
| Handler chung của endpoint cũ vẫn trả `error.message` (RV-06 phần cũ) | Low | Có từ trước, không thuộc API mới |
| Xác thực demo giả mạo được (SEC-09) | Medium, có từ trước | Chấp nhận trong phạm vi demo |

## 12. Kết luận

Mọi issue mức Major đã được sửa và có test chứng minh. Các issue còn lại mức Minor hoặc có từ trước, đã ghi rõ người xử lý và thời điểm. Developer chấp nhận mã nguồn để chuyển sang Development Quality Gate.
