# Development Handoff và Quality Gate: T5 Bệnh nhân chấp nhận đề xuất

**Bước 5: Development Quality Gate.** Đây là tài liệu đầu tiên QA (Activity 2) cần đọc.

- **Nhánh:** `feature/waitlist`
- **Phạm vi so sánh:** toàn bộ commit trên `feature/waitlist` so với `main`
- **Bằng chứng:** `task-plan.md`, `tasks.md`, `development-context.md`, `coding-log.md`, `unit-test-report.md`, `review-report.md`, `api-specification.md`, `change-summary.md`

## 1. Coding task đã thực hiện

**T5: Bệnh nhân chấp nhận đề xuất (US-05, API-05)**, kèm phụ thuộc **T1: Nền tảng dữ liệu** (4 bảng mới) và phần tối thiểu của **T7** (API-04 cho bệnh nhân) và **T9** (khu "Đề xuất cho tôi" có nút Nhận). Lý do chọn task: `task-plan.md` mục 3.

Luồng người dùng chạy được sau task này:

> Có một đề xuất cho bệnh nhân (tạo bằng `npm run demo:offer` vì Offer Engine chưa có) → bệnh nhân đăng nhập, thấy đề xuất ở đầu trang với giờ khám, hạn trả lời và đếm ngược → chọn hình thức khám, bấm "Nhận lịch này" → lịch hiện ngay trong "Lịch của tôi", nhân viên nhận thông báo. Nếu quá hạn, khung giờ đã bị sửa hoặc đã có người đặt, hay bệnh nhân có lịch trùng giờ, bệnh nhân nhận thông báo nói rõ lý do và không có lịch nào được tạo.

| Đã làm | Chưa làm (ngoài phạm vi, theo `task-plan.md`) |
| --- | --- |
| Migration 4 bảng và chỉ mục DC-1 đến DC-4, DC-10 | T2: ghi lần trống khi hủy hoặc mở lại slot |
| API-05 `POST /api/offers/:id/accept`: giao dịch khóa dòng, tạo lịch, đóng đề xuất, lượt chờ, vacancy; báo staff | T3: staff thêm và xem danh sách chờ (API-01, API-02) |
| API-04 `GET /api/my-offers` cho bệnh nhân | T4: Offer Engine chọn ứng viên, tạo đề xuất |
| Bộ xử lý lỗi riêng cho API mới (không lộ chi tiết kỹ thuật) | T6: từ chối (API-06), hết hạn tự động |
| Khu "Đề xuất cho tôi": đếm ngược, chọn hình thức, nút Nhận, tự tải lại 15 giây | T7 phần còn lại: API-03 (staff), API-07 (thông báo) |
| Lệnh `npm run demo:offer` | T8: khởi động engine; T9 phần còn lại: nút Từ chối; T10: giao diện nhân viên |
| 54 test mới (36 tích hợp, 18 đơn vị có mock), báo cáo độ phủ | |
| Cập nhật `README.md`, `MEDBOOK.md`, `doc/data-model.md`, `doc/backend-flows.md` | |

> **QA cần biết ngay:** khi hủy lịch, đề xuất **chưa tự sinh ra** vì T2 và T4 chưa có. Dùng `npm run demo:offer` để có đề xuất (mục 4.3).

## 2. Các thành phần chính đã thay đổi

| Tầng | Thay đổi |
| --- | --- |
| CSDL | 4 bảng mới, 4 chỉ mục duy nhất từng phần, 3 chỉ mục tra cứu; không đổi bảng cũ |
| Backend | `offerService` (`acceptOffer`, `listMyOffers`), 4 repository mới, `waitlist.routes.js` (API-04, API-05), `featureErrorHandler`; mở rộng `slotRepository`, `appointmentRepository`, `errors.js`, `server.js` |
| Frontend | Khu "Đề xuất cho tôi" trên màn hình bệnh nhân |
| Công cụ | `scripts/demo-offer.js`; script `test:coverage`, `demo:offer` |
| Cấu hình | Cổng PostgreSQL trên máy thật 15432 (`docker-compose.yml`, `pool.js`) |
| Tài liệu | `README.md`, `MEDBOOK.md`, `doc/data-model.md`, `doc/backend-flows.md` |

Chi tiết: 29 file (11 mới, 18 sửa), 798 dòng thêm ở mã nguồn và cấu hình, 0 dependency mới (`change-summary.md`); 28 task cấp file (`tasks.md`).

## 3. Business Rules và Acceptance Criteria đã hiện thực

