---
trigger: always_on
---


# 🎨 Hệ Thống Giao Diện & Quy Tắc Sử Dụng (Stitch Emerald Theme)

Dựa trên nguyên tắc thiết kế **Modern Fintech Minimalism with a High-Energy edge**, hệ thống giao diện này được xây dựng cho ứng dụng tài chính cá nhân và quản lý nhóm, kết hợp sự nghiêm túc, an tâm và chuyên nghiệp của tông màu xanh ngọc (Emerald Green `#16A34A`) trên nền Slate hiện đại (`#F8FAFC`).

---

## 1. Color Tokens (CSS Variables — globals.css)

### Surface & Background (Tonal Layers - Slate)

| CSS Variable | Giá trị | Mục đích |
| :--- | :--- | :--- |
| `--background` | `#F8FAFC` | **Level 0** — Nền chính app (Slate-50). Giảm chói so với trắng tinh. |
| `--surface-container-lowest` | `#FFFFFF` | **Level 1** — Card, elevated container |
| `--surface-container-low` | `#F0FDF4` | Tab container active, surface phụ nhẹ |
| `--surface-container` | `#F1F5F9` | Muted bg, chips, container xám nhẹ |
| `--surface-container-high` | `#E2E8F0` | Input border, elevated surface |
| `--surface-container-highest` | `#F8FAFC` | Input background |
| `--on-surface` | `#0F172A` | Màu chữ chính (Slate-900) |
| `--on-surface-variant` | `#475569` | Chữ phụ / metadata (Slate-600) |
| `--surface-dim` | `#F1F5F9` | Divider, surface mờ |
| `--outline` | `#CBD5E1` | Viền khi focus / hover |
| `--outline-variant` | `#E2E8F0` | Viền mềm chuẩn (Slate-200), divider |

### Primary Colors (Brand Emerald)

> 💡 **QUY TẮC SỬ DỤNG:**
> - `--primary` = `#16A34A` (Brand Emerald-600) → dùng cho **nút CTA chính, text links, brand accents, biểu tượng ₫**
> - `--primary-container` = `#16A34A` → dùng cho **CTA buttons, highlights**
> - `--on-primary` / `--on-primary-container` = `#FFFFFF` (Text trắng tương phản cao trên nút bấm)
> - `--ring` = `#22C55E` (Brand-500) → focus ring & pulse indicator

| CSS Variable | Giá trị | Mục đích |
| :--- | :--- | :--- |
| `--primary` | `#16A34A` | Brand Emerald — CTA buttons, text links, brand authority |
| `--on-primary` | `#FFFFFF` | Text trắng trên primary surface |
| `--primary-container` | `#16A34A` | **Brand Emerald — CTA buttons, highlights** |
| `--on-primary-container` | `#FFFFFF` | Text trắng trên Brand Emerald Button |
| `--primary-hover` | `#15803D` | Hover state của nút bấm chính |
| `--inverse-primary` | `#22C55E` | Emerald sáng trên nền tối / Pulse dot |
| `--primary-fixed` | `#DCFCE7` | Emerald nhạt — badge, chip |
| `--primary-fixed-dim` | `#BBF7D0` | Mid-light emerald |

### Secondary, Tertiary, Error

| CSS Variable | Giá trị | Mục đích |
| :--- | :--- | :--- |
| `--secondary` | `#64748B` | Slate neutral — text phụ, icon |
| `--secondary-container` | `#F1F5F9` | Chip / tag background |
| `--on-secondary-container` | `#334155` | Text trong secondary container |
| `--tertiary` | `#0EA5E9` | Sky blue accent |
| `--tertiary-container` | `#E0F2FE` | Blue chip container |
| `--error` | `#E11D48` | Lỗi / Xóa (Rose-600) |
| `--on-error` | `#FFFFFF` | Text trên error |
| `--error-container` | `#FFF1F2` | Error background nhẹ |

### Shadcn / Tailwind Aliases

| Alias | Maps to | Giá trị thực |
| :--- | :--- | :--- |
| `--foreground` | `--on-surface` | `#0F172A` |
| `--card` | `--surface-container-lowest` | `#FFFFFF` |
| `--card-foreground` | `--on-surface` | `#0F172A` |
| `--popover` | `--surface-container-lowest` | `#FFFFFF` |
| `--muted` | `--surface-container` | `#F1F5F9` |
| `--muted-foreground` | `--on-surface-variant` | `#64748B` |
| `--accent` | `--primary-container` | `#16A34A` (Brand Emerald) |
| `--accent-foreground` | `--on-primary-container` | `#FFFFFF` |
| `--destructive` | `--error` | `#E11D48` |
| `--border` | `--outline-variant` | `#E2E8F0` |
| `--input` | `--surface-container-highest` | `#F8FAFC` |
| `--ring` | `--ring` | `#22C55E` |

---

## 2. Tailwind Quick Reference

| Muốn gì | Class Tailwind | Màu thực |
| :--- | :--- | :--- |
| App background | `bg-background` | `#F8FAFC` |
| Card / white surface | `bg-card` hoặc `bg-surface-container-lowest` | `#FFFFFF` |
| **CTA button bg (Brand Emerald)** | `bg-primary-container` hoặc `bg-primary` | `#16A34A` |
| Brand Emerald text / icon | `text-primary` hoặc `text-emerald-600` | `#16A34A` |
| Chữ chính | `text-foreground` hoặc `text-on-surface` | `#0F172A` |
| Chữ phụ / metadata | `text-muted-foreground` hoặc `text-on-surface-variant` | `#475569` |
| Viền nhẹ tiêu chuẩn | `border-border` hoặc `border-outline-variant` | `#E2E8F0` |
| Focus ring | `ring-ring` | `#22C55E` |
| Error / Destructive | `bg-destructive` / `text-destructive` | `#E11D48` |

---

## 3. Nền Giao Diện & Chiều Sâu (Elevation)

| Level | Surface | Shadow | Dùng cho |
| :--- | :--- | :--- | :--- |
| **0 — Background** | `#F8FAFC` | Không | Nền app |
| **1 — Cards** | `#FFFFFF` | 12% opacity, 16px blur | Cards, metric groups |
| **2 — Modals** | `#FFFFFF` | 18% opacity, 32px blur + 1px border `#E2E8F0` | Modal, Dropdown, Popover |

> [!TIP]
> **Quy tắc khoảng trắng:** Tránh lạm dụng đường kẻ chia cắt (dividers). Thay vào đó, dùng white space để tách biệt các nhóm dữ liệu.

---

## 4. Màu Thương Hiệu & Tương Tác (Buttons)

| Component | Background | Text | Ghi chú |
| :--- | :--- | :--- | :--- |
| **Primary Button** | `bg-primary-container` = `#16A34A` | `text-on-primary` = `#FFFFFF` | CTA chính. Không dùng cho mảng nền lớn. |
| **Secondary Button** | Transparent + viền `#CBD5E1` | `text-foreground` | Hành động thứ cấp |
| **Ghost Button** | Transparent | `text-muted-foreground` → hover: `text-primary` | Nút ẩn |
| **Destructive** | `bg-destructive` = `#E11D48` | `text-on-error` = `#FFFFFF` | Xóa / hủy |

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
