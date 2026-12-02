# Slide trình bày Activity 2 (5 phút)

Chức năng: **Dynamic Appointment Rescheduling & Waiting List Management** (MedBook). Nguồn: `ImpactAnalysis.md`, `ArchitectureDecision.md`, `ArchitectureBlueprint.md`, `DesignReview.md`.

---

## Slide 1. Requirement Impact (30 giây)

**3 module bị ảnh hưởng nhiều nhất**
- `slotService` (HT-API-10, HT-API-11): thành điểm kích hoạt lần trống; `createSlot`, `updateSlot` phải vào giao dịch có khóa dòng; sửa slot đang giữ phải thu hồi đề xuất (BR-17, BR-34)
- `appointmentService.cancelAppointment` (HT-API-16): thêm 1 câu ghi lần trống trong giao dịch có sẵn (BR-17, BR-35, BR-44)
- Frontend staff / patient (`views/staff.js`, `views/patient.js`, `ui.js`, `main.js`): nhãn "Đang giữ cho đề xuất", nút "Hủy do bác sĩ / bệnh viện", màn hình đề xuất (US-09, US-10, US-18)

**Tái sử dụng (Reuse)**
- `bookAppointment`, `confirmAppointment`, `appointmentRepository.create`, `pool.getClient`, `httpError`, `demoAuth`, `requireRole`, `api.js`, `login.js`
- HT-API-02 chọn bệnh nhân; HT-API-12 tự trả 409 khi slot đang giữ; lịch tạo từ đề xuất là lịch thường (HT-API-13..15)
- `slots`, `appointments`: **không đổi cột, không đổi CHECK**; giữ chỗ = `booked` không lịch (BR-22)

**Bổ sung (New)**
- 4 bảng: `waitlist_entries`, `waitlist_priority_history`, `slot_vacancies` (lần trống, kiêm outbox), `slot_offers`
- 2 service: `offerService`, `waitlistService`; 1 vòng xử lý `src/worker.js`; `config/waitlist.js`, `featureErrorHandler`
- 13 endpoint mới (N-01..N-13); **0** endpoint cũ đổi hợp đồng (nguyên tắc I)

---

## Slide 2. Architecture Decision (1,5 phút)

**Phương án chọn: C' rút gọn** (outbox trong DB + vòng xử lý chạy trong tiến trình web)

```mermaid
flowchart LR
  FE["Frontend public/"] -->|HTTP| R["Route cũ + Route mới"]
  R --> S["Service cũ (Extend) / offerService, waitlistService (New)"]
  S --> DB[("PostgreSQL: 6 bảng cũ + 4 bảng mới")]
  S -.->|"cùng giao dịch: ghi lần trống"| DB
  W["worker.tick() mỗi 10s: T1 hết hạn ĐX, T2 hết hạn MC, T3 xét lần trống"] --> S
```

**Vì sao chọn**
- Điểm ma trận nhóm cao nhất: **C' 3,35**; C 3,15; A 3,05; B 3,05
- Lần trống được ghi bền cùng giao dịch gốc (ADR-008): đúng BR-39 (không mất sau khởi động lại) và BR-27 (không mời lại sau thu hồi), không phụ thuộc Q51
- Không cần ngoại lệ nguyên tắc III (route -> service -> repository, service không gọi service; D-2)
- Một tiến trình, không đổi `docker-compose.yml`, không thêm dependency (ADR-009); hết hạn bằng polling theo `expires_at` (ADR-010)
- Vừa một buổi hiện thực bằng AI; test tất định bằng gọi `tick()` trực tiếp

**Trade-off chấp nhận**
- INSERT lần trống lỗi thì hoàn tác thao tác gốc (theo diễn giải BR-35, D-3)
- Mất cô lập lỗi giữa vòng xử lý và 16 endpoint cũ (giảm bằng D-6: `try/catch`, cờ chống chạy chồng, `statement_timeout`, công tắc env)
- Đề xuất xuất hiện chậm tối đa 1 chu kỳ (10 giây); không có tín hiệu sống riêng ngoài log
- Không sửa bộ xử lý lỗi toàn cục của endpoint cũ (OQ-03)

---

## Slide 3. Interaction Flow (1 phút): slot trống -> chọn bệnh nhân -> offer -> phản hồi

1. **Slot trống**: P0 hủy lịch (HT-API-16). Một giao dịch: lịch `cancelled`, slot `available`, ghi lần trống `open` (EV-01). Phản hồi cũ không đổi.
2. **Phát hiện**: `worker.tick()` (10 giây) pha T3 lấy tối đa 20 lần trống `open` chưa có đề xuất chờ.
3. **Kiểm**: khóa slot `for update skip locked`; slot còn trống, chưa quá giờ (BR-42), còn ≥ 3 giờ (BR-21), < 5 lượt.
4. **Chọn bệnh nhân**: MC `waiting`, đúng bác sĩ / chuyên khoa, trong khoảng ngày, không trùng giờ, chưa từ chối slot này (BR-18); sắp theo ưu tiên -> cờ "bị ảnh hưởng" -> đúng bác sĩ -> vào sớm hơn (BR-19).
5. **Offer**: cùng giao dịch: tạo ĐX `pending` (`expires_at` = now + 30 phút), MC `offered`, slot `booked` (giữ chỗ, BR-22).
6. **Phản hồi** (N-09 xem, N-10 chấp nhận / N-11 từ chối): khóa slot, khóa ĐX, kiểm `pending`, hạn, giữ đúng đề xuất (BR-34), trùng giờ (BR-24) -> tạo lịch `booked`, ĐX `accepted`, MC `scheduled`, lần trống `filled`.
7. **Ngoại lệ**: từ chối / hết hạn -> MC về `waiting`, T3 mời người kế tiếp; hết ứng viên / 5 lượt / sát giờ -> slot về `available`, staff thấy "không lấp được qua danh sách chờ" (BR-26, N-08).

