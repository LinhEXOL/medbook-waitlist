# Unit Test Report: CT-02 "Tự động đề xuất khi slot trống"

WB-3, Activity 1, Bước 3 (AI-Assisted Unit Testing). Vai trò AI: Senior Software Engineer và Test Engineer. Test được viết từ Acceptance Criteria (`bai-nop/day2/activity1-requirement/AcceptanceCriteria.md`) và BR, không suy ra từ code (nguyên tắc VIII).

## 1. Cách chạy và môi trường

```bash
export DATABASE_URL="postgres://medbook:medbook@localhost:55432/medbook"   # CSDL thực hành, test XÓA dữ liệu
npm test                                                                    # node --test --test-concurrency=1 tests/*.test.js
node --test --test-concurrency=1 --experimental-test-coverage tests/*.test.js
```

- Kiểu test: tích hợp qua HTTP như `tests/api.test.js` (`node:test`, `node:assert/strict`, CSDL PostgreSQL thật, không mock). Mỗi test `reset` dữ liệu bằng seed.
- Vòng xử lý: test gọi `worker.tick()` trực tiếp để kết quả xác định; 1 test khói chạy `worker.start()` thật với chu kỳ 1 giây.
- Hết hạn: test đặt `expires_at` về quá khứ bằng SQL thay vì chờ 30 phút.
- **Giới hạn môi trường:** sandbox không có npm registry nên `express`, `pg` được thay bằng shim tối thiểu (ngoài repo). Kết quả dưới đây là của môi trường đó; nhóm phải chạy lại trên máy có `npm ci`.

## 2. Kết quả

| Lần chạy | Tổng | Pass | Fail | Thời gian |
|---|---|---|---|---|
| `npm test` trước review | 37 | 37 | 0 | khoảng 2,5 giây |
| `npm test` sau khi sửa issue review (CR-01, 02, 04, 10) | 40 | 40 | 0 | khoảng 2,6 giây |

14 test cũ trong `tests/api.test.js` không bị sửa và vẫn pass sau mỗi đợt triển khai.

### Độ bao phủ (dòng / nhánh / hàm), lần chạy 40 test

| File | Dòng | Nhánh | Hàm | Dòng chưa phủ chính |
|---|---|---|---|---|
| `src/services/offerService.js` | 88,1% | 86,2% | 90,0% | `handleVacancyFailure` (D-8), nhánh lỗi `23505` trong `processOpenVacancies` |
| `src/services/waitlistService.js` | 94,8% | 77,8% | 100% | vài nhánh kiểm ngày |
| `src/services/slotService.js` | 96,0% | 88,9% | 87,5% | `normalizeStatus` trạng thái sai |
| `src/worker.js` | 86,0% | 69,2% | 100% | nhánh log lỗi T1 / T3, `start()` khi đang tắt |
| `src/repositories/offerRepository.js` | 98,7% | 70,4% | 100% | |
| `src/repositories/waitlistRepository.js` | 95,5% | 73,9% | 93,3% | |
| `src/repositories/vacancyRepository.js` | 86,7% | 66,7% | 85,7% | `recordFailure`, nhánh lỗi `openVacancy` |
| `src/middleware/featureErrorHandler.js` | 70,8% | 60,0% | 100% | nhánh `23505` → 409 và 500 |
| `src/routes/offers.routes.js`, `waitlist.routes.js` | 97,5% / 100% | | | |
| **Tất cả file** | **91,28%** | **81,40%** | **86,67%** | |

## 3. Test case và dữ liệu

Dữ liệu chung: seed MedBook (5 bệnh nhân, 3 staff, 6 bác sĩ). Mỗi test tạo slot riêng ở ngày `current_date + 2` (bác sĩ 1, Tim mạch) đang có lịch của bệnh nhân 3, rồi hủy để tạo "lần trống"; mục chờ được tạo qua N-01 với khoảng ngày hôm nay đến +10 (giờ Việt Nam).

