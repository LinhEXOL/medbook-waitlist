# API Specification: Waiting List (sau Activity 1, Session 3)

Tài liệu bổ sung cho `development-handoff.md` (QA cần để kiểm thử API). **Nguồn chuẩn là mã nguồn**: `src/routes/waitlist.routes.js`, `src/routes/offers.routes.js`, `src/services/waitlistService.js`, `src/services/offerService.js`, `src/middleware/featureErrorHandler.js`. Đối chiếu với hợp đồng thiết kế: `bai-nop/day2/activity2-architecture/ArchitectureBlueprint.md` mục 4.1 (nhóm không có thư mục `contracts/` của Spec-Kit).

## 1. Quy ước chung

| Nội dung | Giá trị |
|---|---|
| Base path | `/api` |
| Xác thực | Header `X-Demo-User-Id: <users.id>` (xác thực demo, ADR-002). Thiếu header: `401 { "error": "Thiếu tài khoản demo" }` (middleware cũ) |
| Phân quyền | Sai vai trò: `403 { "error": "Không đủ quyền" }` |
| Định dạng | Request JSON (`Content-Type: application/json`); thành công `{ "data": ... }`; lỗi `{ "error": "<tiếng Việt>" }` |
| Ngày, giờ | Ngày `YYYY-MM-DD`; giờ `HH:MI`; mốc thời gian (`expiresAt`, `createdAt`...) là chuỗi ISO 8601 UTC |
| Lỗi chung của endpoint mới | Vi phạm ràng buộc duy nhất chưa bắt riêng: `409 "Dữ liệu vừa được thay đổi bởi thao tác khác, vui lòng thử lại"`; lỗi khác: `500 "Lỗi hệ thống, vui lòng thử lại"` (chi tiết chỉ ghi log, không lộ SQL, BR-41) |

Tài khoản demo (mật khẩu `demo123`): staff `mai.staff@medbook.local` (id 2); bệnh nhân `an@` (user 1, patient 1), `linh@` (3, 2), `huy@` (4, 3), `nhi@` (5, 4), `nam@` (6, 5).

## 2. Endpoint mới

### N-01 `POST /api/staff/waitlist` (staff), US-01

Request:

```json
{
  "patientId": 4,
  "specializationId": 1,
  "doctorId": null,
  "fromDate": "2026-12-02",
  "toDate": "2026-12-12",
  "preferredType": "in_person",
  "priority": 2,
  "priorityReason": "Theo chỉ định BS. Hùng",
  "note": "Ưu tiên buổi sáng"
}
```

| Trường | Bắt buộc | Kiểm tra |
|---|---|---|
| `patientId` | Có | Phải có hồ sơ và tài khoản `patient` (BR-14) |
| `specializationId` | Có | Tồn tại |
| `doctorId` | Không | Tồn tại, thuộc chuyên khoa đã chọn |
| `fromDate`, `toDate` | Có | Ngày có thật; `toDate >= fromDate`; `toDate <=` hôm nay (giờ Việt Nam) + 30 ngày (BR-15) |
| `preferredType` | Không (mặc định `in_person`) | `in_person` / `online` |
| `priority` | Không (mặc định 3) | 1 Khẩn, 2 Cao, 3 Thường (BR-16) |
| `priorityReason` | Có | 1..200 ký tự; ghi vào lịch sử ưu tiên (BR-36) |
| `note` | Không | ≤ 200 ký tự, không ghi chẩn đoán |

Response `201`:

```json
{ "data": {
  "id": 1, "patientId": 4, "patientName": "Phạm Thảo Nhi", "patientPhone": "0901 000 004",
  "specializationId": 1, "specialization": "Tim mạch", "doctorId": null, "doctorName": null,
  "fromDate": "2026-12-02", "toDate": "2026-12-12", "preferredType": "in_person",
  "priority": 2, "affected": false, "note": "Ưu tiên buổi sáng", "status": "waiting",
  "cancelReason": null, "noResponseStreak": 0, "createdBy": 2, "createdAt": "2026-12-02 19:15",
  "appointmentWarning": false } }
```

