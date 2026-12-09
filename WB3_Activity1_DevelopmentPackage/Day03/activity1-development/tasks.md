# Tasks: T5 Bệnh nhân chấp nhận đề xuất (kèm T1, phần tối thiểu của T7 và T9)

**Coding Plan chi tiết tới cấp file.** Tách từ task được chọn ở `task-plan.md` mục 3. Mỗi task chỉ rõ file thêm hoặc sửa, endpoint, bảng dữ liệu và AC / BR làm căn cứ.

**Cách đọc:**
- `[P]`: làm song song được với task khác cùng nhóm (khác file, không phụ thuộc nhau).
- `[x]`: đã xong, có test hoặc kiểm tra thủ công làm bằng chứng.
- Nhóm được làm theo thứ tự. Nhóm 1, 2 là nền tảng, phải xong trước các nhóm sau.

**Tổng quan:** 28 task, chạm 29 file (11 file mới, 18 file sửa), 4 bảng mới, 2 endpoint mới, 0 endpoint cũ bị đổi hợp đồng.

## Nhóm 1: Chuẩn bị

- [x] **T5-01** Sửa `package.json`: script `test` chạy tuần tự (`--test-concurrency=1`) vì hai file test dùng chung một CSDL và cùng reset dữ liệu. *task-plan R-4*
- [x] **T5-02** Sửa `docker-compose.yml`, `src/db/pool.js`: cổng PostgreSQL trên máy thật đổi 55432 thành 15432 (55432 nằm trong dải cổng Windows giữ chỗ); giá trị mặc định của `DATABASE_URL` đổi theo. *coding-log #5*

## Nhóm 2: Nền tảng dữ liệu (T1)

- [x] **T5-03** Sửa `src/db/migrate.js`, thêm bảng `waitlist_entries` (ENT-01) và chỉ mục duy nhất từng phần `one_waiting_entry_per_patient_specialization` (DC-4), chỉ mục `waitlist_entries_status_specialization`. *BR-08, BR-26, BR-28*
- [x] **T5-04** Sửa `src/db/migrate.js`, thêm bảng `slot_vacancies` (ENT-02) và chỉ mục `one_open_vacancy_per_slot` (DC-3). *BR-13*
- [x] **T5-05** Sửa `src/db/migrate.js`, thêm bảng `slot_offers` (ENT-03) có ảnh chụp `slot_date`, `slot_start`, `slot_end`; chỉ mục `one_pending_offer_per_slot` (DC-1), `one_pending_offer_per_patient` (DC-2), `slot_offers_vacancy_patient`. Thêm `alter table ... add column if not exists slot_end` cho CSDL tạo trước khi có cột này. *BR-04, BR-18, BR-23; CX-02*
- [x] **T5-06** Sửa `src/db/migrate.js`, thêm bảng `notifications` (ENT-04) có ràng buộc đúng một người nhận. *BR-20*
- [x] **T5-07** Sửa `src/db/migrate.js`, thêm chỉ mục `appointments_patient` trên bảng cũ để kiểm trùng giờ nhanh (DC-10). Không đổi cột hay ràng buộc của bảng cũ. *BR-17; NT-I*

## Nhóm 3: Repository

- [x] **T5-08** [P] Tạo `src/repositories/offerRepository.js`: `findById`, `findForUpdate` (kèm cờ `expired` tính trong CSDL), `markAccepted`, `markExpired` (cả hai chỉ đổi khi còn `pending`). *BR-04, DC-6*
- [x] **T5-09** [P] Tạo `src/repositories/vacancyRepository.js`: `findForUpdate`, `close`. *DC-7*
- [x] **T5-10** [P] Tạo `src/repositories/waitlistRepository.js`: `markFulfilled` (chỉ đổi lượt chờ `waiting` của đúng bệnh nhân, có `returning`). *BR-28; CX-04*
- [x] **T5-11** [P] Tạo `src/repositories/notificationRepository.js`: `create`. *BR-20*
- [x] **T5-12** [P] Sửa `src/repositories/slotRepository.js`: `findForUpdate` trả thêm `date`, `start_time`, `end_time` dạng chuỗi để so với ảnh chụp. Chỉ thêm cột, người gọi cũ không đổi. *BR-23*
- [x] **T5-13** [P] Sửa `src/repositories/appointmentRepository.js`: thêm `hasOverlappingActive(client, { patientId, slotId })`; `findDetailedById` nhận thêm `client` tùy chọn để đọc trong giao dịch. Gọi cũ không đổi. *BR-17, BR-E02; CX-05*

## Nhóm 4: Service, route, xử lý lỗi (T5)