| # | Test (`tests/waitlist.test.js`) | AC / BR | Kết quả mong đợi | Kết quả |
|---|---|---|---|---|
| 1 | AC-05.1 hủy lịch tạo đề xuất và giữ chỗ slot | AC-05.1; BR-17, 22, 23, 35; N-06 | Phản hồi hủy không đổi; sau `tick` có 1 đề xuất hạn 30 phút; slot `booked`; slot không trong danh sách trống; đặt thường 409; staff thấy đề xuất kèm `slotId` | Pass |
| 2 | AC-05.2 thứ tự ưu tiên, cùng mức thì vào trước | AC-05.2, AC-05.10; BR-19 | Mức 1 vào trước được mời | Pass |
| 3 | AC-05.3 không có ứng viên | AC-05.3; BR-26, 44 | Slot `available`; lần trống `closed / unfilled_no_candidate`, có `closed_at` | Pass |
| 4 | AC-05.5 còn dưới 3 giờ | AC-05.5; BR-21, 32, 42 | Không đề xuất; lần trống `unfilled_near_start` (hoặc `invalid_slot` khi slot vắt qua nửa đêm) | Pass |
| 5 | AC-05.6 bỏ qua người trùng giờ | AC-05.6; BR-18 | Mời người kế tiếp | Pass |
| 6 | AC-05.7 bỏ qua người đang giữ đề xuất khác | AC-05.7; BR-20 | Slot thứ hai mời người kế tiếp | Pass |
| 7 | AC-05.8 / AC-05.11 mục chờ quá hạn / đã hủy | AC-05.8, AC-05.11; BR-18, 25, 28 | Không được xét; N-02 hiển thị `expired` | Pass |
| 8 | AC-05.12 hai `tick` đồng thời | AC-05.12; BR-40 | Mỗi slot, mỗi bệnh nhân tối đa 1 đề xuất chờ | Pass |
| 9 | AC-11.1 chấp nhận | AC-11.1, 11.2, 11.10; BR-24 | Lịch `booked` hình thức mặc định của mục chờ; mục chờ `scheduled`; lần trống `filled`; staff xác nhận được | Pass |
| 10 | AC-11.3 / AC-11.9 quyền và dữ liệu | AC-11.3, 11.9; BR-30, 31, 37 | 403 / 404 / 400 đúng thông báo; DTO không có `priority`, `note`, `createdBy`, `affected`, `patientId` | Pass |
| 11 | AC-11.5 / AC-06.4 quá hạn | AC-11.5, 06.4; BR-23 | Chấp nhận 409 "Đề xuất đã hết hạn", không tạo lịch; `tick` đánh dấu `expired` và mời người kế tiếp | Pass |
| 12 | AC-11.7 trùng giờ lúc chấp nhận | AC-11.7; BR-37 | 409 "Khung giờ không còn khả dụng"; đề xuất `declined / conflict`; mời người kế tiếp | Pass |
| 13 | AC-11.8 hai chấp nhận đồng thời | AC-11.8; BR-40 | Một 200, một 409; đúng 1 lịch | Pass |
| 14 | AC-11.11 staff mở lại slot đang giữ | AC-11.11; BR-34 | `PUT` 200 như cũ; đề xuất `revoked / slot_changed`; chấp nhận 409 | Pass |
| 15 | BR-22 chấp nhận chen với đặt thường | BR-22, 24; HT-BR-08 | Chấp nhận 200, đặt thường 409, chỉ người được đề xuất có lịch | Pass |
| 16 | AC-06.1 từ chối | AC-06.1, 05.4, 06.3; BR-17, 25 | Mời ngay người kế tiếp; người từ chối giữ mức và trạng thái `waiting`; không được mời lại slot đó; hết người thì slot `available` | Pass |
| 17 | AC-06.5 3 lần không phản hồi | AC-06.5; BR-25 | Mục chờ `cancelled / no_response` | Pass |
| 18 | AC-06.7 hết 5 lượt | AC-06.7; BR-21, 26 | Không mời lượt 6; lần trống `unfilled_max_offers`; slot `available` | Pass |
| 19 | AC-06.8 / AC-06.9 từ chối khi không còn chờ / sau hạn | AC-06.8, 06.9; BR-23, 37 | 409 đúng thông báo | Pass |
| 20 | AC-06.10 hai lần xử lý hết hạn đồng thời | AC-06.10; BR-40 | Đúng 1 đề xuất hết hạn, đúng 1 đề xuất mới | Pass |
| 21 | N-01 kiểm dữ liệu | US-01; BR-14, 15, 16, 36, 40 | 400 cho từng lỗi, 403 bệnh nhân gọi, 201 + lịch sử ưu tiên, 409 trùng, N-02 lọc trạng thái sai 400 | Pass |
| 22 | BR-17 thêm slot / mở lại slot chặn giờ | BR-17, 35; D-10 | Cả hai slot có đề xuất; phản hồi `POST /api/slots` vẫn `available` | Pass |
| 23 | `worker.start()` | D-6, ADR-009 | Vòng thật tạo đề xuất trong khoảng 3 giây | Pass |
| 24 | AC-11.11 (b) đổi giờ slot đang giữ (thêm sau review CR-01) | AC-11.11; BR-34; Q51 | Đề xuất `revoked`; slot `available`; không mời tiếp; đặt thường được | Pass |
| 25 | Chặn giờ slot đang giữ (thêm sau review CR-02) | BR-34 | Đề xuất `revoked`; slot giữ `booked` sau `tick`; không còn lần trống mở | Pass |
| 26 | Từ chối đề xuất của người khác (thêm sau review CR-04) | BR-31 | 403, đề xuất vẫn chờ | Pass |