Lỗi: `400` "Thiếu patientId" / "Thiếu specializationId" / "Thiếu fromDate" / "Thiếu toDate", "Ngày không hợp lệ", "Khoảng ngày không hợp lệ", "Đến ngày tối đa 30 ngày sau ngày tạo", "Ghi chú tối đa 200 ký tự", "Mức ưu tiên không hợp lệ", "Lý do sửa mức ưu tiên là bắt buộc, tối đa 200 ký tự", "Hình thức khám không hợp lệ", "Bệnh nhân phải có hồ sơ và tài khoản bệnh nhân", "Bác sĩ không thuộc chuyên khoa đã chọn"; `404` "Không tìm thấy chuyên khoa", "Không tìm thấy bác sĩ"; `409` "Bệnh nhân đã có mục chờ đang hoạt động cho chuyên khoa này".

### N-02 `GET /api/staff/waitlist?status=&specializationId=` (staff), US-02

- `status`: một hoặc nhiều giá trị cách nhau dấu phẩy trong `waiting, offered, scheduled, cancelled, expired`; mặc định `waiting,offered`. Sai: `400 "Trạng thái không hợp lệ"`.
- Response `200 { data: [entry như N-01] }`, sắp theo mức ưu tiên, cờ, thời điểm vào danh sách. Mục `waiting` đã quá `toDate` hiển thị `status: "expired"` (BR-28). `appointmentWarning: true` khi bệnh nhân có lịch `booked` / `confirmed` cùng chuyên khoa trong khoảng ngày (BR-38).

### N-06 `GET /api/staff/offers?status=&date=` (staff), US-07, US-18

- `status`: `pending, accepted, declined, expired, revoked` (nhiều giá trị cách dấu phẩy); không truyền: tất cả. `date`: ngày slot. Sai: `400 "Trạng thái không hợp lệ"`, `400 "Ngày không hợp lệ"`.
- Response `200`:

```json
{ "data": [ {
  "id": 1, "slotId": 13, "date": "2026-12-04", "startTime": "09:00", "endTime": "09:30",
  "doctorName": "BS. Phạm Mạnh Hùng", "room": "A-201", "patientName": "Phạm Thảo Nhi",
  "waitlistEntryId": 1, "status": "pending", "reason": null,
  "expiresAt": "2026-12-02T12:45:51.954Z", "createdAt": "2026-12-02T12:15:51.954Z",
  "respondedAt": null, "resolvedAt": null } ] }
```

`reason`: `patient` / `conflict` (với `declined`), `slot_changed` (với `revoked`). Giao diện staff dùng `slotId` của đề xuất `pending` để gắn nhãn "Đang giữ cho đề xuất".

### N-09 `GET /api/my-offers?status=` (patient), US-10, US-19

- Chỉ trả đề xuất của bệnh nhân đang đăng nhập (BR-31), mới nhất trước. `status` như N-06.
- Response `200` (BR-30: không có mức ưu tiên, cờ, ghi chú, người tạo, mã bệnh nhân):

```json
{ "data": [ {
  "id": 1, "status": "pending", "reason": null,
  "doctorName": "BS. Phạm Mạnh Hùng", "specialization": "Tim mạch", "room": "A-201",
  "date": "2026-12-04", "startTime": "09:00", "endTime": "09:30",
  "expiresAt": "2026-12-02T12:45:51.954Z", "defaultType": "in_person",
  "createdAt": "2026-12-02T12:15:51.954Z", "respondedAt": null } ] }
```

`reason` chỉ có giá trị `conflict` (chấp nhận thất bại vì trùng giờ), các lý do khác ẩn.

### N-10 `POST /api/my-offers/:id/accept` (patient), US-11

Request: `{ "type": "online" }` hoặc `{}` (dùng hình thức của mục chờ, BR-37).

Response `200`:

```json
{ "data": {
  "offer": { "id": 1, "status": "accepted", "...": "như N-09" },
  "appointment": { "id": 3, "patientId": 4, "slotId": 13, "status": "booked", "type": "online",
                   "...": "như phản hồi HT-API-12" } } }
```

Thứ tự kiểm và lỗi:

