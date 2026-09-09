"use client";

import { useEffect } from "react";
import { App, Form, Input, Modal, Select } from "antd";
import { useMutation } from "@tanstack/react-query";
import { apiService } from "@/lib/api";

export type DocumentType = {
  id: string;
  name: string;
  code: string;
  status: string;
  description?: string;
  created_at?: string;
};

interface DocumentTypeModalProps {
  open: boolean;
  data: DocumentType | null;
  token: string;
  onClose: () => void;
  onSaved: () => void;
}

export default function DocumentTypeModal({
  open,
  data,
  token,
  onClose,
  onSaved,
}: DocumentTypeModalProps) {
  const [form] = Form.useForm();
  const { message } = App.useApp();

  useEffect(() => {
    if (open) {
      if (data) {
        form.setFieldsValue(data);
      } else {
        form.resetFields();
        form.setFieldsValue({ status: "active" });
      }
    }
  }, [open, data, form]);

  const mutation = useMutation({
    mutationFn: (values: any) =>
      data
        ? apiService.updateDocumentType(token, data.id, values)
        : apiService.createDocumentType(token, values),
    onSuccess: () => {
      message.success(data ? "Cập nhật thành công" : "Tạo mới thành công");
      onSaved();
    },
    onError: (e: any) => message.error(e.message),
  });

  return (
    <Modal
      open={open}
      centered
      destroyOnHidden
      title={data ? "Chỉnh sửa loại tài liệu" : "Thêm loại tài liệu"}
      onCancel={onClose}
      onOk={() => form.validateFields().then((v) => mutation.mutate(v))}
      okText={data ? "Cập nhật" : "Tạo mới"}
      cancelText="Hủy"
      confirmLoading={mutation.isPending}
    >
      <Form form={form} layout="vertical" className="mt-4">
        <Form.Item
          name="code"
          label="Mã loại tài liệu"
          rules={[{ required: true, message: "Vui lòng nhập mã" }]}
        >
          <Input disabled={!!data} className="font-mono uppercase" />
        </Form.Item>
        <Form.Item
          name="name"
          label="Tên loại tài liệu"
          rules={[{ required: true, message: "Vui lòng nhập tên" }]}
        >
          <Input />
        </Form.Item>
        <Form.Item name="status" label="Trạng thái">
          <Select
            options={[
              { value: "active", label: "Hoạt động" },
              { value: "inactive", label: "Không hoạt động" },
            ]}
          />
        </Form.Item>
        <Form.Item name="description" label="Mô tả">
          <Input.TextArea rows={3} />
        </Form.Item>
      </Form>
    </Modal>
  );
}
