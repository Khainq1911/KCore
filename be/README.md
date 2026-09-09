# Database Migration Commands

Dự án này sử dụng công cụ `golang-migrate` để quản lý database migrations.
Dưới đây là các lệnh thao tác trực tiếp, bạn copy và paste vào Terminal để chạy.

> **Lưu ý:** Tất cả các lệnh dưới đây phải được chạy từ thư mục `be`.

## 1. Cấu hình Database URL
Thay đổi chuỗi kết nối sau cho phù hợp với môi trường của bạn:
`postgres://postgres:postgres@localhost:5432/personal_life?sslmode=disable`

---

## 2. Các lệnh thường dùng

### Chạy Migration (Up)
Apply tất cả các thay đổi mới nhất vào Database:
```bash
migrate -path migrations -database "postgres://postgres:postgres@localhost:5432/personal_life?sslmode=disable" up
```

### Rollback Migration (Down)
Hoàn tác (xóa) toàn bộ database cấu trúc đã migrate:
```bash
migrate -path migrations -database "postgres://postgres:postgres@localhost:5432/personal_life?sslmode=disable" down
```

### Tạo File Migration Mới
Tạo một file `.up.sql` và `.down.sql` mới, nhớ đổi tên `them_bang_moi` thành tên file bạn muốn tạo:
```bash
migrate create -ext sql -dir migrations -seq them_bang_moi
```

## Receipt extraction

Set `GEMINI_API_KEY` for the backend. `GEMINI_MODEL` is optional and defaults to `gemini-2.5-flash`.

Send a receipt image as multipart field `receipt` to `POST /api/v1/receipts/extract` with the normal JWT authorization header. The response contains `name` and numeric `total_price`.
