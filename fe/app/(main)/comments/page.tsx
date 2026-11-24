"use client";
import ListViewSwitch, { useListView } from '@/components/common/ListViewSwitch';
import type { ColumnsType } from 'antd/es/table';

import { useMemo, useState } from "react";
import {
  DeleteOutlined,
  EditOutlined,
  InfoCircleOutlined,
  PlusOutlined,
  SearchOutlined,
  StarFilled,
} from "@ant-design/icons";
import {
  App,
  Button,
  Card,
  Image as AntImage,
  Input,
  Modal,
  Pagination,
  Popconfirm,
  Rate,
  Select,
  Tag,
  Tooltip,
  Table,
  Upload,
} from "antd";
import type { UploadFile } from "antd/es/upload/interface";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import dayjs from "dayjs";
import { apiService } from "@/lib/api";
import { useAuth } from "@/components/provider/AuthProvider";

type ImageItem = {
  id: string;
  name: string;
  link: string;
  object_name: string;
  file_size?: number;
};

type Comment = {
  id: string;
  created_by: string;
  created_by_name?: string;
  comment: string;
  star: number;
  created_at: string;
  images: ImageItem[];
};

export default function CommentsPage() {
  const { token, user } = useAuth();
  const [viewMode, setViewMode] = useListView();
  const { message } = App.useApp();
  const queryClient = useQueryClient();

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Comment | null>(null);
  const [text, setText] = useState("");
  const [star, setStar] = useState(5);
  const [files, setFiles] = useState<UploadFile[]>([]);

  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);

  const query = useQuery({
    queryKey: ["comments", token],
    queryFn: async () => {
      const limit = 100;
      const first = await apiService.getComments(token!, 1, limit);
      const items: Comment[] = [...first.data.items];
      for (let page = 2; page <= Math.ceil(first.data.total / limit); page++) {
        const next = await apiService.getComments(token!, page, limit);
        items.push(...next.data.items);
      }
      return { ...first.data, items };
    },
    enabled: !!token,
  });

  const comments: Comment[] = query.data?.items || [];
  const total = Number(query.data?.total || comments.length);
  const average = Number(query.data?.average_star || 0);

  const count = (value: string) =>
    value === "all"
      ? comments.length
      : comments.filter((item) => item.star === Number(value)).length;

  const countWithImages = comments.filter((item) => item.images && item.images.length > 0).length;

  const filteredComments = useMemo(() => {
    let result = [...comments];

    if (filter === "with-images") {
      result = result.filter((item) => item.images && item.images.length > 0);
    } else if (filter !== "all") {
      result = result.filter((item) => item.star === Number(filter));
    }

    if (search.trim()) {
      const q = search.trim().toLowerCase();
      result = result.filter((item) => item.comment.toLowerCase().includes(q));
    }

    result.sort((a, b) => {
      if (sort === "oldest") {
        return dayjs(a.created_at).valueOf() - dayjs(b.created_at).valueOf();
      }
      if (sort === "highest") {
        return b.star - a.star;
      }
      if (sort === "lowest") {
        return a.star - b.star;
      }
      return dayjs(b.created_at).valueOf() - dayjs(a.created_at).valueOf();
    });

    return result;
  }, [comments, filter, search, sort]);

  const totalFiltered = filteredComments.length;
  const paginatedComments = filteredComments.slice(
    (page - 1) * pageSize,
    page * pageSize
  );

  const save = useMutation({
    mutationFn: async () => {
      const newImages = await Promise.all(
        files
          .filter((file) => file.originFileObj)
          .map(async (file) => {
            const uploaded = await apiService.uploadImage(
              token!,
              file.originFileObj as File,
              "comments"
            );
            return {
              name: uploaded.file_name,
              bucket_name: uploaded.bucket_name,
              object_name: uploaded.object_name,
              link: uploaded.url,
              file_size: uploaded.size,
            };
          })
      );

      const existingImages =
        editing && editing.images
          ? editing.images.filter((img) =>
              files.some((f) => f.url === img.link || f.uid === img.id)
            )
          : [];

      const payload = {
        comment: text,
        star,
        images: [...existingImages, ...newImages],
      };

      return editing
        ? apiService.updateComment(token!, editing.id, payload)
        : apiService.createComment(token!, payload);
    },
    onSuccess: () => {
      message.success(editing ? "Đã cập nhật nhận xét thành công" : "Đã thêm nhận xét mới");
      setOpen(false);
      queryClient.invalidateQueries({ queryKey: ["comments"] });
    },
    onError: (error: any) => message.error(error.message || "Thao tác thất bại"),
  });

  const remove = useMutation({
    mutationFn: (id: string) => apiService.deleteComment(token!, id),
    onSuccess: () => {
      message.success("Đã xóa nhận xét thành công");
      queryClient.invalidateQueries({ queryKey: ["comments"] });
    },
    onError: (error: any) => message.error(error.message || "Xóa thất bại"),
  });

  const showModal = (item?: Comment) => {
    setEditing(item || null);
    setText(item?.comment || "");
    setStar(item?.star || 5);
    if (item?.images) {
      setFiles(
        item.images.map((img) => ({
          uid: img.id,
          name: img.name,
          status: "done",
          url: img.link,
        }))
      );
    } else {
      setFiles([]);
    }
    setOpen(true);
  };

  const renderActions = (item: Comment) => item.created_by === user?.id ? (
    <div className="flex items-center gap-1">
      <Tooltip title="Chỉnh sửa nhận xét">
        <Button type="text" size="small" aria-label="Chỉnh sửa nhận xét"
          icon={<EditOutlined />} onClick={() => showModal(item)} />
      </Tooltip>
      <Popconfirm title="Xác nhận xóa nhận xét"
        description="Bạn có chắc chắn muốn xóa bài nhận xét này không?"
        okText="Xóa" cancelText="Hủy" okButtonProps={{ danger: true }}
        onConfirm={() => remove.mutate(item.id)}>
        <Tooltip title="Xóa nhận xét">
          <Button type="text" size="small" danger aria-label="Xóa nhận xét" icon={<DeleteOutlined />} />
        </Tooltip>
      </Popconfirm>
    </div>
  ) : null;

  const renderImages = (item: Comment) => item.images?.length > 0 ? (
    <div className="flex flex-wrap items-center gap-3 pt-3">
      <AntImage.PreviewGroup>
        <div className="flex flex-wrap gap-2">
          {item.images.map((img) => (
            <div key={img.id} className="overflow-hidden rounded-lg border border-border w-16 h-16 bg-muted shrink-0">
              <AntImage src={img.link} alt={img.name} width={64} height={64}
                className="object-cover w-full h-full rounded-lg" />
            </div>
          ))}
        </div>
      </AntImage.PreviewGroup>
      <span className="text-xs text-muted-foreground font-medium">{item.images.length} ảnh đính kèm</span>
    </div>
  ) : null;

  const columns: ColumnsType<Comment> = [
    { title: 'Người nhận xét', dataIndex: 'created_by_name', render: (name) => name || 'Người dùng' },
    { title: 'Đánh giá', dataIndex: 'star', render: (value) => <Rate disabled allowHalf value={value} /> },
    { title: 'Trạng thái', key: 'status', render: () => <Tag color="success">Đã duyệt</Tag> },
    { title: 'Nội dung', dataIndex: 'comment', render: (value) => <div className="min-w-48 max-w-lg whitespace-pre-wrap break-words">{value}</div> },
    { title: 'Hình ảnh', key: 'images', render: (_, item) => renderImages(item) },
    { title: 'Ngày tạo', dataIndex: 'created_at', render: (value) => dayjs(value).format('DD/MM/YYYY HH:mm') },
    { title: 'Thao tác', key: 'actions', render: (_, item) => renderActions(item) },
  ];

  const satisfactionRate = average > 0 ? Math.round((average / 5) * 100) : 0;

  return (
    <div className="comments-page mx-auto flex w-full max-w-6xl flex-col gap-6 pb-12 text-foreground">
      {/* BEGIN: Top Header and Stats Overview */}
      <section className="grid grid-cols-1 md:grid-cols-12 gap-5">
        {/* Card: Đánh giá trung bình (md:col-span-4) */}
        <Card
          bordered
          className="md:col-span-4 rounded-2xl border-border bg-card shadow-sm flex flex-col justify-between"
          styles={{ body: { padding: "24px", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between" } }}
        >
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Tổng quan xếp hạng
              </span>
              <Tag color="success" className="m-0 rounded-full border-0 px-2 py-0.5 text-xs font-medium">
                Đang hoạt động
              </Tag>
            </div>

            <h2 className="text-base font-semibold text-foreground mt-3">Đánh giá trung bình</h2>

            <div className="flex items-baseline gap-3 mt-3">
              <span className="text-4xl font-extrabold text-foreground tracking-tight">
                {average > 0 ? average.toFixed(1) : "0.0"}
              </span>
              <div className="flex flex-col">
                <Rate
                  disabled
                  allowHalf
                  value={average}
                  character={<StarFilled />}
                  className="text-amber-400 text-sm"
                />
                <span className="text-xs text-muted-foreground font-medium mt-1">
                  Dựa trên {total} đánh giá
                </span>
              </div>
            </div>
          </div>

          {/* Rating Breakdown Bar Mini */}
          <div className="mt-5 pt-3 border-t border-border flex items-center justify-between text-xs text-muted-foreground">
            <span>
              Tỷ lệ hài lòng: <strong className="text-foreground">{satisfactionRate}%</strong>
            </span>
            <span className="text-primary font-medium inline-flex items-center gap-1">
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                />
              </svg>
              Trung bình chuẩn
            </span>
          </div>
        </Card>

        {/* Card: Action Header & Filters (md:col-span-8) */}
        <Card
          bordered
          className="md:col-span-8 rounded-2xl border-border bg-card shadow-sm flex flex-col justify-between"
          styles={{ body: { padding: "24px", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between" } }}
        >
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-bold text-foreground tracking-tight m-0">
                  Tất cả nhận xét
                </h1>
                <Tag className="m-0 rounded-full px-2.5 py-0.5 text-xs font-semibold bg-muted text-muted-foreground border-border">
                  {total} bài viết
                </Tag>
              </div>
              <p className="text-sm text-muted-foreground mt-1 mb-0">
                Chia sẻ trải nghiệm kèm nhiều hình ảnh để giúp cộng đồng có góc nhìn thực tế nhất.
              </p>
            </div>

            {/* Primary Action Button */}
            <Button
              type="primary"
              icon={<PlusOutlined />}
              onClick={() => showModal()}
              className="bg-primary hover:bg-primary/90 text-primary-foreground font-medium h-10 px-4 rounded-xl shadow-sm shrink-0 flex items-center justify-center transition-all duration-200"
            >
              Thêm comment
            </Button>
          </div>

          {/* Inline Filters & Search */}
          <div className="mt-6 pt-4 border-t border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            {/* Filter Tabs */}
            <div className="flex items-center gap-1.5 overflow-x-auto text-xs pb-1 sm:pb-0">
              <Button
                size="small"
                type={filter === "all" ? "primary" : "text"}
                onClick={() => {
                  setFilter("all");
                  setPage(1);
                }}
                className={`rounded-lg font-medium text-xs ${
                  filter === "all"
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:bg-muted"
                }`}
              >
                Tất cả ({count("all")})
              </Button>
              <Button
                size="small"
                type={filter === "5" ? "primary" : "text"}
                onClick={() => {
                  setFilter("5");
                  setPage(1);
                }}
                className={`rounded-lg font-medium text-xs ${
                  filter === "5"
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:bg-muted"
                }`}
              >
                5 Sao ({count("5")})
              </Button>
              <Button
                size="small"
                type={filter === "3" ? "primary" : "text"}
                onClick={() => {
                  setFilter("3");
                  setPage(1);
                }}
                className={`rounded-lg font-medium text-xs ${
                  filter === "3"
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:bg-muted"
                }`}
              >
                3 Sao ({count("3")})
              </Button>
              <Button
                size="small"
                type={filter === "with-images" ? "primary" : "text"}
                onClick={() => {
                  setFilter("with-images");
                  setPage(1);
                }}
                className={`rounded-lg font-medium text-xs ${
                  filter === "with-images"
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:bg-muted"
                }`}
              >
                Có hình ảnh ({countWithImages})
              </Button>
            </div>

            {/* Search Input */}
            <div className="w-full sm:w-64">
              <Input
                allowClear
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Tìm theo nội dung..."
                prefix={<SearchOutlined className="text-muted-foreground" />}
                className="w-full text-xs rounded-lg bg-surface-container-highest border-border"
              />
            </div>
          </div>
        </Card>
      </section>
      {/* END: Top Header and Stats Overview */}

      {/* BEGIN: Comments Data Section */}
      <Card
        bordered
        className="rounded-2xl border-border bg-card shadow-sm overflow-hidden"
        styles={{ body: { padding: 0 } }}
      >
        {/* Header Controls Bar */}
        <div className="px-6 py-4 border-b border-border flex flex-wrap items-center justify-between gap-3 bg-card">
          <div className="flex items-center gap-2">
            <h3 className="font-semibold text-foreground text-sm m-0">
              Danh sách nhận xét
            </h3>
            <span className="text-xs text-muted-foreground">• Tự động cập nhật</span>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <ListViewSwitch value={viewMode} onChange={setViewMode} />
            <span>Sắp xếp:</span>
            <Select
              size="small"
              value={sort}
              onChange={setSort}
              className="text-xs w-36"
              options={[
                { value: "newest", label: "Mới nhất trước" },
                { value: "oldest", label: "Cũ nhất trước" },
                { value: "highest", label: "Đánh giá cao nhất" },
                { value: "lowest", label: "Đánh giá thấp nhất" },
              ]}
            />
          </div>
        </div>

        {viewMode === 'table' ? <div className="overflow-x-auto p-4"><Table<Comment>
          columns={columns}
          dataSource={paginatedComments}
          rowKey="id"
          loading={query.isLoading || query.isFetching}
          pagination={false}
          scroll={{ x: 'max-content' }}
          locale={{ emptyText: 'Chưa có nhận xét nào phù hợp với bộ lọc hiện tại.' }}
        /></div> : <>
        {/* Comment Cards Container */}
        <div className="p-3 flex flex-col gap-3 bg-muted/30">
          {query.isLoading ? (
            <div className="py-12 text-center text-sm text-muted-foreground">
              Đang tải danh sách nhận xét...
            </div>
          ) : paginatedComments.length === 0 ? (
            <div className="py-12 text-center text-sm text-muted-foreground">
              Chưa có comment nào phù hợp với bộ lọc hiện tại.
            </div>
          ) : (
            paginatedComments.map((item) => (
              <Card
                key={item.id}
                bordered
                className="rounded-xl border-border bg-card shadow-xs hover:border-primary/40 transition-all duration-200"
                styles={{ body: { padding: "12px" } }}
              >
                {/* Comment Card Header */}
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-border">
                  <div className="flex items-center gap-3">
                    <Rate
                      disabled
                      allowHalf
                      value={item.star}
                      character={<StarFilled />}
                      className="text-amber-400 text-sm"
                    />
                    <Tag color="warning" className="m-0 rounded border-0 px-2 py-0.5 text-xs font-semibold">
                      {item.star}.0 / 5.0
                    </Tag>
                    <Tag color="success" className="m-0 rounded-full border-0 px-2 py-0.5 text-xs font-medium">
                      Đã duyệt
                    </Tag>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="text-right text-xs text-muted-foreground">
                      <span className="font-medium text-foreground">
                        {dayjs(item.created_at).format("DD/MM/YYYY")}
                      </span>{" "}
                      • {dayjs(item.created_at).format("HH:mm")} (GMT+7)
                    </div>
                    {renderActions(item)}
                  </div>
                </div>

                <div className="mt-3 text-sm font-semibold text-foreground">
                  {item.created_by_name || "Người dùng"}
                </div>

                {/* Comment Body */}
                <p className="text-sm text-foreground leading-relaxed font-normal mt-2 mb-0 whitespace-pre-wrap">
                  {item.comment}
                </p>

                {/* Attached Images */}
                {renderImages(item)}
              </Card>
            ))
          )}
        </div>

        </>}

        {/* Ant Design Pagination Footer */}
        <div className="px-6 py-4 bg-muted/20 border-t border-border flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-muted-foreground">
          <div>
            Hiển thị{" "}
            <span className="font-semibold text-foreground">
              {totalFiltered === 0 ? 0 : (page - 1) * pageSize + 1}
            </span>{" "}
            đến{" "}
            <span className="font-semibold text-foreground">
              {Math.min(page * pageSize, totalFiltered)}
            </span>{" "}
            của <span className="font-semibold text-foreground">{totalFiltered}</span> comment
          </div>

          <Pagination
            current={page}
            pageSize={pageSize}
            total={totalFiltered}
            showSizeChanger
            pageSizeOptions={["5", "10", "20"]}
            onChange={(newPage, newPageSize) => {
              setPage(newPage);
              setPageSize(newPageSize);
            }}
            className="text-xs"
          />
        </div>
      </Card>
      {/* END: Comments Data Section */}

      {/* BEGIN: Quick Tip Notice */}
      <div className="p-4 rounded-xl bg-muted/60 border border-border flex items-start gap-3 text-xs text-muted-foreground">
        <InfoCircleOutlined className="text-base text-primary shrink-0 mt-0.5" />
        <div>
          <p className="font-semibold text-foreground m-0">Mẹo quản lý đánh giá hiệu quả:</p>
          <p className="mt-0.5 text-muted-foreground m-0">
            Bạn có thể nhấp vào biểu tượng chỉnh sửa để cập nhật nội dung hoặc bổ sung thêm hình ảnh chất lượng cao nhằm tăng độ uy tín cho bài đánh giá của mình.
          </p>
        </div>
      </div>
      {/* END: Quick Tip Notice */}

      {/* Create / Edit Comment Modal */}
      <Modal
        open={open}
        title={
          <span className="text-base font-semibold text-foreground">
            {editing ? "Chỉnh sửa nhận xét" : "Thêm nhận xét mới"}
          </span>
        }
        onCancel={() => setOpen(false)}
        onOk={() => save.mutate()}
        confirmLoading={save.isPending}
        okText="Lưu nhận xét"
        cancelText="Hủy"
        okButtonProps={{ className: "bg-primary text-primary-foreground hover:bg-primary/90" }}
      >
        <div className="flex flex-col gap-4 py-2">
          <div>
            <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider block mb-1.5">
              Đánh giá sao
            </label>
            <Rate
              value={star}
              onChange={setStar}
              character={<StarFilled />}
              className="text-amber-400 text-lg"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider block mb-1.5">
              Nội dung nhận xét
            </label>
            <Input.TextArea
              value={text}
              onChange={(e) => setText(e.target.value)}
              maxLength={1000}
              showCount
              rows={4}
              placeholder="Chia sẻ trải nghiệm thực tế của bạn về dịch vụ..."
              className="rounded-lg border-border"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider block mb-1.5">
              Hình ảnh đính kèm
            </label>
            <Upload
              multiple
              accept="image/*"
              listType="picture-card"
              fileList={files}
              beforeUpload={() => false}
              onChange={({ fileList }) => setFiles(fileList)}
            >
              <div className="flex flex-col items-center justify-center text-xs text-muted-foreground">
                <PlusOutlined className="text-sm" />
                <div className="mt-1">Tải ảnh lên</div>
              </div>
            </Upload>
          </div>
        </div>
      </Modal>
    </div>
  );
}
