"use client";

import React, { useEffect, useRef, useState } from 'react';
import { Modal, Form, Input, Select, InputNumber, Button, App, Upload, Image, Space } from 'antd';
import type { UploadFile, UploadProps } from 'antd';
import { UploadOutlined } from '@ant-design/icons';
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
    const [documents, setDocuments] = useState<any[]>([]);
    const [attachmentFiles, setAttachmentFiles] = useState<UploadFile[]>([]);
    const pendingUploads = useRef<Set<string>>(new Set());
    const receiptInputRef = useRef<HTMLInputElement>(null);
    const [isExtractingReceipt, setIsExtractingReceipt] = useState(false);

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

    // Fetch transaction detail by ID (including presigned URLs) when viewing or editing
    const txId = initialData?.id;
    const { data: txDetailData, isLoading: isTxDetailLoading, refetch: refetchTxDetail } = useQuery({
        queryKey: ['transactionDetail', txId, token],
        queryFn: async () => {
            if (!txId) return null;
            const res = await apiService.getTransactionById(token!, txId);
            const tx = res?.data || res;
            if (tx?.documents?.length) {
                const docsWithPresigned = await Promise.all(
                    tx.documents.map(async (doc: any) => {
                        if (doc.object_name) {
                            try {
                                const presignRes = await apiService.getPresignedUrl(token!, doc.object_name);
                                return {
                                    ...doc,
                                    url: presignRes?.url || doc.url,
                                };
                            } catch (e) {
                                return doc;
                            }
                        }
                        return doc;
                    })
                );
                return { ...tx, documents: docsWithPresigned };
            }
            return tx;
        },
        enabled: !!token && !!txId && visible && mode !== 'create',
        staleTime: 0,
        gcTime: 0,
        refetchOnMount: 'always',
    });

    useEffect(() => {
        if (!visible) return;

        if (mode === 'create') {
            form.resetFields();
            setDocuments([]);
            setAttachmentFiles([]);
            pendingUploads.current.clear();
            form.setFieldsValue({
                type: 'expense',
                status: 'completed',
                owner_type: ownerType,
                group_id: groupId,
            });
            return;
        }

        // Trigger refetch for fresh details when opening existing transaction
        refetchTxDetail();

        const currentData = txDetailData || initialData;
        if (currentData) {
            const existingDocuments = currentData.documents || [];
            setDocuments(existingDocuments);
            setAttachmentFiles(existingDocuments.map((doc: any) => ({
                uid: doc.id || doc.object_name,
                name: doc.file_name,
                status: 'done' as const,
                url: doc.url,
            })));
            form.setFieldsValue({
                code: currentData.code,
                name: currentData.name,
                type: currentData.type || 'expense',
                category_id: currentData.category_id || currentData.category?.id,
                account_id: currentData.account_id,
                amount: currentData.amount,
                status: currentData.status || 'completed',
                description: currentData.description || '',
                group_id: currentData.group_id,
            });
            if (currentData.group_id) {
                setSelectedGroupId(currentData.group_id);
            }
        }
    }, [visible, mode, initialData, txDetailData, ownerType, groupId, form, refetchTxDetail]);

    const cleanupPendingUploads = async () => {
        const objects = Array.from(pendingUploads.current);
        pendingUploads.current.clear();
        await Promise.allSettled(objects.map((objectName) => apiService.deleteUploadedFile(token!, objectName)));
    };

    const uploadProps: UploadProps = {
        accept: 'image/*',
        multiple: true,
        fileList: attachmentFiles,
        beforeUpload: (file) => {
            if (!file.type.startsWith('image/')) {
                message.error('Chỉ được chọn file ảnh');
                return Upload.LIST_IGNORE;
            }
            if (file.size > 10 * 1024 * 1024) {
                message.error('Ảnh không được vượt quá 10 MB');
                return Upload.LIST_IGNORE;
            }
            return true;
        },
        customRequest: async ({ file, onError, onProgress, onSuccess }) => {
            const rawFile = file as File;
            const uid = (rawFile as any).uid;
            try {
                onProgress?.({ percent: 20 });
                const uploaded = await apiService.uploadImage(token!, rawFile);
                pendingUploads.current.add(uploaded.object_name);
                let presignedUrl = uploaded.url;
                if (uploaded.object_name) {
                    try {
                        const presignRes = await apiService.getPresignedUrl(token!, uploaded.object_name);
                        if (presignRes?.url) {
                            presignedUrl = presignRes.url;
                        }
                    } catch (e) {
                        // ignore
                    }
                }
                const docItem = { ...uploaded, url: presignedUrl };
                setDocuments((current) => [...current, docItem]);
                setAttachmentFiles((current) => current.map((item) => item.uid === uid ? { ...item, status: 'done', url: presignedUrl } : item));
                onProgress?.({ percent: 100 });
                onSuccess?.(docItem);

            } catch (error) {
                onError?.(error as Error);
            }
        },
        onChange: ({ fileList }) => setAttachmentFiles(fileList),
        onRemove: async (file) => {
            const document = documents.find((item) => item.id === file.uid || item.object_name === file.response?.object_name || item.url === file.url);
            if (document?.object_name && pendingUploads.current.has(document.object_name)) {
                await apiService.deleteUploadedFile(token!, document.object_name).catch(() => undefined);
                pendingUploads.current.delete(document.object_name);
            }
            setDocuments((current) => current.filter((item) => item.id !== file.uid && item.object_name !== document?.object_name));
            return true;
        },
    };

    const handleReceiptExtraction = async (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        event.target.value = '';
        if (!file) return;

        if (!file.type.startsWith('image/')) {
            message.error('Chỉ được chọn file ảnh hóa đơn');
            return;
        }
        if (file.size > 10 * 1024 * 1024) {
            message.error('Ảnh hóa đơn không được vượt quá 10 MB');
            return;
        }

        setIsExtractingReceipt(true);
        try {
            const receipt = await apiService.extractReceipt(token!, file);
            const extractedValues: Record<string, string | number> = {};
            if (receipt.name?.trim()) extractedValues.name = receipt.name.trim();
            if (Number(receipt.total_price) > 0) extractedValues.amount = Math.round(Number(receipt.total_price));

            if (Object.keys(extractedValues).length === 0) {
                message.warning('Không tìm thấy tên hoặc số tiền trên hóa đơn');
                return;
            }
            form.setFieldsValue(extractedValues);
            message.success('Đã lấy tên và số tiền từ hóa đơn');
        } catch (error: any) {
            message.error(error?.message || 'Không thể đọc thông tin từ hóa đơn');
        } finally {
            setIsExtractingReceipt(false);
        }
    };

    const createMutation = useMutation({
        mutationFn: (values: any) => {
            const payload = {
                ...values,
                owner_type: ownerType,
                group_id: ownerType === 'group' ? (groupId || values.group_id) : undefined,
                amount: Number(values.amount),
                documents,
            };
            return apiService.createTransaction(token!, payload);
        },
        onSuccess: async () => {
            pendingUploads.current.clear();
            message.success('Tạo mới giao dịch thành công');
            await Promise.all([
                queryClient.invalidateQueries({ queryKey: ['transactionDetail'] }),
                queryClient.invalidateQueries({ queryKey: ['personalTransactions'] }),
                queryClient.invalidateQueries({ queryKey: ['userTransactions'] }),
                queryClient.invalidateQueries({ queryKey: ['groupTransactionsList'] }),
                queryClient.invalidateQueries({ queryKey: ['groupTransactions'] }),
                queryClient.invalidateQueries({ queryKey: ['accounts'] }),
                queryClient.invalidateQueries({ queryKey: ['accountsForTxModal'] }),
            ]);
            if (onSuccess) onSuccess();
            onClose();
        },
        onError: (error: any) => {
            cleanupPendingUploads();
            message.error(error.message || 'Có lỗi xảy ra khi tạo giao dịch');
        },
    });

    const updateMutation = useMutation({
        mutationFn: (values: any) => {
            const { code, group_id, owner_type, ...updatePayload } = values;
            return apiService.updateTransaction(token!, initialData.id, {
                ...updatePayload,
                amount: Number(values.amount),
                documents,
            });
        },
        onSuccess: async () => {
            pendingUploads.current.clear();
            message.success('Cập nhật giao dịch thành công');
            await Promise.all([
                queryClient.invalidateQueries({ queryKey: ['transactionDetail'] }),
                queryClient.invalidateQueries({ queryKey: ['personalTransactions'] }),
                queryClient.invalidateQueries({ queryKey: ['userTransactions'] }),
                queryClient.invalidateQueries({ queryKey: ['groupTransactionsList'] }),
                queryClient.invalidateQueries({ queryKey: ['groupTransactions'] }),
                queryClient.invalidateQueries({ queryKey: ['accounts'] }),
                queryClient.invalidateQueries({ queryKey: ['accountsForTxModal'] }),
            ]);
            if (onSuccess) onSuccess();
            onClose();
        },
        onError: (error: any) => {
            cleanupPendingUploads();
            message.error(error.message || 'Có lỗi xảy ra khi cập nhật giao dịch');
        },
    });

    const handleSubmit = () => {
        if (mode === 'edit' && (txDetailData || initialData)?.status === 'completed') {
            message.warning('Giao dịch đã hoàn thành không thể chỉnh sửa');
            return;
        }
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

    const isCompleted = mode !== 'create' && (txDetailData || initialData)?.status === 'completed';
    const isView = mode === 'view' || isCompleted;
    const isLoading = createMutation.isPending || updateMutation.isPending;

    return (
        <Modal
            title={getTitle()}
            open={visible}
            onCancel={async () => { await cleanupPendingUploads(); onClose(); }}
            centered
            width={600}
            styles={{
                body: {
                    maxHeight: 'calc(100dvh - 180px)',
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
                          <Button key="cancel" onClick={async () => { await cleanupPendingUploads(); onClose(); }} disabled={isLoading}>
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
                            disabled={true}
                            className="font-mono uppercase"
                        />
                    </Form.Item>

                    <Form.Item
                        label="Tên giao dịch"
                        name="name"
                        rules={[{ required: true, message: 'Vui lòng nhập tên giao dịch' }]}
                    >
                        <Input />
                    </Form.Item>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-4">
                    <Form.Item
                        label="Loại giao dịch"
                        name="type"
                        rules={[{ required: true, message: 'Vui lòng chọn loại giao dịch' }]}
                    >
                        <Select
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
                            formatter={(value) => `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, '.')}
                            parser={(value) => Number(value?.replace(/\$\s?|(\.*)/g, '')) as any}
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
                        options={[
                            { label: 'Hoàn thành (Completed)', value: 'completed' },
                            { label: 'Chờ xử lý (Pending)', value: 'pending' },
                            { label: 'Đã hủy (Cancelled)', value: 'cancelled' },
                            { label: 'Đã hoàn tác (Reversed)', value: 'reversed' },
                        ]}
                    />
                </Form.Item>

                <Form.Item name="description" label="Mô tả">
                    <Input.TextArea rows={3} />
                </Form.Item>

                <Form.Item label="Ảnh giao dịch">
                    <input
                        ref={receiptInputRef}
                        type="file"
                        accept="image/*"
                        hidden
                        onChange={handleReceiptExtraction}
                    />
                    <Button
                        icon={<UploadOutlined />}
                        loading={isExtractingReceipt}
                        disabled={isView || isLoading}
                        onClick={() => receiptInputRef.current?.click()}
                        className="mb-3"
                    >
                        Tải hóa đơn và tự động điền
                    </Button>
                    <Upload {...uploadProps} disabled={isView || isLoading}>
                        {!isView && <Button icon={<UploadOutlined />}>Chọn ảnh</Button>}
                    </Upload>
                    {documents.length > 0 && (
                        <Space wrap className="mt-3">
                            {documents.map((document) => (
                                <Image key={document.id || document.object_name} width={80} height={80} style={{ objectFit: 'cover' }} src={document.url} alt={document.file_name} />
                            ))}
                        </Space>
                    )}
                </Form.Item>
            </Form>
        </Modal>
    );
}

