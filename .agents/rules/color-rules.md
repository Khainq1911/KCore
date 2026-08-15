---
trigger: always_on
---


# 🎨 Hệ Thống Giao Diện & Quy Tắc Sử Dụng (Lumina Theme)

Dựa trên nguyên tắc thiết kế **Modern Minimalism with a High-Energy edge**, hệ thống giao diện này được xây dựng cho ứng dụng tài chính, kết hợp sự nghiêm túc, chuyên nghiệp với năng lượng tích cực của sự phát triển tài sản. Phong cách "Tech-Forward" nhấn mạnh việc sử dụng không gian rộng rãi, typography chuẩn xác, và các trạng thái tương tác tinh tế.

---

## 1. Color Tokens (CSS Variables — globals.css)

### Surface & Background (Tonal Layers)

| CSS Variable | Giá trị | Mục đích |
| :--- | :--- | :--- |
| `--background` | `#F9F9FF` | **Level 0** — Nền chính app. Giảm chói so với trắng tinh. |
| `--surface-container-lowest` | `#FFFFFF` | **Level 1** — Card, elevated container |
| `--surface-container-low` | `#F0F3FF` | Sidebar accent, surface phụ |
| `--surface-container` | `#E7EEFE` | Muted bg, chips |
| `--surface-container-high` | `#E2E8F8` | Input background |
| `--surface-container-highest` | `#DCE2F3` | Container dày nhất |
| `--on-surface` | `#151C27` | Màu chữ chính (Deep Charcoal) |
| `--on-surface-variant` | `#424939` | Chữ phụ / metadata |
| `--surface-dim` | `#D3DAEA` | Divider, surface mờ |
| `--outline` | `#737A67` | Viền khi focus |
| `--outline-variant` | `#C2C9B4` | Viền mềm, divider |

### Primary Colors

> ⚠️ **QUAN TRỌNG:**
> - `--primary` = `#3E6A00` (Deep Lime) → dùng cho **text links, brand accents**
> - `--primary-container` = `#8BC34A` (Brand Lime) → dùng cho **tất cả CTA buttons, highlights, focus ring**
> - **KHÔNG** dùng `bg-primary` cho nút bấm vì nó là màu tối `#3E6A00`
> - **LUÔN** dùng `bg-primary-container` hoặc `bg-accent` cho Brand Lime `#8BC34A`

| CSS Variable | Giá trị | Mục đích |
| :--- | :--- | :--- |
| `--primary` | `#3E6A00` | Deep Lime — text links, brand authority |
| `--on-primary` | `#FFFFFF` | Text trên primary surface |
| `--primary-container` | `#8BC34A` | **Brand Lime — CTA buttons, highlights** |
| `--on-primary-container` | `#2D4E00` | Text trên Brand Lime |
| `--inverse-primary` | `#9ED75B` | Lime trên nền tối |
| `--primary-fixed` | `#B9F474` | Lime nhạt — decoration, chart fill |
| `--primary-fixed-dim` | `#9ED75B` | Mid-light lime |

### Secondary, Tertiary, Error

| CSS Variable | Giá trị | Mục đích |
| :--- | :--- | :--- |
| `--secondary` | `#5D5E61` | Neutral charcoal — text phụ, icon |
| `--secondary-container` | `#E2E2E5` | Chip / tag background |
| `--on-secondary-container` | `#636467` | Text trong secondary container |
| `--tertiary` | `#5B5F5C` | Accent thứ ba |
| `--tertiary-container` | `#B0B4AF` | Tertiary chip background |
| `--error` | `#BA1A1A` | Lỗi — cần chú ý ngay |
| `--on-error` | `#FFFFFF` | Text trên error |
| `--error-container` | `#FFDAD6` | Error background nhẹ |

### Shadcn / Tailwind Aliases

| Alias | Maps to | Giá trị thực |
| :--- | :--- | :--- |
| `--foreground` | `--on-surface` | `#151C27` |
| `--card` | `--surface-container-lowest` | `#FFFFFF` |
| `--card-foreground` | `--on-surface` | `#151C27` |
| `--popover` | `--surface-container-lowest` | `#FFFFFF` |
| `--muted` | `--surface-container` | `#E7EEFE` |
| `--muted-foreground` | `--on-surface-variant` | `#424939` |
| `--accent` | `--primary-container` | `#8BC34A` (Brand Lime) |
| `--accent-foreground` | `--on-primary-container` | `#2D4E00` |
| `--destructive` | `--error` | `#BA1A1A` |
| `--border` | `--outline-variant` | `#C2C9B4` |
| `--input` | `--surface-container-highest` | `#DCE2F3` |
| `--ring` | `--primary-container` | `#8BC34A` (Brand Lime focus ring) |

### Utility / Legacy

| CSS Variable | Giá trị | Mục đích |
| :--- | :--- | :--- |
| `--success` | `#4CAF50` | Chỉ số tích cực, tăng trưởng |
| `--warning` | `#FFB74D` | Cảnh báo, pending |
| `--expense` | → `--error` | Dữ liệu chi tiêu âm |
| `--line` | → `--outline-variant` | Legacy divider alias |
| `--text` / `--ink` | → `--on-surface` | Legacy text alias |

---

## 2. Tailwind Quick Reference

