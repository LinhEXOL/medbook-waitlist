# Change Summary: Những gì đã thay đổi và những gì giữ nguyên

**Phạm vi:** T5 "Bệnh nhân chấp nhận đề xuất", kèm T1 và phần tối thiểu của T7 (API-04), T9 (nút Nhận).
**So sánh:** nhánh `feature/waitlist` với mã nguồn gốc của dự án.

## 1. Tổng quan

| Hạng mục | Số lượng |
| --- | --- |
| File mã nguồn, cấu hình, test, tài liệu kỹ thuật bị ảnh hưởng | 29 (11 mới, 18 sửa) |
| Dòng thêm / xóa ở mã nguồn và cấu hình (không tính test, tài liệu) | 798 / 10 |
| Dòng thêm ở test | 869 |
| Bảng CSDL mới | 4 |
| Bảng CSDL cũ bị đổi cột, CHECK hoặc khóa | 0 |
| Endpoint mới | 2 (API-04, API-05) |
| Endpoint cũ bị đổi request, response hoặc mã lỗi | 0 / 16 |
| Test cũ bị sửa | 0 / 14 |
| Test mới | 54 (36 tích hợp, 18 đơn vị có mock) |
| Dependency mới | 0 |

## 2. File mới (11)

| File | Vai trò |
| --- | --- |
| `src/repositories/offerRepository.js` | Đọc, khóa, đổi trạng thái đề xuất; danh sách đề xuất của bệnh nhân |
| `src/repositories/vacancyRepository.js` | Khóa và đóng lần trống |
| `src/repositories/waitlistRepository.js` | Kết thúc lượt chờ khi nhận |
| `src/repositories/notificationRepository.js` | Ghi thông báo trong ứng dụng |
| `src/services/offerService.js` | `acceptOffer` (API-05), `listMyOffers` (API-04) |
| `src/routes/waitlist.routes.js` | API-04, API-05 |
| `src/middleware/featureErrorHandler.js` | Xử lý lỗi riêng cho API mới, không lộ chi tiết kỹ thuật |
| `scripts/demo-offer.js` | Tạo đề xuất demo khi chưa có Offer Engine |
| `tests/waitlist.test.js` | 36 test tích hợp |
| `tests/waitlist.unit.test.js` | 18 test đơn vị có mock |
| `doc/specs/waitlist-feature.md` | Specification Package (SPEC-01) đặt vào repo theo WB-3: 9 mục và Phụ lục 38 AC |

## 3. File sửa (18) và mức độ sửa

| File | Thay đổi | Ảnh hưởng tới hành vi cũ |
| --- | --- | --- |
| `src/db/migrate.js` | Nối thêm 4 bảng, 6 chỉ mục trên bảng mới, 1 chỉ mục trên `appointments` | Không đổi bảng cũ |
| `src/db/pool.js` | Cổng mặc định 55432 thành 15432 | Chỉ khi không đặt `DATABASE_URL` |
| `docker-compose.yml` | Cổng máy thật của PostgreSQL 15432 | Đổi cổng kết nối từ máy thật |
| `src/errors.js` | `httpError` thêm cờ `isAppError` | Không (handler chung không dùng cờ này) |
| `src/repositories/slotRepository.js` | `findForUpdate` trả thêm `date`, `start_time`, `end_time` | Không (người gọi cũ chỉ dùng `status`) |
| `src/repositories/appointmentRepository.js` | Thêm `hasOverlappingActive`; `findDetailedById` nhận thêm `client` tùy chọn | Không (gọi cũ không truyền `client`) |
| `server.js` | Gắn router mới trước handler 404; gắn bộ xử lý lỗi riêng cho `/api/offers`, `/api/my-offers` | Không (endpoint cũ vẫn dùng handler chung, có test hồi quy) |
| `package.json` | Script `test` chạy tuần tự; thêm `test:coverage`, `demo:offer` | Không (14 test cũ vẫn đạt) |
| `public/index.html`, `js/main.js`, `js/state.js`, `js/ui.js`, `js/views/patient.js`, `styles.css` | Khu "Đề xuất cho tôi" ở đầu trang bệnh nhân | Màn hình cũ giữ nguyên; thêm một mục trên thanh điều hướng của bệnh nhân |
| `README.md`, `MEDBOOK.md` | API mới, cổng 15432, cách chạy demo | Không |
| `doc/data-model.md`, `doc/backend-flows.md` | Thêm mục mới ở cuối | Không sửa nội dung cũ |

## 4. File giữ nguyên hoàn toàn

| Nhóm | File |
| --- | --- |
| Hạ tầng | `Dockerfile`, `.env.example`, `.eslintrc.json`, `src/db/seed.js` |
| Dùng chung | `src/utils/validate.js` |
| Xác thực, phân quyền | `src/middleware/demoAuth.js`, `src/middleware/requireRole.js`, `src/services/authService.js` |
| Service, repository cũ | `src/services/appointmentService.js`, `src/services/slotService.js`, `src/repositories/doctorRepository.js`, `src/repositories/userRepository.js` |
| Router cũ | `src/routes/auth.routes.js`, `doctors.routes.js`, `appointments.routes.js` |
| Test cũ | `tests/api.test.js` |
| Frontend | `public/js/api.js`, `public/js/views/login.js`, `public/js/views/staff.js` |
| Tài liệu | `doc/adr/001` đến `007`, `doc/adr/README.md`, `doc/cicd.md`, `doc/prod.md` |

## 5. Hành vi người dùng thấy khác đi

| Người dùng | Trước | Sau |
| --- | --- | --- |
| Bệnh nhân có đề xuất | Không có cách nào biết hay nhận đề xuất | Thấy đề xuất ở đầu trang, có giờ khám, hạn trả lời và đếm ngược; bấm "Nhận lịch này" là có lịch, lịch hiện ngay trong "Lịch của tôi" |
| Bệnh nhân bấm nhận khi đã quá hạn, khung giờ bị sửa, slot đã có người, hoặc bản thân có lịch trùng giờ | Không áp dụng | Nhận thông báo tiếng Việt nói rõ lý do; không có lịch nào được tạo |
| Bệnh nhân khác xem slot đang được mời | Thấy slot trống | Vẫn thấy slot trống và đặt được (BR-15: không giữ slot khi chờ phản hồi); ai bấm trước thì được |
| Nhân viên | Không có | Nhận thông báo trong bảng `notifications` khi bệnh nhân nhận đề xuất (chưa có màn hình xem, thuộc T7) |

## 6. Chưa làm trong lần này

T2 (ghi lần trống khi hủy lịch), T3 (staff thêm, xem danh sách chờ), T4 (Offer Engine), T6 (từ chối, hết hạn tự động), T8 (khởi động engine), T10 (giao diện nhân viên); phần còn lại của T7 (API-03, API-07) và T9 (nút Từ chối). Chi tiết ở `coding-log.md` và `development-handoff.md`.