---

## Slide 4. AI Review Findings

| Rủi ro AI phát hiện | Mức | Nhóm đồng ý? | Điều chỉnh |
|---|---|---|---|
| Hai bệnh nhân chấp nhận cùng slot | Low (đã xử lý) | Đồng ý | Giữ khóa slot trước + update có điều kiện + chỉ mục U-0/U-1/U-2; bổ sung 4 test đồng thời BR-40 |
| Bệnh nhân không thấy ĐX (v1 chỉ trong ứng dụng, BR-29) nhưng vẫn đếm 30 phút; 3 lần thì bị hủy MC (BR-25) | High (nghiệp vụ) | Đồng ý là rủi ro, không tự đổi BR | Đếm ngược theo `expiresAt` server, tự tải lại N-09; staff theo dõi qua N-06; OQ-R-02 chờ Business Owner |
| Chấp nhận sau khi hết hạn | Low (đã xử lý) | Đồng ý | N-10 kiểm `expires_at` dù `tick()` chưa chạy, trả 409 "Đề xuất đã hết hạn"; ghi quy ước ranh giới (OQ-R-01) |
| Trùng giờ BR-24 giữa chấp nhận ĐX và đặt thường slot khác (kiểm không khóa) | Medium | Đồng ý | Đề xuất advisory lock theo bệnh nhân trong `acceptOffer` và `bookAppointment` (OQ-R-03) |
| Thứ tự xét lần trống theo `created_at` lệch BR-20 khi tồn đọng (CX-02) | Low / Medium | Đồng ý | Chọn lô theo giờ bắt đầu slot |
| INSERT lần trống lỗi làm hoàn tác hủy lịch (D-3) | Medium | Chấp nhận có điều kiện | Chờ Business Owner / IT (GA-1); có dự phòng ADR-008 |
| Vòng xử lý treo / làm dừng tiến trình web | Medium | Chấp nhận | `try/catch`, `statement_timeout`, test khói, công tắc env |
| Deadlock T3 khóa lần trống trước mục chờ (CX-21) | Low | Đồng ý đóng | Không có chu trình chờ vì mọi luồng khóa slot trước, MC dùng `skip locked` |

Traceability: 17 story: 15 Có, 2 Một phần (US-11, US-18); 32 BR: 27 Có, 5 Một phần (BR-20, BR-23, BR-24, BR-35, BR-41); không có component dư thừa.

Lưu ý: bỏ qua Human checkpoint theo yêu cầu người làm bài; cột "Nhóm đồng ý?" là đề xuất, cần nhóm chốt.

---

## Slide 5. AI Developer đã đủ ngữ cảnh chưa?

**Kết luận: đủ để bắt đầu phần lõi, chưa đủ để lập spec hoàn chỉnh.**

**Đã có**
- Requirement: 13 story Must, BR-13..BR-44, AC-05.x, AC-06.x, AC-09.x, AC-11.x
- Kiến trúc: C' rút gọn, D-1..D-12, ADR-008..011, ràng buộc I..VIII (không phá 16 endpoint và 14 test)
- Component: danh sách file thêm / sửa, trách nhiệm từng service, repository
- Luồng: main flow M1..M11, ngoại lệ E1..E12, sequence diagram
- API: N-01..N-13 (request, response, thông báo lỗi tiếng Việt), EV-01..EV-04, pha T1..T3
- Data: 4 bảng, chỉ mục U-0..U-4, state ĐX / MC / lần trống, thứ tự khóa, idempotency I-1..I-7, biến môi trường
- Review: rủi ro R-01..R-25, Traceability Matrix

**Cần bổ sung (highlight)**
- **AC cho 8 story Must** chưa có AC riêng: US-01, US-02, US-04, US-07, US-10, US-12, US-17, US-18 (CX-22); AC cho BR-28, BR-30, BR-39, BR-41
- **Chốt quyết định do agent trả lời thay**: D-3 / BR-35 (GA-1), D-1 / Q51 (GA-2), một tiến trình web (GA-3)
- **Câu hỏi nghiệp vụ mở**: CX-01, CX-05, CX-08 (trạng thái sau thu hồi, loại vĩnh viễn), OQ-R-02 (ĐX chưa xem có tính vào BR-25)
- **Tham số Assumed**: Q4, Q5, Q13, Q15 và Q27 Open (CX-23)
- **Kỹ thuật**: CX-02 thứ tự xét lần trống, CX-03 pha T2, CX-10 cách chạy test (phiên bản Node), OQ-R-03 advisory lock