- [x] **T5-14** Sửa `src/errors.js`: `httpError` đánh dấu `isAppError = true` để bộ xử lý lỗi mới biết thông báo nào được trả cho client. Handler chung cũ không dùng cờ này nên không đổi hành vi. *AC-05.10*
- [x] **T5-15** Tạo `src/services/offerService.js`, hàm `acceptOffer`: kiểm mã đề xuất (400) → tồn tại (404) → chủ sở hữu (403) → hình thức khám (400); khóa vacancy → đề xuất → slot; kiểm trạng thái, hạn, slot còn trống, giờ khám chưa đổi, trùng giờ (409); ghi slot, lịch hẹn, đề xuất, lượt chờ, vacancy, thông báo trong một giao dịch; đọc chi tiết lịch trước khi commit; đổi `23505` thành 409. *AC-05.1 đến AC-05.11, AC-10.7; BR-04, BR-06, BR-15, BR-17, BR-19, BR-20, BR-23, BR-24, BR-27, BR-28, BR-E03, BR-E09*
- [x] **T5-16** Tạo `src/routes/waitlist.routes.js`: **API-05** `POST /api/offers/:id/accept` cho `patient`; chỉ lấy `req.params.id`, `req.body.type`, `req.user.patientId`, không ghép `...req.body`. *AC-05.4; HT-GAP-07*
- [x] **T5-17** Tạo `src/middleware/featureErrorHandler.js` và sửa `server.js`: gắn router mới trước handler 404; gắn bộ xử lý lỗi riêng cho `/api/offers` và `/api/my-offers` (lỗi nghiệp vụ giữ thông báo, body không phải JSON trả 400 chung, lỗi khác trả 500 chung). 16 endpoint cũ vẫn dùng handler chung. *AC-05.10; NT-I; RV-06*

## Nhóm 5: Xem đề xuất (phần tối thiểu của T7)

- [x] **T5-18** Sửa `src/repositories/offerRepository.js`: `listForPatient` chỉ chọn cột bệnh nhân được thấy; đề xuất `pending` đã quá hạn hiển thị là `expired` mà không ghi CSDL. *US-04; BR-24*
- [x] **T5-19** Sửa `src/services/offerService.js` (`listMyOffers`) và `src/routes/waitlist.routes.js`: **API-04** `GET /api/my-offers` cho `patient`. *US-04; BR-24, BR-E09*

## Nhóm 6: Giao diện bệnh nhân (phần tối thiểu của T9)

- [x] **T5-20** Sửa `public/index.html`: khu "Đề xuất cho tôi" ở đầu trang bệnh nhân. *US-04; CMP-13*
- [x] **T5-21** [P] Sửa `public/js/state.js` (nhãn trạng thái đề xuất), `public/js/ui.js` (`offerChip`, `clockTime`, `remainingText`, `tickCountdowns`), `public/styles.css` (thẻ đề xuất). *US-04; BR-25*
- [x] **T5-22** Sửa `public/js/views/patient.js`: `loadMyOffers` (đề xuất đang chờ, đếm ngược, chọn hình thức khám mặc định trực tiếp, nút "Nhận lịch này"; đề xuất trước đây kèm giải thích) và `acceptOffer` (gọi API-05, tải lại cả trang dù thành công hay thất bại). *US-05; BR-27*
- [x] **T5-23** Sửa `public/js/main.js`: mục "Đề xuất cho tôi" trên thanh điều hướng, nút "Tải lại", đồng hồ đếm ngược mỗi giây, hỏi lại máy chủ 15 giây một lần. *CMP-13*

## Nhóm 7: Dữ liệu demo

- [x] **T5-24** Tạo `scripts/demo-offer.js` và script `demo:offer` trong `package.json`: tạo slot 3 ngày sau không giao giờ với slot của bác sĩ và lịch của bệnh nhân, lượt chờ, vacancy, đề xuất `pending` hạn 15 phút; từ chối tạo nếu bệnh nhân đã có đề xuất chờ (DC-2). *BR-11; task-plan A-1*

## Nhóm 8: Kiểm thử

- [x] **T5-25** Tạo `tests/waitlist.test.js`: 36 test tích hợp qua HTTP trên CSDL thật, tên theo mã AC / BR; precondition tạo bằng SQL. Chạy lại 14 test hồi quy trong `tests/api.test.js` (không sửa). *NT-I, NT-VIII*
- [x] **T5-26** Tạo `tests/waitlist.unit.test.js`: 18 test đơn vị có mock (pool, repository, response) cho nhánh lỗi `23505`, thứ tự commit / rollback, đọc lịch trong giao dịch, thứ tự kiểm tra, bộ xử lý lỗi. Thêm script `test:coverage`. *RV-07, CX-05, AC-05.10*

