"use client";

import React, { useEffect, useState } from 'react';
import { Modal, Form, Input, Select, InputNumber, Switch, Button, App } from 'antd';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/components/provider/AuthProvider';
import { apiService } from '@/lib/api';

interface TransactionModalProps {
    visible: boolean;
    mode: 'create' | 'edit' | 'view';
    ownerType: 'user' | 'group';
    groupId?: string;
    initialData?: any;
    onClose: () => void;
    onSuccess?: () => void;
}

export default function TransactionModal({
    visible,
    mode,
    ownerType,
    groupId,
    initialData,
    onClose,
    onSuccess,
}: TransactionModalProps) {
    const [form] = Form.useForm();
    const { token } = useAuth();
    const queryClient = useQueryClient();
    const { message } = App.useApp();

    const [selectedGroupId, setSelectedGroupId] = useState<string | undefined>(groupId);

    // Update selectedGroupId when props change
    useEffect(() => {
        if (groupId) {
            setSelectedGroupId(groupId);
        } else if (initialData?.group_id) {
            setSelectedGroupId(initialData.group_id);
        }
    }, [groupId, initialData]);

    // Fetch user groups if ownerType is group and groupId is not fixed
    const { data: groupsData } = useQuery({
        queryKey: ['myGroupsListForTxModal'],
        queryFn: () => apiService.getAllGroups(token!, 1, 100),
        enabled: !!token && ownerType === 'group' && !groupId,
    });

    const groupsList = groupsData?.items || groupsData?.data?.items || (Array.isArray(groupsData?.data) ? groupsData.data : (Array.isArray(groupsData) ? groupsData : []));

    // Fetch relevant categories (user or group)
    const effectiveGroupId = groupId || selectedGroupId;
    const { data: categoriesData, isLoading: isCategoriesLoading } = useQuery({
        queryKey: ['categoriesForTxModal', ownerType, effectiveGroupId],
        queryFn: () =>
            apiService.getAllCategories(token!, {
                owner_type: ownerType,
                group_id: ownerType === 'group' ? effectiveGroupId : undefined,
                limit: 100,
                status: 'active',
            }),
        enabled: !!token && visible && (ownerType === 'user' || (ownerType === 'group' && !!effectiveGroupId)),
    });

    const categoriesList = categoriesData?.items || categoriesData?.data?.items || (Array.isArray(categoriesData?.data) ? categoriesData.data : (Array.isArray(categoriesData) ? categoriesData : []));

    useEffect(() => {
        if (visible) {
            if (mode === 'create') {
                form.resetFields();
                form.setFieldsValue({
                    type: 'expense',
                    status: 'active',
                    owner_type: ownerType,
                    group_id: groupId,
                });
            } else if (initialData) {
                form.setFieldsValue({
                    code: initialData.code,
                    name: initialData.name,
                    type: initialData.type || 'expense',
                    category_id: initialData.category_id,
                    amount: initialData.amount,
                    status: initialData.status || 'active',
                    description: initialData.description || '',
                    group_id: initialData.group_id,
                });
                if (initialData.group_id) {
                    setSelectedGroupId(initialData.group_id);
                }
            }
        }
    }, [visible, mode, initialData, ownerType, groupId, form]);

    const createMutation = useMutation({
        mutationFn: (values: any) => {
            const payload = {
                ...values,
                owner_type: ownerType,
                group_id: ownerType === 'group' ? (groupId || values.group_id) : undefined,
                amount: Number(values.amount),
            };
            return apiService.createTransaction(token!, payload);
        },
        onSuccess: () => {
            message.success('Tạo mới giao dịch thành công');
            queryClient.invalidateQueries({ queryKey: ['personalTransactions'] });
            queryClient.invalidateQueries({ queryKey: ['userTransactions'] });
            queryClient.invalidateQueries({ queryKey: ['groupTransactionsList'] });
            queryClient.invalidateQueries({ queryKey: ['groupTransactions'] });
            if (onSuccess) onSuccess();
            onClose();
        },
        onError: (error: any) => {
            message.error(error.message || 'Có lỗi xảy ra khi tạo giao dịch');
        },
    });

    const updateMutation = useMutation({
        mutationFn: (values: any) => {
            const { code, group_id, owner_type, ...updatePayload } = values;
            return apiService.updateTransaction(token!, initialData.id, {
                ...updatePayload,
                amount: Number(values.amount),
            });
        },
        onSuccess: () => {
            message.success('Cập nhật giao dịch thành công');
            queryClient.invalidateQueries({ queryKey: ['personalTransactions'] });
            queryClient.invalidateQueries({ queryKey: ['userTransactions'] });
            queryClient.invalidateQueries({ queryKey: ['groupTransactionsList'] });
            queryClient.invalidateQueries({ queryKey: ['groupTransactions'] });
            if (onSuccess) onSuccess();
            onClose();
        },
        onError: (error: any) => {
            message.error(error.message || 'Có lỗi xảy ra khi cập nhật giao dịch');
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
        const entityText = ownerType === 'group' ? 'giao dịch nhóm' : 'giao dịch cá nhân';
        if (mode === 'create') return `Thêm mới ${entityText}`;
        if (mode === 'edit') return `Chỉnh sửa ${entityText}`;
        return `Chi tiết ${entityText}`;
    };

    const isView = mode === 'view';
    const isLoading = createMutation.isPending || updateMutation.isPending;

    return (
        <Modal
            title={getTitle()}
            open={visible}
            onCancel={onClose}
            centered
            width={600}
            footer={
                isView
                    ? [
                          <Button key="close" onClick={onClose}>
                              Đóng
                          </Button>,
                      ]
                    : [
                          <Button key="cancel" onClick={onClose} disabled={isLoading}>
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
        >
            <Form
                form={form}
                layout="vertical"
                disabled={isView || isLoading}
                className="mt-4"
                initialValues={{ type: 'expense', status: 'active' }}
            >
                {ownerType === 'group' && !groupId && (
                    <Form.Item
                        label="Nhóm"
                        name="group_id"
                        rules={[{ required: true, message: 'Vui lòng chọn nhóm' }]}
                    >
                        <Select
                            placeholder="Chọn nhóm áp dụng"
                            disabled={mode !== 'create'}
                            onChange={(val) => {
                                setSelectedGroupId(val);
                                form.setFieldValue('category_id', undefined);
                            }}
                            options={groupsList.map((g: any) => ({
                                label: `${g.name} (${g.code})`,
                                value: g.id,
                            }))}
                        />
                    </Form.Item>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-4">
                    <Form.Item
                        label="Mã giao dịch"
                        name="code"
                        rules={[
                            { required: true, message: 'Vui lòng nhập mã giao dịch' },
                            { pattern: /^[A-Za-z0-9_-]+$/, message: 'Mã chỉ chứa chữ cái, số, gạch nối hoặc gạch dưới' },
                        ]}
                    >
                        <Input
                            placeholder="VD: TX001, EXPENSE01"
                            disabled={mode === 'edit' || isView}
                            className="font-mono uppercase"
                            onChange={(e) => {
                                form.setFieldsValue({ code: e.target.value.toUpperCase() });
                            }}
                        />
                    </Form.Item>

                    <Form.Item
                        label="Tên giao dịch"
                        name="name"
                        rules={[{ required: true, message: 'Vui lòng nhập tên giao dịch' }]}
                    >
                        <Input placeholder="VD: Ăn trưa, Tiền lương..." />
                    </Form.Item>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-4">
                    <Form.Item
                        label="Loại giao dịch"
                        name="type"
                        rules={[{ required: true, message: 'Vui lòng chọn loại giao dịch' }]}
                    >
                        <Select
                            placeholder="Chọn loại"
                            options={[
                                { label: 'Chi tiêu (Expense)', value: 'expense' },
                                { label: 'Thu nhập (Income)', value: 'income' },
                                { label: 'Chuyển khoản (Transfer)', value: 'transfer' },
                            ]}
                        />
                    </Form.Item>

                    <Form.Item
                        label="Danh mục"
                        name="category_id"
                        rules={[{ required: true, message: 'Vui lòng chọn danh mục' }]}
                    >
                        <Select
                            placeholder={isCategoriesLoading ? 'Đang tải danh mục...' : 'Chọn danh mục'}
                            loading={isCategoriesLoading}
                            options={categoriesList.map((cat: any) => ({
                                label: `${cat.name} (${cat.code})`,
                                value: cat.id,
                            }))}
                        />
                    </Form.Item>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-4">
                    <Form.Item
                        label="Số tiền (VNĐ)"
                        name="amount"
                        rules={[
                            { required: true, message: 'Vui lòng nhập số tiền' },
                            { type: 'number', min: 1, message: 'Số tiền phải lớn hơn 0' },
                        ]}
                    >
                        <InputNumber
                            className="w-full font-mono"
                            placeholder="0"
                            formatter={(value) => `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                            parser={(value) => Number(value?.replace(/\$\s?|(,*)/g, '')) as any}
                            suffix="₫"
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
                    <Input.TextArea rows={3} placeholder="Mô tả chi tiết về giao dịch nếu có..." />
                </Form.Item>
            </Form>
        </Modal>
    );
}