- **AC:** AC-05.1 đến AC-05.11 (11/11 AC của US-05) và AC-10.7.
- **US-04 (phần API-04, AC-04.1 → AC-04.4):** bệnh nhân xem đề xuất của mình, không có dữ liệu nhạy cảm.
- **BR:** BR-04, BR-06, BR-15, BR-17, BR-19, BR-20, BR-23, BR-24, BR-25, BR-27, BR-28, BR-E02 (trong luồng chấp nhận), BR-E03, BR-E08, BR-E09.

Ánh xạ tới vị trí code: `coding-log.md` mục 6; ánh xạ tới test: `unit-test-report.md` mục 4.

## 4. Cách chạy cho QA

### 4.1 Môi trường

```bash
cd medbook-day3-activity1-dev
docker compose up db -d                     # PostgreSQL 16, cổng máy thật 15432
export DATABASE_URL="postgres://medbook:medbook@localhost:15432/medbook"
npm ci && npm run db:migrate && npm run db:seed
```

Không có biến môi trường mới. Cổng đổi từ 55432 sang 15432 vì Windows giữ chỗ dải cổng chứa 55432; giá trị mặc định trong `pool.js` đã đổi theo.

### 4.2 Chạy test

```bash
npm test                 # 68 test: 14 hồi quy, 36 tích hợp, 18 đơn vị
npm run test:coverage    # kèm báo cáo độ phủ (Node 22.5 trở lên)
npm run lint
```

Test **xóa sạch dữ liệu** của CSDL mà nó trỏ tới. Dừng `npm start` trước khi chạy test và không trỏ vào CSDL có dữ liệu thật.

### 4.3 Dựng tình huống "có đề xuất cho bệnh nhân"

```bash
npm run demo:offer                 # đề xuất cho Nguyễn Minh An, hạn 15 phút
npm run demo:offer -- 2            # đề xuất cho Trần Hà Linh
npm run demo:offer -- 2 1          # hạn 1 phút, để thử hết hạn
npm start                          # http://localhost:4300
```

Lệnh in ra mã đề xuất, tài khoản đăng nhập (mật khẩu `demo123`) và khung giờ. Khung giờ được tạo 3 ngày sau, không giao với slot nào của bác sĩ và lịch nào của bệnh nhân. Lệnh từ chối tạo nếu bệnh nhân đã có đề xuất đang chờ (DC-2).

| Tình huống | Cách dựng |
| --- | --- |
| Nhận thành công | Đăng nhập `an@medbook.local`, bấm "Nhận lịch này" |
| Quá hạn | `npm run demo:offer -- 1 1`, chờ hơn 1 phút rồi bấm Nhận |
| Khung giờ đã bị sửa | Đăng nhập nhân viên `mai.staff@medbook.local`, mục "Lịch làm việc" chọn đúng ngày, sửa giờ hoặc chặn slot; quay lại tài khoản bệnh nhân bấm Nhận |
| Khung giờ đã có người đặt | Đăng nhập `linh@medbook.local`, đặt đúng khung giờ đó qua "Tìm bác sĩ" (BR-15: slot không bị giữ); quay lại An bấm Nhận |
| Trùng giờ | An tự đặt một slot khác cùng giờ, rồi bấm Nhận |
| Sai chủ | `curl -X POST -H "X-Demo-User-Id: 3" -H "Content-Type: application/json" -d '{}' http://localhost:4300/api/offers/<mã>/accept` |
| Reset | `npm run db:seed -- --reset` (xóa cả dữ liệu danh sách chờ) |

## 5. Kết quả Unit Tests

| Bộ | Đạt / Tổng |
| --- | --- |
| `tests/api.test.js` (hồi quy, không sửa) | 14/14 |
| `tests/waitlist.test.js` (tích hợp) | 36/36 |
| `tests/waitlist.unit.test.js` (đơn vị, có mock) | 18/18 |
| **Tổng**, chạy lặp 3 lần | **68/68** |

- **Độ phủ:** `offerService.js` 100% dòng, 97.8% nhánh; các file mới khác 93.8% đến 100% dòng; toàn dự án 86.8% dòng.
- **Mutation thủ công:** 10/10 đột biến bị test bắt (bản đầu 7/8; nhánh `23505` nay đã có test đơn vị).
- **Lint:** 0 lỗi.

Chi tiết: `unit-test-report.md`.

## 6. Kết quả Code Review

Ba vòng, chi tiết ở `review-report.md`:
- **Vòng 1, review động** (thử đầu vào biên trên server): RV-01 đến RV-08.
- **Vòng 2, review tĩnh độc lập** (đối chiếu diff với AC, Blueprint, 8 nguyên tắc): CX-01 đến CX-09.
- **Vòng 3, review hoàn thiện** (đối chiếu Development Package với code cuối và checklist chất lượng): CR-01 đến CR-08.

