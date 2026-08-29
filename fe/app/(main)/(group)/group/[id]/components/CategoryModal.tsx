"use client";

import React, { useEffect } from 'react';
import { Modal, Form, Input, Select, Button, App } from 'antd';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiService } from '@/lib/api';
import { useAuth } from '@/components/provider/AuthProvider';

interface CategoryModalProps {
    visible: boolean;
    onClose: () => void;
    mode: 'create' | 'edit' | 'view';
    initialData?: any;
    defaultOwnerType?: 'user' | 'group';
    groupId?: string;
    onSuccess?: () => void;
}

export default function CategoryModal({
    visible,
    onClose,
    mode,
    initialData,
    defaultOwnerType = 'group',
    groupId,
    onSuccess
}: CategoryModalProps) {
    const [form] = Form.useForm();
    const { token } = useAuth();
    const { message } = App.useApp();
    const queryClient = useQueryClient();

    useEffect(() => {
        if (visible) {
            if (initialData && (mode === 'edit' || mode === 'view')) {
                form.setFieldsValue({
                    name: initialData.name,
                    code: initialData.code,
                    type: initialData.type || 'expense',
                    status: initialData.status || 'active',
                    description: initialData.description || '',
                });
            } else {
                form.resetFields();
                form.setFieldsValue({
                    type: 'expense',
                    status: 'active',
                });
            }
        }
    }, [visible, initialData, mode, form]);

    const createMutation = useMutation({
        mutationFn: (data: any) => apiService.createCategory(token!, data),
        onSuccess: () => {
            message.success('Tạo danh mục thành công');
            queryClient.invalidateQueries({ queryKey: ['categories'] });
            if (groupId) {
                queryClient.invalidateQueries({ queryKey: ['groupCategories', groupId] });
            }
            onClose();
            onSuccess?.();
        },
        onError: (err: any) => {
            message.error(err?.message || 'Có lỗi xảy ra khi tạo danh mục');
        }
    });

    const updateMutation = useMutation({
        mutationFn: (data: any) => apiService.updateCategory(token!, initialData?.id, data),
        onSuccess: () => {
            message.success('Cập nhật danh mục thành công');
            queryClient.invalidateQueries({ queryKey: ['categories'] });
            if (groupId) {
                queryClient.invalidateQueries({ queryKey: ['groupCategories', groupId] });
            }
            onClose();
            onSuccess?.();
        },
        onError: (err: any) => {
            message.error(err?.message || 'Có lỗi xảy ra khi cập nhật danh mục');
        }
    });

    const handleSubmit = async () => {
        try {
            const values = await form.validateFields();
            if (mode === 'create') {
                const payload: any = {
                    name: values.name,
                    code: values.code,
                    type: values.type,
                    status: values.status,
                    description: values.description,
                    owner_type: defaultOwnerType,
                };
                if (defaultOwnerType === 'group' && groupId) {
                    payload.group_id = groupId;
                }
                createMutation.mutate(payload);
            } else if (mode === 'edit') {
                // Code cannot be updated
                const payload: any = {
                    name: values.name,
                    type: values.type,
                    status: values.status,
                    description: values.description,
                };
                updateMutation.mutate(payload);
            }
        } catch (error) {
            // Form validation error
        }
    };

    const isView = mode === 'view';
    const isEdit = mode === 'edit';
    const title = mode === 'create' ? 'Thêm mới danh mục' : isEdit ? 'Chỉnh sửa danh mục' : 'Chi tiết danh mục';

    return (
        <Modal
            title={<span className="font-semibold text-lg text-foreground">{title}</span>}
            open={visible}
            onCancel={onClose}
            footer={isView ? (
                <Button onClick={onClose}>Đóng</Button>
            ) : (
                <div className="flex justify-end gap-2">
                    <Button onClick={onClose}>Hủy</Button>
                    <button
                        type="button"
                        onClick={handleSubmit}
                        disabled={createMutation.isPending || updateMutation.isPending}
                        className="bg-primary-container text-on-primary-container px-4 py-1.5 rounded-lg text-sm font-semibold hover:opacity-90 active:scale-[.98] transition-all disabled:opacity-50"
                    >
                        {createMutation.isPending || updateMutation.isPending ? 'Đang lưu...' : mode === 'create' ? 'Tạo mới' : 'Cập nhật'}
                    </button>
                </div>
            )}
            destroyOnHidden
            centered
            width={520}
        >
            <Form
                form={form}
                layout="vertical"
                className="mt-4"
                disabled={isView}
            >
                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-4">
                    <Form.Item
                        name="name"
                        label={<span className="font-medium text-xs text-on-surface-variant uppercase tracking-wider">Tên danh mục</span>}
                        rules={[{ required: true, message: 'Vui lòng nhập tên danh mục' }]}
                    >
                        <Input placeholder="Ví dụ: Ăn uống, Tiền nhà..." className="rounded-lg py-1.5" />
                    </Form.Item>

                    <Form.Item
                        name="code"
                        label={
                            <span className="font-medium text-xs text-on-surface-variant uppercase tracking-wider">
                                Mã danh mục {isEdit && <span className="text-xs lowercase text-muted-foreground font-normal">(không thể sửa)</span>}
                            </span>
                        }
                        rules={[{ required: true, message: 'Vui lòng nhập mã danh mục' }]}
                    >
                        <Input 
                            placeholder="Ví dụ: FOOD, RENT..." 
                            className="font-mono rounded-lg py-1.5 uppercase" 
                            disabled={isEdit || isView} 
                        />
                    </Form.Item>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-4">
                    <Form.Item
                        name="type"
                        label={<span className="font-medium text-xs text-on-surface-variant uppercase tracking-wider">Loại</span>}
                        rules={[{ required: true, message: 'Vui lòng chọn loại danh mục' }]}
                    >
                        <Select
                            placeholder="Chọn loại"
                            className="w-full"
                            options={[
                                { label: 'Chi tiêu (Expense)', value: 'expense' },
                                { label: 'Thu nhập (Income)', value: 'income' },
                                { label: 'Khác (Other)', value: 'other' },
                            ]}
                        />
                    </Form.Item>

                    <Form.Item
                        name="status"
                        label={<span className="font-medium text-xs text-on-surface-variant uppercase tracking-wider">Trạng thái</span>}
                        rules={[{ required: true, message: 'Vui lòng chọn trạng thái' }]}
                    >
                        <Select
                            placeholder="Chọn trạng thái"
                            className="w-full"
                            options={[
                                { label: 'Hoạt động', value: 'active' },
                                { label: 'Tạm ngưng', value: 'inactive' },
                            ]}
                        />
                    </Form.Item>
                </div>

                <Form.Item
                    name="description"
                    label={<span className="font-medium text-xs text-on-surface-variant uppercase tracking-wider">Mô tả</span>}
                >
                    <Input.TextArea rows={3} placeholder="Mô tả chi tiết về danh mục..." className="rounded-lg" />
                </Form.Item>
            </Form>
        </Modal>
    );
}