| Thứ tự | Điều kiện | Mã | Thông báo |
|---|---|---|---|
| 1 | Không có đề xuất | 404 | Không tìm thấy đề xuất |
| 2 | Không phải của bệnh nhân | 403 | Không đủ quyền |
| 3 | `type` không thuộc `in_person` / `online` | 400 | Hình thức khám không hợp lệ |
| 4 | Đề xuất không còn `pending` (đã chấp nhận, từ chối, hết hạn, thu hồi) | 409 | Đề xuất không còn chờ phản hồi |
| 5 | Quá `expiresAt` (kể cả khi vòng xử lý chưa đánh dấu) | 409 | Đề xuất đã hết hạn |
| 6 | Slot không còn giữ đúng đề xuất (BR-34) | 409 | Khung giờ không còn khả dụng |
| 7 | Bệnh nhân có lịch khác giao giờ: đề xuất chuyển `declined / conflict`, mời người kế tiếp (BR-37) | 409 | Khung giờ không còn khả dụng |

Hai yêu cầu chấp nhận đồng thời: đúng một `200`, yêu cầu còn lại `409`.

### N-11 `POST /api/my-offers/:id/decline` (patient), US-12

Request `{}`. Response `200 { data: offer (như N-09, status "declined") }`. Lỗi: như N-10 bước 1, 2, 4, 5. Sau khi từ chối, hệ thống mời ngay người kế tiếp (không chờ chu kỳ); người từ chối giữ vị trí nhưng không được mời lại slot đó (BR-25).

## 3. Endpoint cũ có hành vi nội bộ thay đổi (hợp đồng giữ nguyên)

| Endpoint | Request / response / mã lỗi | Thay đổi hành vi |
|---|---|---|
| HT-API-16 `POST /api/appointments/:id/cancel` | Không đổi | Ghi "lần trống" trong cùng giao dịch; trong khoảng 10 giây sau, nếu có ứng viên, slot chuyển `booked` (giữ chỗ) và một đề xuất được tạo. Lỗi ghi lần trống trả `500 "Lỗi hệ thống, vui lòng thử lại"` |
| HT-API-10 `POST /api/slots` | Không đổi (`201`, slot `available`) | Ghi lần trống `slot_created`; slot có thể chuyển giữ chỗ sau đó |
| HT-API-11 `PUT /api/slots/:id` | Không đổi (thứ tự lỗi 400 / 409 / 404 giữ như cũ) | Chạy trong giao dịch có khóa dòng. Mở lại slot `booked` → ghi lần trống `slot_reopened`. Slot đang giữ cho đề xuất bị mở lại / chặn giờ / đổi giờ → đề xuất `revoked` (`slot_changed`), lần trống đóng; riêng chỉ đổi giờ thì slot trở về `available` |
| HT-API-12 `POST /api/appointments` | Không đổi | Slot đang giữ cho đề xuất là `booked` nên trả `409 "Khung giờ đã được đặt"` |
| HT-API-07, 08, 09, 06 | Không đổi | Slot đang giữ không xuất hiện trong danh sách trống, không được đếm trong `availableSlots` |

## 4. Tác vụ nền (không phải HTTP)

`src/worker.js` `tick()` chạy mỗi `WAITLIST_TICK_SECONDS` giây trong tiến trình web: T1 đánh dấu đề xuất quá hạn `expired` (3 lần liên tiếp thì mục chờ `cancelled / no_response`); T3 xét các lần trống đang mở không có đề xuất chờ, theo giờ bắt đầu slot sớm hơn trước.

## 5. Khác biệt so với Blueprint mục 4.1

| Nội dung | Blueprint | Code | Ghi chú |
|---|---|---|---|
| N-03, N-04, N-05, N-07, N-08, N-12, N-13 | Có | **Chưa có** | Ngoài coding task đã chọn (CT-05 N-07, CT-06, CT-07, CT-08) |
| Thông báo khi chấp nhận đề xuất đã bị thu hồi | AC-11.6 / AC-11.11 ghi "Khung giờ không còn khả dụng" | "Đề xuất không còn chờ phản hồi" (theo BR-37 / Q42) | Mâu thuẫn tài liệu, CR-03: nhóm quyết giữ theo BR-37 |
| Pha T2 (hết hạn mục chờ, BR-28) | Có trong `tick()` | Không có | N-02 vẫn hiển thị `expired`; truy vấn chọn ứng viên tự loại mục quá hạn |
| N-01 lý do mức ưu tiên | `priorityReason` | `priorityReason` bắt buộc cả khi để mặc định mức 3 | Theo BR-36 "mỗi lần gán" |