| Nhóm | Issue |
| --- | --- |
| Đã sửa | RV-01, RV-02, RV-06 (trong phạm vi API mới), RV-07; CX-01, CX-02, CX-04 đến CX-09; CR-01 đến CR-08 |
| Từ chối | RV-03 (403 và 404 khác nhau): giữ theo AC-05.4, nhất quán với `cancelAppointment` |
| TECH DEBT | RV-04, RV-05, RV-08, CX-03; RV-06 phần handler chung của endpoint cũ |

Không còn issue Major nào chưa xử lý. Ngoài danh sách issue, review có đủ Code Quality Report, Security Findings, Maintainability Issues, Refactoring Suggestions, Recommended Actions.

## 7. Known Issues, TECH DEBT và vùng rủi ro QA nên test kỹ

| ID | Nội dung | Gợi ý cho QA |
| --- | --- | --- |
| RV-04 | Nhận đề xuất **đồng thời** với việc tự đặt một slot trùng giờ ở bác sĩ khác có thể tạo lịch trùng giờ (kiểm trùng không khóa theo bệnh nhân) | Test đồng thời: `POST /api/offers/:id/accept` và `POST /api/appointments` cùng lúc |
| RV-05 | Vacancy đã đóng nhưng đề xuất còn `pending` thì việc nhận vẫn thành công | Test lại khi có T4 |
| RV-06 (phần cũ) | Endpoint cũ nhận body JSON hỏng vẫn trả thông báo kỹ thuật (lỗi có sẵn HT-GAP-06). API mới đã xử lý | Không coi là defect của task này |
| RV-08 | Test AC-05.2 phụ thuộc đồng hồ thật (1 giây) | Nếu CI chậm mà test fail, xem lại |
| CX-03 | Hạn so với `now()` lúc **bắt đầu giao dịch**; chờ kết nối CSDL lâu có thể biến yêu cầu đến đúng hạn thành quá hạn (lệch vài ms) | Thử dưới tải cao, sát hạn |
| D-1 | `slot_offers` có thêm cột `slot_end`, lệch so với Blueprint ENT-03 (CX-02) | Dữ liệu đề xuất tự tạo phải điền `slot_end` |
| L-1 | Chưa có T2 và T4, nên chưa có luồng đầu cuối "hủy lịch → đề xuất → nhận" | Kiểm thử đầu cuối phải chờ T2, T4; hiện dùng `npm run demo:offer` |
| L-2 | Chưa có nút Từ chối (T6), màn hình nhân viên xem đề xuất và thông báo (T7, T10) | Thông báo cho staff kiểm bằng bảng `notifications` |
| L-3 | Xác thực demo giả mạo được header (SR-04) | Chấp nhận trong phạm vi demo, không coi là defect |
| L-4 | Seed `--reset` xóa cả dữ liệu danh sách chờ | Chạy lại `npm run demo:offer` sau mỗi lần reset |

**Vùng rủi ro cần ưu tiên:**
1. Đồng thời: nhận hai lần, nhận cùng lúc với đặt trực tiếp, nhận đúng lúc hết hạn, nhận cùng lúc với tự đặt slot trùng giờ (RV-04).
2. Quyền sở hữu (AC-05.4), kể cả khi gửi kèm dữ liệu sai.
3. Đầu vào biên của `id`, `type` và body.
4. Slot bị sửa giờ, bị chặn hoặc đã có người đặt sau khi đề xuất được tạo.
5. Giao diện theo góc nhìn bệnh nhân: thấy đề xuất ngay khi mở ứng dụng, đếm ngược đúng, thông báo lỗi dễ hiểu, lịch hiện ngay sau khi nhận.

## 8. Development Quality Gate

### 8.1 Checklist kiểm tra chất lượng