## Nhóm 9: Tài liệu dự án

- [x] **T5-27** Sửa `README.md`, `MEDBOOK.md` (API mới, cổng 15432, cách chạy demo), `doc/data-model.md` (mục 10: 4 bảng mới), `doc/backend-flows.md` (mục 8, 9: luồng API-05, API-04). *NT-VII*
- [x] **T5-28** Đặt Specification Package vào `doc/specs/waitlist-feature.md` theo WB-3 (Context & Scope, Frozen BR, US & AC, DDL, API Contract, Component → File, NFR, Open Questions, Handoff Checklist, Phụ lục 38 AC), cập nhật AC-04.1 → AC-04.4 và DDL theo code thật. *NT-VI, NT-VII*

## Phụ thuộc giữa các nhóm

```mermaid
flowchart LR
  N1[Nhóm 1 Chuẩn bị] --> N2[Nhóm 2 Dữ liệu T1]
  N2 --> N3[Nhóm 3 Repository]
  N3 --> N4[Nhóm 4 Service, route T5]
  N3 --> N5[Nhóm 5 API-04]
  N4 --> N6[Nhóm 6 Giao diện]
  N5 --> N6
  N2 --> N7[Nhóm 7 Demo]
  N4 --> N8[Nhóm 8 Kiểm thử]
  N5 --> N8
  N7 --> N8
  N8 --> N9[Nhóm 9 Tài liệu]
```

## Thay đổi API

| Endpoint | Loại | Task |
| --- | --- | --- |
| API-04 `GET /api/my-offers` | Mới (phần tối thiểu của T7) | T5-19 |
| API-05 `POST /api/offers/:id/accept` | Mới | T5-16 |
| 16 endpoint cũ | Giữ nguyên request, response, mã lỗi | |
| API-01, 02, 03, 06, 07 | Chưa làm (T3, T6, T7) | |

## Thay đổi cơ sở dữ liệu

| Đối tượng | Loại | Task |
| --- | --- | --- |
| `waitlist_entries`, `slot_vacancies`, `slot_offers`, `notifications` | Bảng mới | T5-03 đến T5-06 |
| `one_pending_offer_per_slot`, `one_pending_offer_per_patient`, `one_open_vacancy_per_slot`, `one_waiting_entry_per_patient_specialization` | Chỉ mục duy nhất từng phần | T5-03 đến T5-05 |
| `waitlist_entries_status_specialization`, `slot_offers_vacancy_patient` | Chỉ mục tra cứu trên bảng mới | T5-03, T5-05 |
| `appointments_patient` | Chỉ mục trên bảng cũ | T5-07 |
| Cột, CHECK, khóa của bảng cũ | Không đổi | |

## Danh sách file

| File | Mới / Sửa | Task |
| --- | --- | --- |
| `src/repositories/offerRepository.js` | Mới | T5-08, T5-18 |
| `src/repositories/vacancyRepository.js` | Mới | T5-09 |
| `src/repositories/waitlistRepository.js` | Mới | T5-10 |
| `src/repositories/notificationRepository.js` | Mới | T5-11 |
| `src/services/offerService.js` | Mới | T5-15, T5-19 |
| `src/routes/waitlist.routes.js` | Mới | T5-16, T5-19 |
| `src/middleware/featureErrorHandler.js` | Mới | T5-17 |
| `scripts/demo-offer.js` | Mới | T5-24 |
| `tests/waitlist.test.js` | Mới | T5-25 |
| `tests/waitlist.unit.test.js` | Mới | T5-26 |
| `src/db/migrate.js` | Sửa | T5-03 đến T5-07 |
| `src/db/pool.js` | Sửa (cổng mặc định) | T5-02 |
| `src/errors.js` | Sửa (thêm cờ) | T5-14 |
| `src/repositories/slotRepository.js` | Sửa (thêm cột trả về) | T5-12 |
| `src/repositories/appointmentRepository.js` | Sửa (thêm hàm, thêm tham số tùy chọn) | T5-13 |
| `server.js` | Sửa | T5-17 |
| `package.json` | Sửa (script) | T5-01, T5-24, T5-26 |
| `docker-compose.yml` | Sửa (cổng) | T5-02 |
| `public/index.html`, `public/js/main.js`, `public/js/state.js`, `public/js/ui.js`, `public/js/views/patient.js`, `public/styles.css` | Sửa | T5-20 đến T5-23 |
| `README.md`, `MEDBOOK.md`, `doc/data-model.md`, `doc/backend-flows.md` | Sửa | T5-27 |

File giữ nguyên hoàn toàn: xem `change-summary.md` mục 4.
