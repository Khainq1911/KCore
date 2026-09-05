"use client";

import React, { useEffect, useState } from 'react';
import { Modal, Form, Input, Select, InputNumber, Switch, Button, App } from 'antd';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/components/provider/AuthProvider';
import { useIsMobile } from '@/hooks/use-mobile';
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
    const isMobile = useIsMobile();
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

    // Fetch accounts for deduction / deposit
    const { data: accountsData, isLoading: isAccountsLoading } = useQuery({
        queryKey: ['accountsForTxModal'],
        queryFn: () => apiService.getAllAccounts(token!, { limit: 100, is_active: true }),
        enabled: !!token && visible,
    });

    const accountsList = accountsData?.items || accountsData?.data?.items || (Array.isArray(accountsData?.data) ? accountsData.data : (Array.isArray(accountsData) ? accountsData : []));

    useEffect(() => {
        if (visible) {
            if (mode === 'create') {
                form.resetFields();
                form.setFieldsValue({
                    type: 'expense',
                    status: 'completed',
                    owner_type: ownerType,
                    group_id: groupId,
                });
            } else if (initialData) {
                form.setFieldsValue({
                    code: initialData.code,
                    name: initialData.name,
                    type: initialData.type || 'expense',
                    category_id: initialData.category_id,
                    account_id: initialData.account_id,
                    amount: initialData.amount,
                    status: initialData.status || 'completed',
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
            queryClient.invalidateQueries({ queryKey: ['accounts'] });
            queryClient.invalidateQueries({ queryKey: ['accountsForTxModal'] });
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
            styles={{
                body: {
                    maxHeight: isMobile ? 'calc(100dvh - 180px)' : '800px',
                    overflowY: 'auto',
                }
            }}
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
                initialValues={{ type: 'expense', status: 'completed' }}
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
                        tooltip={mode === 'create' ? 'Mã giao dịch sẽ được hệ thống tự động tạo' : undefined}
                    >
                        <Input
                            placeholder={mode === 'create' ? 'Hệ thống tự động tạo mã' : 'Mã giao dịch'}
                            disabled={true}
                            className="font-mono uppercase"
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
                            onChange={() => {
                                form.validateFields(['amount']);
                            }}
                            options={[
                                { label: 'Chi tiêu (Expense)', value: 'expense' },
                                { label: 'Thu nhập (Income)', value: 'income' },
                                { label: 'Chuyển khoản (Transfer)', value: 'transfer' },
                                { label: 'Hoàn tiền (Refund)', value: 'refund' },
                                { label: 'Nạp quỹ nhóm (Group Deposit)', value: 'group_deposit' },
                                { label: 'Nạp mục tiêu (Goal Deposit)', value: 'goal_deposit' },
                                { label: 'Điều chỉnh (Adjustment)', value: 'adjustment' },
                            ]}
                        />
                    </Form.Item>

                    <Form.Item
                        label="Danh mục"
                        name="category_id"
                    >
                        <Select
                            placeholder={isCategoriesLoading ? 'Đang tải danh mục...' : 'Chọn danh mục (tùy chọn)'}
                            allowClear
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
                        dependencies={['account_id', 'type']}
                        rules={[
                            { required: true, message: 'Vui lòng nhập số tiền' },
                            { type: 'number', min: 1, message: 'Số tiền phải lớn hơn 0' },
                            ({ getFieldValue }) => ({
                                validator(_, value) {
                                    if (!value) return Promise.resolve();
                                    const accountId = getFieldValue('account_id');
                                    const type = getFieldValue('type');
                                    const isDeduction = ['expense', 'transfer', 'group_deposit', 'goal_deposit', 'adjustment'].includes(type);
                                    if (accountId && isDeduction) {
                                        const selectedAcc = accountsList.find((acc: any) => acc.id === accountId);
                                        if (selectedAcc && Number(value) > (selectedAcc.current_balance || 0)) {
                                            const formattedBalance = new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(selectedAcc.current_balance || 0);
                                            return Promise.reject(new Error(`Số tiền giao dịch vượt quá số dư tài khoản (${formattedBalance})`));
                                        }
                                    }
                                    return Promise.resolve();
                                },
                            }),
                        ]}
                    >
                        <InputNumber
                            className="w-full font-mono"
                            style={{ width: '100%' }}
                            placeholder="0"
                            formatter={(value) => `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                            parser={(value) => Number(value?.replace(/\$\s?|(,*)/g, '')) as any}
                            suffix="₫"
                        />
                    </Form.Item>

                    <Form.Item
                        label="Tài khoản thanh toán"
                        name="account_id"
                        rules={[{ required: true, message: 'Vui lòng chọn tài khoản thanh toán' }]}
                        tooltip="Số dư tài khoản sẽ tự động được cập nhật tương ứng khi tạo giao dịch"
                    >
                        <Select
                            placeholder={isAccountsLoading ? 'Đang tải tài khoản...' : 'Chọn tài khoản thanh toán'}
                            loading={isAccountsLoading}
                            onChange={() => {
                                form.validateFields(['amount']);
                            }}
                            options={accountsList.map((acc: any) => ({
                                label: `${acc.account_name} (${new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(acc.current_balance)})`,
                                value: acc.id,
                            }))}
                        />
                    </Form.Item>
                </div>

                <Form.Item
                    name="status"
                    label="Trạng thái"
                    rules={[{ required: true, message: 'Vui lòng chọn trạng thái' }]}
                >
                    <Select
                        placeholder="Chọn trạng thái"
                        options={[
                            { label: 'Hoàn thành (Completed)', value: 'completed' },
                            { label: 'Chờ xử lý (Pending)', value: 'pending' },
                            { label: 'Đã hủy (Cancelled)', value: 'cancelled' },
                            { label: 'Đã hoàn tác (Reversed)', value: 'reversed' },
                        ]}
                    />
                </Form.Item>

                <Form.Item name="description" label="Mô tả">
                    <Input.TextArea rows={3} placeholder="Mô tả chi tiết về giao dịch nếu có..." />
                </Form.Item>
            </Form>
        </Modal>
    );
}
