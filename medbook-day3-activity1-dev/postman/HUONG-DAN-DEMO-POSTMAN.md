# Hướng dẫn demo API bằng Postman

Bộ request demo tính năng **Danh sách chờ và Đề xuất lịch khám** (Day03, Activity 1).

- File collection: `postman/MedBook-Waitlist.postman_collection.json`
- 23 request, 35 kiểm tra tự động (tab Test Results trong Postman)

## 1. Chạy app

Trong folder `medbook-day3-activity1-dev` (nhánh `feature/waitlist`):

```bash
docker compose up --build
```

Đợi log báo `MedBook đang chạy tại http://localhost:4300`.

## 2. Nạp dữ liệu mẫu (làm lại trước MỖI lần demo)

Mở một terminal khác, cùng folder:

```bash
docker compose exec app npm run db:seed:demo
```

Lệnh này xóa dữ liệu cũ, nạp lại bác sĩ, bệnh nhân, slot gốc và thêm sẵn danh sách chờ:

| Bệnh nhân | Chuyên khoa | Mức ưu tiên | Trạng thái |
|---|---|---|---|
| Trần Hà Linh | Tai mũi họng | 1 · Khẩn | Đang chờ |
| Lê Quang Huy | Da liễu (BS. Nguyễn Thu Mai) | 2 | Đang chờ |
| Nguyễn Minh An | Tim mạch | 3 · Thường | Đang chờ |
| Đỗ Hoàng Nam | Nhi khoa (khám online) | 3 · Thường | Đang chờ |
| Lê Quang Huy | Cơ xương khớp | 3 | Đã hủy |

Phạm Thảo Nhi cố ý chưa có trong danh sách: request 1.3 sẽ thêm Nhi lúc demo.

## 3. Import vào Postman

Postman, bấm **Import**, chọn file `MedBook-Waitlist.postman_collection.json`.

Không cần tạo environment. Các biến nằm sẵn trong collection (tab Variables):

| Biến | Giá trị | Ý nghĩa |
|---|---|---|
| `baseUrl` | `http://localhost:4300` | Địa chỉ server |
| `staffUserId` | `2` | Điều phối viên Mai |
| `nhiUserId` | `5` | Bệnh nhân Phạm Thảo Nhi |
| `anUserId` | `1` | Bệnh nhân Nguyễn Minh An |
| `workerWaitMs` | `6000` | Thời gian chờ worker gửi đề xuất sau khi tạo slot |

Ngày (`today`, `tomorrow`, `in14days`) tự tính theo giờ Việt Nam mỗi lần gửi request, nên demo ngày nào cũng chạy được.
Đăng nhập demo bằng header `X-Demo-User-Id`, đã gắn sẵn trong từng request.

## 4. Kịch bản demo

Chạy lần lượt từng request (bấm **Send**), hoặc chuột phải vào collection, chọn **Run collection** để chạy hết một lượt.

| Folder | Nội dung | Điểm nhấn khi trình bày |
|---|---|---|
| 0. Chuẩn bị | Health check, danh sách tài khoản demo | Server và database đã sẵn sàng |
| 1. Staff quản lý danh sách chờ | Xem, lọc, thêm Nhi (mức 1 · Khẩn) và 3 lỗi: trùng (409), thiếu lý do ưu tiên (400), bệnh nhân gọi API staff (403) | US-01, US-02, BR-15, BR-36 |
| 2. Bệnh nhân chấp nhận | Staff tạo slot BS. Phạm Mạnh Hùng, worker tự mời Nhi (mức ưu tiên cao nhất), Nhi chấp nhận, lịch xuất hiện trong "Lịch của tôi" | Hệ thống **tự** chọn người phù hợp, không cần staff gọi điện |
| 3. Bệnh nhân từ chối | Slot BS. Hoàng Anh Tuấn được mời cho An, An từ chối, An quay lại hàng chờ | US-12, từ chối không mất chỗ trong hàng |
| 4. Lỗi đầu vào | Ngày sai (400), đề xuất không tồn tại (404), thiếu đăng nhập (401) | Lỗi trả mã rõ ràng, không lỗi 500 |

Request 2.1 và 3.1 (tạo slot) tự chờ khoảng 6 giây để worker kịp gửi đề xuất.
Nếu bước 2.2, 2.3 hoặc 3.2 báo "chưa có đề xuất", đợi vài giây rồi bấm Send lại.

Có thể mở song song giao diện web http://localhost:4300 (mật khẩu `demo123`) để khán giả thấy slot chuyển sang "Đang giữ cho đề xuất" và thẻ đề xuất có đếm ngược.

## 5. Demo lại từ đầu

Chạy lại lệnh ở mục 2. Nếu không nạp lại, request 1.3 sẽ báo 409 (Nhi đã có mục chờ).

## Danh sách API mới

| Mã | Method | URL | Vai trò |
|---|---|---|---|
| N-01 | POST | `/api/staff/waitlist` | staff |
| N-02 | GET | `/api/staff/waitlist?status=` | staff |
| N-06 | GET | `/api/staff/offers?status=&date=` | staff |
| N-09 | GET | `/api/my-offers?status=` | bệnh nhân |
| N-10 | POST | `/api/my-offers/:id/accept` | bệnh nhân |
| N-11 | POST | `/api/my-offers/:id/decline` | bệnh nhân |

Chi tiết từng API xem `Day03/activity1-development/api-specification.md`.
