# API Specification: phạm vi T5 (kèm T1, phần tối thiểu của T7)

**Nguồn chuẩn:** mã nguồn `src/routes/waitlist.routes.js`, `src/services/offerService.js`, `src/middleware/featureErrorHandler.js`. Đã đối chiếu với Blueprint `04-architecture-blueprint.md` mục 4 (API-04, API-05).

Các request và response mẫu dưới đây được chạy trên server thật với dữ liệu mẫu của dự án. Các mốc thời gian (`createdAt`, `expiresAt`, `respondedAt`) được thay bằng ký hiệu trong `< >` vì thay đổi theo lần chạy.

**Quy ước chung**

| Mục | Giá trị |
| --- | --- |
| Xác thực | Header `X-Demo-User-Id: <user id>` (middleware có sẵn) |
| Content-Type | `application/json` |
| Thành công | `{ "data": ... }` |
| Lỗi | `{ "error": "<thông báo tiếng Việt>" }`. Không bao giờ chứa câu SQL, tên bảng, tên ràng buộc hay lỗi phân tích JSON (AC-05.10) |
| Thời gian | Ngày `YYYY-MM-DD`, giờ `HH:MI` (giờ Việt Nam, BR-25); mốc thời gian ISO 8601 UTC |

## 1. Endpoint mới

### API-05 `POST /api/offers/:id/accept`: bệnh nhân chấp nhận đề xuất

| Mục | Giá trị |
| --- | --- |
| Vai trò | `patient` (`requireRole("patient")`) |
| Path param | `id`: mã đề xuất, số nguyên dương trong khoảng 1 đến 2147483647, không có ký tự thừa |
| Body | `{ "type": "in_person" \| "online" }`. Trường `type` không bắt buộc: **thiếu** trường thì mặc định `in_person`; `null`, `""` hay giá trị khác đều trả 400 (BR-27) |
| Thành công | **201** `{ "data": <appointment> }`, cùng dạng với `POST /api/appointments` |
| User Story / AC | US-05: AC-05.1 đến AC-05.11; AC-10.7 |

**Request mẫu**

```http
POST /api/offers/1/accept
X-Demo-User-Id: 1
Content-Type: application/json

{ "type": "online" }
```

**Response 201**

```json
{
  "data": {
    "id": 3, "patientId": 1, "patientName": "Nguyễn Minh An", "patientPhone": "0901 000 001",
    "slotId": 13, "status": "booked", "type": "online", "createdAt": "<thời điểm tạo lịch>",
    "doctorId": 1, "doctorName": "BS. Phạm Mạnh Hùng", "specialization": "Tim mạch", "room": "A-201",
    "date": "2099-05-10", "startTime": "09:00", "endTime": "09:30"
  }
}
```

Response **không** chứa mức ưu tiên hay thứ hạng (BR-24). Lịch được đọc trong cùng giao dịch trước khi commit, nên đã có 201 là chắc chắn có lịch, và đã có lỗi là chắc chắn không có lịch nào được ghi.

**Hiệu ứng khi thành công** (cùng một giao dịch):
- `slots.status` → `booked`.
- Tạo `appointments` (`booked`, đúng `type`).
- `slot_offers.status` → `accepted` (ghi `responded_at`, `appointment_id`).
- `waitlist_entries.status` → `fulfilled`.
- `slot_vacancies.status` → `filled` (ghi `closed_at`).
- Thêm 1 dòng `notifications` cho staff, kind `offer_accepted`, ví dụ: `Đề xuất #1 đã được bệnh nhân chấp nhận: khung giờ 2099-05-10 09:00, lịch hẹn #3`.

**Mã lỗi**, kiểm theo đúng thứ tự trong bảng (Q-T2):

