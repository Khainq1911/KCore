# 📐 Quy Tắc & Tiêu Chuẩn Thiết Kế Giao Diện (UI Rules)

Tài liệu này định nghĩa các quy tắc chuẩn hóa khi xây dựng giao diện (UI/UX) cho toàn bộ ứng dụng Frontend, đảm bảo tính nhất quán 100% theo phong cách **Lumina Theme** và cấu trúc chuẩn của màn hình **Danh mục (`/category`)**.

---

## 1. Cấu Trúc Tổng Thể Của Một Màn Hình (Page Layout)

Mọi màn hình danh sách / quản lý nghiệp vụ đều phải tuân theo khung cấu trúc 3 phần:

```tsx
export default function EntityPage() {
    // 1. Filter & Search states (với Debounced search 400-500ms)
    // 2. View mode state ('table' | 'grid')
    // 3. Pagination states (page, limit: 10)
    // 4. Modal states (isModalVisible, modalMode: 'create' | 'edit' | 'view', selectedItem)
    // 5. Query data & Delete mutation qua @tanstack/react-query

    return (
        <div className="flex flex-col gap-6 w-full animate-in fade-in zoom-in-95 duration-300">
            {/* PHẦN 1: BỘ LỌC TÌM KIẾM */}
            <SearchFilterCard>
                ...
            </SearchFilterCard>

            {/* PHẦN 2: KHU VỰC DỮ LIỆU (BẢNG / THẺ) */}
            <div className="w-full p-4 bg-card rounded shadow-sm border border-border">
                ...
            </div>

            {/* PHẦN 3: MODAL TẠO / SỬA / XEM CHI TIẾT */}
            <EntityModal ... />
        </div>
    );
}
```

---

## 2. Quy Tắc Cho Bộ Lọc Tìm Kiếm (`SearchFilterCard`)

- **Bố cục Grid**: Luôn dùng `grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 mb-4 mt-2`.
- **Nhãn Input**: Bắt buộc có nhãn nằm phía trên input:
  ```tsx
  <div className="flex flex-col gap-1">
      <label className="font-mono text-xs font-medium text-muted-foreground uppercase tracking-wide">
          [TÊN TRƯỜNG TÌM KIẾM]
      </label>
      <Input
          placeholder="Tìm kiếm..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          prefix={<SearchOutlined className="text-muted-foreground w-4 h-4 mr-2" />}
          className="bg-input"
      />
  </div>
  ```
- **Khu vực Nút Hành Động (Góc Dưới Phải)**:
  - Bắt buộc gồm 2 nút: **Làm mới** (`icon={<UndoOutlined />}`) và **Thêm mới** (`type="primary"`, `icon={<PlusOutlined />}`).
  ```tsx
  <div className="flex justify-end gap-2">
      <Button onClick={handleReset} icon={<UndoOutlined className="w-4 h-4" />}>
          Làm mới
      </Button>
      <Button
          onClick={() => {
              setSelectedItem(null);
              setModalMode('create');
              setIsModalVisible(true);
          }}
          type="primary"
          icon={<PlusOutlined className="w-4 h-4" />}
      >
          Thêm mới
      </Button>
  </div>
  ```

---

## 3. Quy Tắc Cho Khu Vực Hiển Thị Dữ Liệu

### 3.1. Thanh Tiêu Đề & Bộ Chuyển Đổi View Mode
- Luôn đặt tiêu đề **"Danh sách dữ liệu"** bên trái và nút chuyển đổi **Segmented** (Bảng ⟷ Dạng Thẻ) bên phải:
```tsx
<div className="flex items-center justify-between mb-4">
    <h2 className="font-semibold text-foreground m-0">Danh sách dữ liệu</h2>
    <Segmented
        value={viewMode}
        onChange={(val) => setViewMode(val as 'table' | 'grid')}
        options={[
            { value: 'table', icon: <BarsOutlined /> },
            { value: 'grid', icon: <AppstoreOutlined /> },
        ]}
    />
</div>
```

---

### 3.2. Cấu Trúc Bảng Dữ Liệu (`Table`)
- Bắt buộc cấu hình các props:
  - `bordered`
  - `size="middle"`
  - `rowKey="id"`
  - `scroll={{ x: 'max-content', y: 'calc(65vh - 220px)' }}`