| Muốn gì | Class Tailwind | Màu thực |
| :--- | :--- | :--- |
| App background | `bg-background` | `#F9F9FF` |
| Card / white surface | `bg-card` hoặc `bg-surface-container-lowest` | `#FFFFFF` |
| **CTA button bg (Brand Lime)** | `bg-primary-container` hoặc `bg-accent` | `#8BC34A` |
| Brand Lime text | `text-primary-container` hoặc `text-accent` | `#8BC34A` |
| Deep lime text / link | `text-primary` | `#3E6A00` |
| Chữ chính | `text-foreground` hoặc `text-on-surface` | `#151C27` |
| Chữ phụ / metadata | `text-muted-foreground` hoặc `text-on-surface-variant` | `#424939` |
| Viền nhẹ | `border-border` hoặc `border-outline-variant` | `#C2C9B4` |
| Focus ring | `ring-ring` | `#8BC34A` |
| Error | `bg-destructive` / `text-destructive` | `#BA1A1A` |

---

## 3. Nền Giao Diện & Chiều Sâu (Elevation)

| Level | Surface | Shadow | Dùng cho |
| :--- | :--- | :--- | :--- |
| **0 — Background** | `#F9F9FF` | Không | Nền app |
| **1 — Cards** | `#FFFFFF` | 12% opacity, 16px blur | Cards, metric groups |
| **2 — Modals** | `#FFFFFF` | 18% opacity, 32px blur + 1px border `#E5E7EB` | Modal, Dropdown, Popover |

> [!TIP]
> **Quy tắc khoảng trắng:** Tránh lạm dụng đường kẻ chia cắt (dividers). Thay vào đó, dùng white space để tách biệt các nhóm dữ liệu.

---

## 4. Màu Thương Hiệu & Tương Tác (Buttons)

| Component | Background | Text | Ghi chú |
| :--- | :--- | :--- | :--- |
| **Primary Button** | `bg-primary-container` = `#8BC34A` | `text-on-primary-container` = `#2D4E00` | CTA chính. Không dùng cho mảng nền lớn. |
| **Secondary Button** | Transparent + viền `#8BC34A` 1.5px | Tùy ngữ cảnh | Hành động thứ cấp |
| **Ghost Button** | Transparent | `text-on-surface-variant` → hover: `text-accent` | Nút ẩn |
| **Destructive** | `bg-destructive` = `#BA1A1A` | `text-on-error` = `#FFFFFF` | Xóa / hủy |

*Lưu ý tương tác:*
- **Không** dùng `box-shadow` trên buttons
- Active state: `active:scale-[.98]` — cảm giác bị nhấn xuống, không dùng inset shadow

---

## 5. Văn Bản & Typography

| Font | Ứng dụng | Đặc điểm |
| :--- | :--- | :--- |
| **Geist** (sans-serif) | Tiêu đề, body, UI labels | Bold + tight letter-spacing cho headlines. SaaS premium feel. |
| **JetBrains Mono** | Số liệu tài chính, số tài khoản, mã giao dịch, input label | Phân biệt ký tự rõ ràng. Cảm giác kỹ thuật, chính xác. |

| Token | Size | Weight | Line-height | Letter-spacing |
| :--- | :--- | :--- | :--- | :--- |
| `display-lg` | 48px | 700 | 56px | -0.02em |
| `headline-lg` | 32px | 600 | 40px | -0.01em |
| `headline-lg-mobile` | 24px | 600 | 32px | — |
| `title-md` | 20px | 600 | 28px | — |
| `body-lg` | 16px | 400 | 24px | — |
| `body-sm` | 14px | 400 | 20px | — |
| `label-mono` | 12px | 500 | 16px | — |

> [!IMPORTANT]
> Phân cấp thông tin ưu tiên **tương phản màu sắc** (on-surface vs. on-surface-variant) thay vì chỉ dựa vào kích thước chữ.

---

## 6. Hình Khối (Radius Scale)

| Token CSS | Giá trị | Dùng cho |
| :--- | :--- | :--- |
| `--radius-sm` | 0.25rem (4px) | Micro elements |
| `--radius` | 0.5rem (8px) | **Buttons, Inputs** — tiêu chuẩn |
| `--radius-md` | 0.75rem (12px) | Medium containers |
| `--radius-lg` | 1rem (16px) | **Cards, large containers** |
| `--radius-xl` | 1.5rem (24px) | **Status chips, tags** |
| `--radius-full` | 9999px | Pill-shaped elements |

---

## 7. Bố Cục & Khoảng Cách

- **Grid:** 12-column desktop, 4-column mobile
- **Base unit:** 4px — mọi spacing phải là bội số của 4
- `stack-sm` = 8px · `stack-md` = 16px · `stack-lg` = 32px
- Container max-width: 1280px · Gutter: 24px · Mobile margin: 16px

---

## 8. Các Component Cụ Thể

### Ô Nhập Liệu (Input)
```tsx
<div className="flex flex-col gap-1">
  <label className="font-mono text-xs font-medium text-on-surface-variant uppercase tracking-wide">
    SỐ TÀI KHOẢN
  </label>
  <input
    className="bg-surface-container-highest border-[1.5px] border-transparent focus:border-primary-container rounded px-3 py-2 font-mono text-sm outline-none transition-colors"
    placeholder="0000 0000 0000 0000"
  />
</div>