| Thứ tự | HTTP | `error` | Khi nào | AC |
| --- | --- | --- | --- | --- |
| 1 | 400 | `Dữ liệu gửi lên không hợp lệ` | Body không phải JSON hợp lệ (kiểm khi đọc body, trước mọi bước khác) | AC-05.10 |
| 2 | 401 | `Thiếu tài khoản demo` / `Tài khoản demo không hợp lệ` / `Không tìm thấy tài khoản demo` | Thiếu hoặc sai header (middleware có sẵn) | |
| 3 | 403 | `Không đủ quyền` | Người gọi không phải `patient` | AC-05.4 |
| 4 | 400 | `Mã đề xuất không hợp lệ` | `id` không phải số nguyên dương, có ký tự thừa, hoặc vượt 2147483647 | AC-05.10 |
| 5 | 404 | `Không tìm thấy đề xuất` | Không có đề xuất với `id` này | AC-05.10 |
| 6 | 403 | `Không đủ quyền` | Đề xuất thuộc bệnh nhân khác. Luôn trả 403, dù `type` có sai hay không | AC-05.4 |
| 7 | 400 | `Hình thức khám không hợp lệ` | Có trường `type` nhưng khác `in_person` / `online` (kể cả `null`, `""`) | AC-05.10, BR-27 |
| 8 | 409 | `Đề xuất đã hết hạn` | Đề xuất đã ở trạng thái `expired` | AC-05.6 |
| 9 | 409 | `Đề xuất không còn hiệu lực` | Đề xuất ở trạng thái `accepted`, `declined` hoặc `invalidated` | AC-05.5, AC-05.9 |
| 10 | 409 | `Đề xuất đã hết hạn` | Còn `pending` nhưng `expires_at <= now()`; đồng thời đề xuất được đổi thành `expired` | AC-05.6 |
| 11 | 409 | `Khung giờ không còn trống` | Slot không còn `available` (có lịch của người khác hoặc bị chặn giờ), hoặc vi phạm chỉ mục duy nhất | AC-05.7, AC-05.9 |
| 12 | 409 | `Khung giờ đã thay đổi` | Ngày, giờ bắt đầu hoặc giờ kết thúc của slot khác với ảnh chụp trong đề xuất | AC-05.11, BR-23 |
| 13 | 409 | `Bạn đã có lịch trùng giờ` | Bệnh nhân có lịch `booked` / `confirmed` cùng ngày, khoảng giờ giao nhau | AC-05.8 |
| 14 | 409 | `Đề xuất không còn hiệu lực` | Lượt chờ gắn với đề xuất không còn `waiting` hoặc không thuộc bệnh nhân này; không có gì được ghi | BR-28 |
| 15 | 500 | `Lỗi hệ thống, vui lòng thử lại` | Lỗi không lường trước; chi tiết chỉ ghi vào log máy chủ | AC-05.10 |

**Response lỗi thật** (đề xuất số 1 của bệnh nhân An):

```text
POST /api/offers/1/accept (user 3, type "video")      → 403 {"error":"Không đủ quyền"}
POST /api/offers/1/accept (user 1, body "{not json")  → 400 {"error":"Dữ liệu gửi lên không hợp lệ"}
POST /api/offers/1/accept (user 1, lần 2 sau khi nhận) → 409 {"error":"Đề xuất không còn hiệu lực"}
POST /api/offers/1/accept (không header)               → 401 {"error":"Thiếu tài khoản demo"}
```

### API-04 `GET /api/my-offers`: bệnh nhân xem đề xuất của mình

Phần tối thiểu của T7, làm cùng T5 để bệnh nhân biết mình có đề xuất (Q-T8).

| Mục | Giá trị |
| --- | --- |
| Vai trò | `patient` |
| Tham số | Không có |
| Thành công | **200** `{ "data": [offer] }`, tối đa 20 đề xuất của chính người gọi; đề xuất còn hiệu lực đứng đầu, sau đó mới nhất trước |
| Trường trả về | `id`, `status`, `doctorName`, `specialization`, `room`, `date`, `startTime`, `endTime`, `expiresAt`, `createdAt`, `respondedAt`, `appointmentId` |
| Không trả | Mức ưu tiên, thứ hạng, mã lượt chờ, mã vacancy, mã bệnh nhân, thông tin người khác (BR-24) |
| `status` | `pending`, `accepted`, `declined`, `expired`, `invalidated`. Đề xuất `pending` đã quá hạn được trả về là `expired` (chỉ hiển thị, không ghi CSDL, Q-T10) |
| Lỗi | 401 (thiếu header), 403 `Không đủ quyền` (không phải `patient`), 500 `Lỗi hệ thống, vui lòng thử lại` |
| User Story | US-04 |

**Response 200 trước khi nhận**