- **Thứ tự & Quy cách các cột chuẩn**:
  1. **STT**: `width: 70, align: 'center'`, tính theo công thức `(page - 1) * limit + index + 1`.
  2. **Mã (Code) / Số tài khoản / Thẻ**: Luôn dùng `font-mono text-sm`.
  3. **Tên chính (Name)**: `font-medium text-foreground`, có thể kèm logo avatar / icon.
  4. **Số tiền / Số dư / Hạn mức**: `align: 'right'`, font `font-mono font-bold text-primary` với format tiền tệ `Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' })`.
  5. **Trạng thái**: `width: 110, align: 'center'`, dùng `<Switch checked={record.is_active || record.status === 'active'} disabled />`.
  6. **Ngày tạo**: `width: 120`, render dạng `dayjs(date).format('DD/MM/YYYY')`.
  7. **Cột Thao tác**: `width: 50, align: 'center', fixed: 'right'`, chứa menu 3 chấm `<Dropdown>`:
     ```tsx
     <Dropdown menu={{ items: getActionMenu(record) }} trigger={['click']} placement="bottomRight">
         <Button type="text" icon={<MoreOutlined />} />
     </Dropdown>
     ```
- **Phân trang chuẩn**:
  ```tsx
  pagination={{
      current: page,
      pageSize: limit,
      total: totalCount,
      onChange: (p, size) => {
          setPage(p);
          setLimit(size);
      },
      showSizeChanger: true,
      pageSizeOptions: ['10', '20', '50', '100'],
      showTotal: (total, range) => `Hiển thị ${range[0]}-${range[1]} / tổng số ${total} bản ghi`,
  }}
  ```

---

### 3.3. Dạng Thẻ Responsive (`Card Grid`)
- **Grid Layout**: `grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4`.
- **Card Styling**: `rounded-xl border-border shadow-sm hover:shadow-md transition-all duration-200 bg-card overflow-hidden flex flex-col justify-between`.
- **Phân trang Card View**: Sử dụng Antd `<Pagination>` đặt ở góc dưới phải khi `totalCount > 0`.

---

## 4. Quy Tắc Cho Modal Form (`EntityModal`)

- **Kích thước**: `centered`, `width={600}` hoặc `width={640}`.
- **Form Layout**: Form dọc `layout="vertical"` với grid 2 cột: `grid grid-cols-1 md:grid-cols-2 gap-x-4`.
- **Trạng thái hoạt động**: Dùng `Switch` với `checkedChildren="Hoạt động" unCheckedChildren="Khóa"`.
- **Nút bấm Footer**:
  - Khi xem (`mode === 'view'`): Chỉ có nút **Đóng**.
  - Khi tạo/sửa: Gồm nút **Hủy** và nút **Tạo mới / Cập nhật** (`type="primary"`, có `loading`).
- **Validation**: Đầy đủ rules thông báo lỗi bằng tiếng Việt rõ ràng.

---

## 5. Quy Tắc Về Màu Sắc & Typography (Lumina Theme)

- **Màu sắc**:
  - CTA Button chính: Luôn dùng `type="primary"` (Antd) hoặc `bg-primary-container` (`#8BC34A`).
  - Text số liệu / Tiền tệ / Mã: Luôn dùng `font-mono text-primary` hoặc `text-foreground`.
  - Không tự ý thêm box-shadow dày hoặc màu sắc ngoài bảng mã Lumina Tokens.
- **Typography**:
  - Tiêu đề / Nhãn: Geist sans-serif.
  - Số liệu tài chính, Mã code, Ngày tháng, Số thẻ, Bộ đếm: **Bắt buộc** dùng `font-mono` (`JetBrains Mono`).

---

## 6. Xử Lý Dữ Liệu & Hiệu Năng (Data & State)

1. **Debounce**: Mọi ô nhập tìm kiếm text filter **phải** debounce 400 - 500ms trước khi kích hoạt query.
2. **Invalidate Queries**: Sau khi tạo / sửa / xóa thành công, **bắt buộc** gọi `queryClient.invalidateQueries({ queryKey: [...] })` để đồng bộ dữ liệu ngay lập tức.
3. **Xác nhận xóa (Confirm Dialog)**: Luôn dùng `Modal.confirm` với tiêu đề, nội dung rõ ràng và `okType: 'danger'`.
4. **Thông báo (Notifications)**: Dùng `const { message } = App.useApp();` để hiển thị `message.success` hoặc `message.error`.