## 4. Bảng AC → test

| AC | Test | Ghi chú |
|---|---|---|
| AC-05.1 | 1 | |
| AC-05.2 | 2 | |
| AC-05.3 | 3 | |
| AC-05.4 | 16 (một phần) | Kiểm "không mời lại slot đó" trong cùng lần trống; chưa có test lần trống thứ hai sau khi slot được đặt lại rồi trống lại |
| AC-05.5 | 4 | |
| AC-05.6 | 5 | |
| AC-05.7 | 6 | |
| AC-05.8 | 7 | |
| AC-05.9 | **Chưa có** | Cờ "bị ảnh hưởng" chỉ gán qua N-05 (US-09), ngoài phạm vi |
| AC-05.10 | 2 | |
| AC-05.11 | 7 | |
| AC-05.12 | 8 | Kiểm qua hai slot, hai bệnh nhân |
| AC-11.1, 11.2, 11.10 | 9 | |
| AC-11.3, 11.9 | 10 | |
| AC-11.4 | 16 | |
| AC-11.5 | 11 | |
| AC-11.6 | **Chưa có** | Thu hồi bởi staff (N-07, US-08) ngoài phạm vi |
| AC-11.7 | 12 | |
| AC-11.8 | 13 | |
| AC-11.11 | 14, 24, 25 | (a) mở lại, (b) đổi giờ, chặn giờ |
| AC-11.12 | **Chưa có** | AC gốc là chấp nhận đồng thời với thu hồi (N-07 ngoài phạm vi); test 15 kiểm biến thể chấp nhận đồng thời với đặt thường |
| AC-06.1, 06.3 | 16 | |
| AC-06.2 | **Chưa có** | Hủy mục chờ (N-04, N-13) ngoài phạm vi |
| AC-06.4 | 11 | |
| AC-06.5 | 17 | |
| AC-06.6 | **Chưa có** | Sát giờ khi mời người kế tiếp: cùng nhánh code với test 4 nhưng chưa có test riêng |
| AC-06.7 | 18 | |
| AC-06.8, 06.9 | 19 | |
| AC-06.10 | 20 | |
| AC-09.1..09.5 | **Chưa có** | US-09 ngoài phạm vi |

## 5. Test AI viết đúng / phải sửa

- Kịch bản thử ở batch 2 (không phải file test) kỳ vọng sai: mời lại bệnh nhân đã từ chối slot đó; đã sửa kịch bản theo BR-18.
- Test "AC-11.12" ban đầu gắn nhầm mã AC: AC-11.12 gốc là "chấp nhận đồng thời thu hồi", còn test thực ra kiểm "chấp nhận đồng thời đặt thường". Đã đổi tên test thành BR-22 và ghi AC-11.12 là chưa có test.
- Test AC-05.5 chấp nhận cả `invalid_slot` ngay từ đầu vì slot tạo lúc gần nửa đêm (giờ Việt Nam) có giờ kết thúc nhỏ hơn giờ bắt đầu và BR-42 xử lý trước; điều này làm test kém chặt vào khoảng 22:30 đến 24:00.

## 6. Mock, giả định, hạn chế

- Không mock dependency nào trong code; dùng CSDL thật. Shim `express` / `pg` của sandbox là hạn chế môi trường, không phải mock trong test.
- Chưa test: nhánh lỗi lặp lại của lần trống (D-8, `processing_error`), nhánh 500 của `featureErrorHandler`, khởi động lại giữa chừng (BR-39) ngoài phần seed không ghi đè; hiệu năng 500 mục chờ (BR-41); UI chưa được kiểm bằng trình duyệt.

## Human Review (Human điền)

- Các Unit Tests đã kiểm chứng đúng hành vi của coding task chưa? Đạt. Test gọi qua API và kiểm kết quả, gồm cả trường hợp đồng thời.
- Business Rules quan trọng đã được bao phủ chưa? Đạt. Các BR cốt lõi của CT-02 đều có test (bảng AC → test ở trên).
- Có test nào phụ thuộc vào implementation thay vì behavior không? Có vài test đặt `expires_at` bằng SQL và đọc bảng `slot_offers` trực tiếp. Nhóm chấp nhận vì không có cách khác để giả lập hết hạn 30 phút trong test.
- Có trường hợp quan trọng nào chưa được kiểm thử? Có, đã liệt kê ở mục 4 và 6; để lại cho Activity 2 (QA).
- Nhóm đã sẵn sàng chuyển sang Code Review chưa? Sẵn sàng.
