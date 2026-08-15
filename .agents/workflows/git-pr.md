---
description: Workflow giúp AI tự động xem xét các file đã thay đổi, tạo git commit theo chuẩn Conventional Commits, đẩy (push) code lên nhánh hiện tại và tạo Pull Request (PR) lên GitHub.
---

# Git Sync & PR Workflow

## Description
Workflow giúp AI tự động xem xét các file đã thay đổi, tạo git commit theo chuẩn Conventional Commits, đẩy (push) code lên nhánh hiện tại và tạo Pull Request (PR) lên GitHub.

## Trigger
Kích hoạt workflow này bằng một trong các lệnh:
- `/git-pr`
- `/sync`
- "Tạo commit chuẩn và PR cho tôi"

## Các Bước Thực Hiện (Agent Execution Steps)

### Bước 1: Kiểm tra trạng thái và phân tích thay đổi
1. Chạy lệnh `git status` để lấy danh sách các file đang thay đổi (kể cả untracked files).
2. Chạy lệnh `git diff` (và `git diff --staged` nếu có file đã add) để đọc chi tiết mã nguồn thay đổi.
3. Phân tích ngữ cảnh của sự thay đổi để chuẩn bị nội dung commit.

### Bước 2: Gom code (Stage) và Tạo Commit
1. Thực hiện lệnh `git add .` để gom tất cả các thay đổi.
2. Dựa vào nội dung đã phân tích ở Bước 1, tự động viết một commit message chi tiết tuân thủ quy tắc **Conventional Commits**:
   - `feat:` cho tính năng mới.
   - `fix:` cho sửa lỗi.
   - `refactor:` cho việc cấu trúc lại code mà không thay đổi tính năng.
   - `chore:`, `docs:`, `style:`, v.v...
   - *Message cần liệt kê rõ những tính năng lớn (có thể sử dụng dạng bullet points bên trong commit body).*
3. Chạy lệnh `git commit -m "tiêu đề" -m "nội dung chi tiết"`.

### Bước 3: Đẩy code lên Remote (Push)
1. Lấy tên nhánh hiện tại (ví dụ: `khainq/dev`) qua lệnh `git branch --show-current`.
2. Chạy lệnh `git push origin <tên-nhánh-hiện-tại>`. (Nếu lần đầu push nhánh, tự động thêm `-u origin <tên-nhánh-hiện-tại>`).

### Bước 4: Tạo Pull Request
- **Cách 1 (Nếu dùng GitHub MCP):** Sử dụng `call_mcp_tool` với server `github-mcp-server` và tool `create_pull_request` để tạo PR tự động.
- **Cách 2 (Nếu dùng GitHub CLI - `gh`):** Chạy lệnh `gh pr create --title "<Tên PR>" --body "<Nội dung PR>"`.
- **Cách 3 (Dự phòng):** Trả về kết quả cho người dùng dưới dạng một Link trực tiếp để tạo PR trên giao diện GitHub.

### Bước 5: Báo cáo
1. Trả về thông báo hoàn tất cùng với link Pull Request cho người dùng.