```json
{ "data": [ {
  "id": 1, "status": "pending",
  "doctorName": "BS. Phạm Mạnh Hùng", "specialization": "Tim mạch", "room": "A-201",
  "date": "2099-05-10", "startTime": "09:00", "endTime": "09:30",
  "expiresAt": "<thời điểm tạo + 15 phút>", "createdAt": "<thời điểm tạo>",
  "respondedAt": null, "appointmentId": null } ] }
```

**Sau khi nhận:** cùng dòng đó có `"status": "accepted"`, `"respondedAt": "<thời điểm nhận>"`, `"appointmentId": 3`.

**Người khác gọi:** `GET /api/my-offers` với user 3 (Trần Hà Linh) trả `{ "data": [] }`; với user 2 (nhân viên) trả 403.

## 2. Endpoint hiện có bị ảnh hưởng

**Không có endpoint nào đổi request, response hay mã lỗi** (NT-I; 14 test hồi quy đạt).

| Endpoint | Liên hệ với API mới | Ghi chú |
| --- | --- | --- |
| `POST /api/appointments` | Tranh chấp cùng một slot với API-05 | Cả hai khóa dòng slot; bên đến sau nhận 409. Hợp đồng không đổi |
| `PUT /api/slots/:id` | Staff chặn hoặc sửa giờ slot làm đề xuất không nhận được | Hợp đồng không đổi; API-05 tự phát hiện (AC-05.7, AC-05.11) |
| `POST /api/appointments/:id/cancel` | **Chưa** sinh đề xuất | Thuộc T2, T4 |
| Mọi endpoint cũ | Body không phải JSON | Vẫn báo lỗi theo handler chung như trước (test #28). Bộ xử lý lỗi mới chỉ gắn cho `/api/offers`, `/api/my-offers` |

Thay đổi nội bộ không ảnh hưởng hợp đồng: `slotRepository.findForUpdate` trả thêm `date`, `start_time`, `end_time` (người gọi cũ `bookAppointment` chỉ dùng `status`); `appointmentRepository.findDetailedById` nhận thêm tham số `client` tùy chọn; `httpError` thêm cờ `isAppError`.

## 3. Thay đổi dữ liệu (T1)

Bốn bảng mới tạo bằng `npm run db:migrate` (chạy lại được): `waitlist_entries`, `slot_vacancies`, `slot_offers`, `notifications`. Bảng `slot_offers` có ảnh chụp `slot_date`, `slot_start`, `slot_end`; cột `slot_end` được thêm theo CX-02 và lệch so với Blueprint ENT-03 (Q-T6). Chi tiết cột ở `doc/data-model.md` mục 10 và `development-context.md` mục 5.

| Chỉ mục duy nhất từng phần | Ràng buộc |
| --- | --- |
| `one_pending_offer_per_slot` | DC-1 |
| `one_pending_offer_per_patient` | DC-2 |
| `one_open_vacancy_per_slot` | DC-3 |
| `one_waiting_entry_per_patient_specialization` | DC-4 |

## 4. Đối chiếu với Blueprint và các điểm không khớp

| Mục | Blueprint | Code | Ghi chú |
| --- | --- | --- | --- |
| API-05 path, method, vai trò | `POST /api/offers/:id/accept`, patient | Khớp | |
| API-05 body | `type` (`in_person` / `online`, mặc định `in_person`) | Khớp; `null` và `""` trả 400 | CX-06 |
| API-05 201 | Lịch hẹn | Khớp, cùng dạng `POST /api/appointments` | |
| API-05 400 | `type` sai | Khớp; **thêm** 400 cho `id` sai và body không phải JSON | Blueprint không liệt kê, nhưng AC-05.10 yêu cầu |
| API-05 403 / 404 / 409 | Như bảng Blueprint | Khớp; câu chữ 409 lấy từ EF-5 đến EF-7 | Câu chữ còn lại do nhóm đặt (Q-T1) |
| API-04 | `GET /api/my-offers`, patient, không có mức ưu tiên, thứ hạng | Khớp | Thêm `appointmentId` để giao diện báo "lịch đã có trong Lịch của tôi" |
| API-01, 02, 03, 06, 07 | Có trong Blueprint | **Chưa hiện thực** | Ngoài phạm vi (T3, T6, T7) |
| ENT-03 `slot_offers` | Ảnh chụp `slot_date`, `slot_start` | Thêm `slot_end` | Blueprint thiếu; cần cập nhật Blueprint |