| # | Hạng mục | Kết quả | Bằng chứng |
| --- | --- | --- | --- |
| 1 | Development Context đầy đủ | **Đạt** | `development-context.md` có đủ 9 nội dung: US / AC, BR, module và dữ liệu và API bị ảnh hưởng, service tái dùng, DTO và trạng thái, file cần xem, quy ước và ràng buộc, phụ thuộc và rủi ro, giả định (Q-T1 đến Q-T10 đã xác nhận); mỗi thành phần có căn cứ |
| 2 | Coding Plan hoàn thành | **Đạt** | `task-plan.md` (10 task, phụ thuộc, task được chọn, rủi ro, chiến lược test) và `tasks.md` (28 task cấp file, thay đổi API và migration) |
| 3 | Source Code hoàn chỉnh | **Đạt** | Đủ 28 task trong `tasks.md`; không có endpoint ngoài API-04, API-05; luồng nhận đề xuất chạy được trên giao diện, không có lỗi console |
| 4 | Unit Tests đạt | **Đạt** | 68/68 (14 hồi quy không sửa, 54 mới), 3 lần liên tiếp; độ phủ `offerService.js` 100% dòng; 10/10 đột biến bị bắt |
| 5 | Review Issues đã xử lý | **Đạt** | 25 issue qua 3 vòng: mọi issue Major đã sửa và có test; còn lại có quyết định rõ (TECH DEBT hoặc từ chối có lý do) |
| 6 | Coding Standards đáp ứng | **Đạt** | `npm run lint` 0 lỗi; tuân thủ quy ước và 8 nguyên tắc (`review-report.md` mục 1.2, 1.3) |
| 7 | Không có blocker hoặc rủi ro cao | **Đạt** | Không có Critical; rủi ro còn lại mức Low hoặc có từ trước, đã ghi ở mục 7 |

### 8.2 Tiêu chí hoàn thành của coding task

| # | Tiêu chí | Kết quả | Bằng chứng |
| --- | --- | --- | --- |
| 1 | Coding task thực hiện đúng phạm vi | **Đạt** | Chỉ có file của T1, T5 và phần tối thiểu của T7, T9 đã nêu ở `task-plan.md` mục 3; không có endpoint nào ngoài API-04, API-05 |
| 2 | BR và AC liên quan đã hiện thực | **Đạt** | 11/11 AC-05.x và AC-10.7 có code và test (`unit-test-report.md` mục 4). AC-05.10 nay đạt cả khi body không phải JSON (test #27) |
| 3 | Unit Tests đã thực thi và đạt | **Đạt** | `npm test` 68/68 (3 lần), `npm run lint` 0 lỗi; 14 test cũ vẫn đạt (NT-I) |
| 4 | Code Review đã hoàn thành | **Đạt** | 3 vòng, 25 issue, mỗi issue có Decision; mọi FIX NOW đã sửa và có test chứng minh |
| 5 | Không còn Critical Issue chưa xử lý | **Đạt** | Không có Critical; mọi Major (RV-01, CX-01, CX-02, CX-04, CR-02, CR-03) đã sửa |
| 6 | Hạn chế, giả định, rủi ro đã ghi nhận | **Đạt** | Mục 7; `development-context.md` mục 9 |

**Tóm tắt.** T5 hoàn chỉnh trong phạm vi đã chọn: API chấp nhận đề xuất an toàn khi có đồng thời, đủ 11 AC, mọi lỗi trả thông báo tiếng Việt không lộ chi tiết kỹ thuật; bệnh nhân thấy và nhận được đề xuất trên giao diện. Rủi ro còn lại là phạm vi đã chốt (chưa có T2, T4, T6) và vài TECH DEBT mức Low.

**Kết luận của AI: PASS, Ready for QA** cho phạm vi T5. QA kiểm thử API-04, API-05 ở mức API, tích hợp CSDL và giao diện bệnh nhân. Kiểm thử đầu cuối từ lúc hủy lịch phải chờ T2, T4.

## 9. Quyết định cuối cùng của Human

| Mục | Nội dung |
| --- | --- |
| Quyết định | **PASS, Ready for QA** (phạm vi T5) |
| Người quyết định | Developer / Tech Lead của nhóm |
| Ngoại lệ chấp nhận | RV-04, RV-05, RV-08, CX-03, RV-06 phần endpoint cũ (TECH DEBT); L-1, L-2 (phạm vi đã chốt) |
| Yêu cầu kèm theo | QA ưu tiên E2E theo góc nhìn bệnh nhân (mục 7, vùng rủi ro 5) và test đồng thời RV-04; báo Architect cập nhật Blueprint ENT-03 trước khi làm T4 |

## 10. Danh mục Development Package

| File | Bước |
| --- | --- |
| [task-plan.md](task-plan.md), [tasks.md](tasks.md) | Bước 0: Task Planning, Coding Plan cấp file |
| [development-context.md](development-context.md) | Bước 1: Development Context |
| [coding-log.md](coding-log.md) và mã nguồn `src/`, `public/`, `scripts/`, `tests/` | Bước 2: Coding |
| [unit-test-report.md](unit-test-report.md) | Bước 3: Unit Testing |
| [review-report.md](review-report.md) | Bước 4: Code Review |
| [api-specification.md](api-specification.md) | Hợp đồng API cho QA |
| [change-summary.md](change-summary.md) | Những gì đã đổi, những gì giữ nguyên |
| development-handoff.md (tài liệu này) | Bước 5: Quality Gate |
