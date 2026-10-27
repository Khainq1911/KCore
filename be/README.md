# Database Migration Commands

Dự án này sử dụng công cụ `golang-migrate` để quản lý database migrations.
Dưới đây là các lệnh thao tác trực tiếp, bạn copy và paste vào Terminal để chạy.

> **Lưu ý:** Các lệnh `migrate` trực tiếp phải được chạy từ thư mục `be`. Các lệnh
> `docker compose`/`docker exec` có thể chạy từ thư mục gốc của project.

## 1. Cấu hình Database URL
Thay đổi chuỗi kết nối sau cho phù hợp với môi trường của bạn:
`postgres://postgres:postgres@localhost:5432/personal_life?sslmode=disable`

---

## 2. Chạy bằng Docker Compose

Backend không tự chạy migration hoặc seed khi khởi động. Sau khi chạy:

```bash
docker compose up -d --build
```

hãy chạy migration trước, sau đó seed dữ liệu:

### Chạy Migration (Docker)

```bash
docker exec personal_life_be sh -c '/app/migrate -path=/app/migrations -database="$MIGRATION_DATABASE_URL" up'
```

### Chạy Seed (Docker)

Seed admin và permission bằng một lệnh riêng:

```bash
docker exec personal_life_be /app/server -seed-data=true -seed-permission=true
```

Có thể chạy riêng từng loại seed:

```bash
docker exec personal_life_be /app/server -seed-data=true
docker exec personal_life_be /app/server -seed-permission=true
```

## 3. Các lệnh migration trực tiếp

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

## 4. Receipt extraction

Set `GEMINI_API_KEY` for the backend. `GEMINI_MODEL` is optional and defaults to `gemini-2.5-flash`.

Send a receipt image as multipart field `receipt` to `POST /api/v1/receipts/extract` with the normal JWT authorization header. The response contains `name` and numeric `total_price`.

## 5. Google Authentication

Set `GOOGLE_CLIENT_ID` in `be/.env` to the Web OAuth 2.0 client ID from Google Cloud. The frontend must use the same value as `NEXT_PUBLIC_GOOGLE_CLIENT_ID`.

Configure these authorized JavaScript origins in Google Cloud:

- `http://localhost:3000`
- `https://khainq.id.vn`

The public endpoint is `POST /api/v1/google-login` with body `{ "id_token": "<Google ID token>" }`. The backend verifies the token, links an existing user by verified email or creates a new `USER` account, then returns the normal application JWT pair.
