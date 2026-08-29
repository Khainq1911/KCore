import React, { useEffect } from 'react';
import { Modal, Form, Input, Switch, Select, Button, App } from 'antd';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/components/provider/AuthProvider';
import { apiService } from '@/lib/api';


interface CategoryModalProps {
    visible: boolean;
    mode: 'create' | 'edit' | 'view';
    initialData?: any;
    onClose: () => void;
}

export default function CategoryModal({ visible, mode, initialData, onClose }: CategoryModalProps) {
    const [form] = Form.useForm();
    const { token } = useAuth();
    const queryClient = useQueryClient();
    const { message } = App.useApp();

    useEffect(() => {
        if (visible) {
            if (mode === 'create') {
                form.resetFields();
                form.setFieldsValue({
                    type: 'expense',
                    status: 'active',
                });
            } else if (initialData) {
                form.setFieldsValue({
                    code: initialData.code,
                    name: initialData.name,
                    type: initialData.type || 'expense',
                    status: initialData.status || 'active',
                    description: initialData.description || '',
                });
            }
        }
    }, [visible, mode, initialData, form]);

    const createMutation = useMutation({
        mutationFn: (values: any) =>
            apiService.createCategory(token!, {
                ...values,
                owner_type: 'user',
            }),
        onSuccess: () => {
            message.success('Tạo mới danh mục cá nhân thành công');
            queryClient.invalidateQueries({ queryKey: ['personalCategories'] });
            onClose();
        },
        onError: (error: any) => {
            message.error(error.message || 'Có lỗi xảy ra khi tạo danh mục');
        },
    });

    const updateMutation = useMutation({
        mutationFn: (values: any) => {
            const { code, ...updatePayload } = values;
            return apiService.updateCategory(token!, initialData.id, updatePayload);
        },
        onSuccess: () => {
            message.success('Cập nhật danh mục cá nhân thành công');
            queryClient.invalidateQueries({ queryKey: ['personalCategories'] });
            onClose();
        },
        onError: (error: any) => {
            message.error(error.message || 'Có lỗi xảy ra khi cập nhật danh mục');
        },
    });

    const handleSubmit = () => {
        form.validateFields().then((values) => {
            if (mode === 'create') {
                createMutation.mutate(values);
            } else if (mode === 'edit') {
                updateMutation.mutate(values);
            }
        });
    };

    const getTitle = () => {
        if (mode === 'create') return 'Thêm mới danh mục cá nhân';
        if (mode === 'edit') return 'Chỉnh sửa danh mục cá nhân';
        return 'Chi tiết danh mục cá nhân';
    };

    const isView = mode === 'view';
    const isLoading = createMutation.isPending || updateMutation.isPending;

    return (
        <Modal
            title={getTitle()}
            open={visible}
            onCancel={onClose}
            footer={
                isView
                    ? [
                          <Button key="close" onClick={onClose}>
                              Đóng
                          </Button>,
                      ]
                    : [
                          <Button key="cancel" onClick={onClose}>
                              Hủy
                          </Button>,
                          <Button
                              key="submit"
                              type="primary"
                              onClick={handleSubmit}
                              loading={isLoading}
                          >
                              {mode === 'create' ? 'Tạo mới' : 'Cập nhật'}
                          </Button>,
                      ]
            }
            centered
            width={600}
        >
            <Form
                form={form}
                layout="vertical"
                disabled={isView || isLoading}
                className="mt-4"
            >
                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-4">
                    <Form.Item
                        name="code"
                        label="Mã danh mục"
                        rules={[
                            { required: true, message: 'Vui lòng nhập mã danh mục' },
                            { pattern: /^[A-Za-z0-9_-]+$/, message: 'Mã chỉ chứa chữ cái, số, gạch nối hoặc gạch dưới' },
                        ]}
                    >
                        <Input
                            placeholder="VD: FOOD, SHOPPING"
                            disabled={mode === 'edit' || isView}
                            className="font-mono uppercase"
                            onChange={(e) => {
                                form.setFieldsValue({ code: e.target.value.toUpperCase() });
                            }}
                        />
                    </Form.Item>

                    <Form.Item
                        name="name"
                        label="Tên danh mục"
                        rules={[{ required: true, message: 'Vui lòng nhập tên danh mục' }]}
                    >
                        <Input placeholder="VD: Ăn uống, Mua sắm" />
                    </Form.Item>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-4">
                    <Form.Item
                        name="type"
                        label="Loại danh mục"
                        rules={[{ required: true, message: 'Vui lòng chọn loại danh mục' }]}
                    >
                        <Select
                            placeholder="Chọn loại"
                            options={[
                                { value: 'expense', label: 'Chi tiêu' },
                                { value: 'income', label: 'Thu nhập' },
                                { value: 'other', label: 'Khác' },
                            ]}
                        />
                    </Form.Item>

                    <Form.Item
                        name="status"
                        label="Trạng thái"
                        valuePropName="checked"
                        getValueProps={(value) => ({ checked: value === 'active' })}
                        getValueFromEvent={(e) => (e ? 'active' : 'inactive')}
                    >
                        <Switch checkedChildren="Hoạt động" unCheckedChildren="Khóa" />
                    </Form.Item>
                </div>

                <Form.Item name="description" label="Mô tả">
                    <Input.TextArea rows={3} placeholder="Mô tả chi tiết về danh mục..." />
                </Form.Item>
            </Form>
        </Modal>
    );
}
