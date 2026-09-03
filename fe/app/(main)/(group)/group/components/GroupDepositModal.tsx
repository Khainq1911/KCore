"use client";

import React, { useEffect, useState, useMemo } from 'react';
import { Modal, Form, InputNumber, Input, DatePicker, Button, Select, App, Space, Alert } from 'antd';
import { ArrowDownLeft, Wallet, Building2, Calendar, FileText, CheckCircle2 } from 'lucide-react';
import dayjs from 'dayjs';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiService } from '@/lib/api';
import { useAuth } from '@/components/provider/AuthProvider';

interface GroupDepositModalProps {
    visible: boolean;
    group: any;
    onClose: () => void;
    onSuccess?: () => void;
}

const QUICK_AMOUNTS = [50000, 100000, 200000, 500000, 1000000, 2000000, 5000000];

export default function GroupDepositModal({
    visible,
    group,
    onClose,
    onSuccess,
}: GroupDepositModalProps) {
    const [form] = Form.useForm();
    const { token } = useAuth();
    const { message } = App.useApp();
    const queryClient = useQueryClient();
    const [amountValue, setAmountValue] = useState<number>(100000);
    const [selectedAccountId, setSelectedAccountId] = useState<string>('');

    // Fetch user's active accounts to select source account
    const { data: accountsData, isLoading: isAccountsLoading } = useQuery({
        queryKey: ['myAccountsForDeposit'],
        queryFn: () => apiService.getAllAccounts(token!, { limit: 100, is_active: true }),
        enabled: !!token && visible,
    });

    const accountsList = useMemo(() => {
        return (
            accountsData?.items ||
            accountsData?.data?.items ||
            (Array.isArray(accountsData?.data) ? accountsData.data : (Array.isArray(accountsData) ? accountsData : []))
        );
    }, [accountsData]);

    const selectedAccount = useMemo(() => {
        return accountsList.find((acc: any) => acc.id === selectedAccountId);
    }, [accountsList, selectedAccountId]);

    useEffect(() => {
        if (visible) {
            form.resetFields();
            const defaultAccId = accountsList.length > 0 ? accountsList[0].id : undefined;
            form.setFieldsValue({
                account_id: defaultAccId,
                amount: 100000,
                date: dayjs(),
                note: `Nạp quỹ nhóm ${group?.name || ''}`.trim(),
            });
            setAmountValue(100000);
            if (defaultAccId) {
                setSelectedAccountId(defaultAccId);
            }
        }
    }, [visible, accountsList, group, form]);

    const formatCurrency = (val: number) => {
        return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(val);
    };

    const currentGroupBalance = Number(group?.balance) || 0;
    const projectedGroupBalance = currentGroupBalance + (amountValue || 0);

    const accountBalance = selectedAccount ? Number(selectedAccount.current_balance) || 0 : 0;
    const projectedAccountBalance = accountBalance - (amountValue || 0);
    const isInsufficientBalance = selectedAccount ? accountBalance < (amountValue || 0) : false;

    const depositMutation = useMutation({
        mutationFn: async (values: any) => {
            const payload = {
                account_id: values.account_id,
                amount: Number(values.amount),
                note: values.note || '',
                date: values.date ? values.date.format('YYYY-MM-DD') : dayjs().format('YYYY-MM-DD'),
            };
            return apiService.depositGroup(token!, group.id, payload);
        },
        onSuccess: () => {
            message.success('Nạp tiền vào quỹ nhóm thành công! 🎉');
            queryClient.invalidateQueries({ queryKey: ['groupDetail', group?.id] });
            queryClient.invalidateQueries({ queryKey: ['group', group?.id] });
            queryClient.invalidateQueries({ queryKey: ['allGroups'] });
            queryClient.invalidateQueries({ queryKey: ['groupTransactions', group?.id] });
            queryClient.invalidateQueries({ queryKey: ['personalTransactions'] });
            queryClient.invalidateQueries({ queryKey: ['userTransactions'] });
            queryClient.invalidateQueries({ queryKey: ['accounts'] });
            queryClient.invalidateQueries({ queryKey: ['myAccountsForDeposit'] });
            onClose();
            if (onSuccess) onSuccess();
        },
        onError: (err: any) => {
            message.error(err?.message || 'Có lỗi xảy ra khi nạp quỹ nhóm');
        },
    });

    const handleSubmit = async () => {
        try {
            const values = await form.validateFields();
            if (selectedAccount && values.amount > accountBalance) {
                message.error('Số dư tài khoản trích tiền không đủ để nạp!');
                return;
            }
            depositMutation.mutate(values);
        } catch {
            // Validation failed
        }
    };

    return (
        <Modal
            open={visible}
            title={
                <div className="flex items-center gap-2.5 text-foreground font-semibold text-lg pb-1">
                    <span className="p-2 rounded-xl flex items-center justify-center bg-primary-container text-on-primary-container">
                        <ArrowDownLeft className="w-5 h-5" />
                    </span>
                    <span>Nạp Tiền Vào Quỹ Nhóm</span>
                </div>
            }
            onCancel={onClose}
            width={540}
            footer={
                <div className="flex justify-end gap-2 pt-2 border-t border-border">
                    <Button onClick={onClose} className="rounded">
                        Hủy
                    </Button>
                    <Button
                        type="primary"
                        loading={depositMutation.isPending}
                        disabled={isInsufficientBalance}
                        onClick={handleSubmit}
                        className="font-medium rounded border-none active:scale-[.98] !bg-primary-container !text-on-primary-container hover:!opacity-90"
                    >
                        Xác nhận nạp tiền
                    </Button>
                </div>
            }
        >
            {/* Group Status Card */}
            <div className="my-3 p-4 bg-surface-container-low rounded-xl border border-outline-variant/30">
                <div className="flex items-center justify-between">
                    <div>
                        <div className="font-semibold text-foreground text-sm flex items-center gap-1.5">
                            <span className="font-mono text-xs px-2 py-0.5 rounded-full bg-surface-container text-muted-foreground border border-outline-variant/40">
                                {group?.code}
                            </span>
                            <span>{group?.name}</span>
                        </div>
                        <div className="text-xs text-muted-foreground mt-1">
                            Số dư quỹ hiện tại
                        </div>
                    </div>
                    <div className="text-right">
                        <div className="font-mono font-bold text-foreground text-base">
                            {formatCurrency(currentGroupBalance)}
                        </div>
                        <div className="text-xs text-primary font-mono font-medium">
                            +{formatCurrency(amountValue || 0)} → {formatCurrency(projectedGroupBalance)}
                        </div>
                    </div>
                </div>
            </div>

            <Form form={form} layout="vertical" className="pt-2">
                {/* Source Account Field */}
                <Form.Item
                    name="account_id"
                    label={
                        <span className="text-xs font-mono font-medium text-muted-foreground uppercase tracking-wide flex items-center gap-1">
                            <Wallet className="w-3.5 h-3.5" />
                            Tài Khoản Trích Tiền
                        </span>
                    }
                    rules={[{ required: true, message: 'Vui lòng chọn tài khoản trích tiền' }]}
                >
                    <Select
                        placeholder="Chọn tài khoản nguồn"
                        loading={isAccountsLoading}
                        onChange={(val) => setSelectedAccountId(val)}
                        className="w-full"
                        options={accountsList.map((acc: any) => ({
                            value: acc.id,
                            label: (
                                <div className="flex items-center justify-between w-full py-0.5">
                                    <div className="flex items-center gap-2">
                                        <Building2 className="w-3.5 h-3.5 text-muted-foreground" />
                                        <span className="font-medium">{acc.name}</span>
                                        {acc.account_number && (
                                            <span className="text-xs text-muted-foreground font-mono">
                                                ({acc.account_number})
                                            </span>
                                        )}
                                    </div>
                                    <span className="font-mono text-xs font-semibold text-primary">
                                        {formatCurrency(Number(acc.current_balance) || 0)}
                                    </span>
                                </div>
                            ),
                        }))}
                    />
                </Form.Item>

                {/* Account Balance Alert if insufficient */}
                {selectedAccount && isInsufficientBalance && (
                    <Alert
                        type="error"
                        showIcon
                        message="Số dư tài khoản không đủ"
                        description={`Tài khoản "${selectedAccount.name}" hiện chỉ có ${formatCurrency(accountBalance)}, không đủ để nạp ${formatCurrency(amountValue)}.`}
                        className="mb-4 rounded"
                    />
                )}

                {/* Amount Field */}
                <Form.Item
                    name="amount"
                    label={
                        <span className="text-xs font-mono font-medium text-muted-foreground uppercase tracking-wide">
                            Số Tiền Nạp (VND)
                        </span>
                    }
                    rules={[
                        { required: true, message: 'Vui lòng nhập số tiền' },
                        {
                            type: 'number',
                            min: 1000,
                            message: 'Số tiền nạp tối thiểu là 1.000 ₫',
                        },
                    ]}
                >
                    <InputNumber
                        className="w-full font-mono font-bold text-base !rounded"
                        formatter={(val) => `${val}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                        parser={(val) => val?.replace(/\$\s?|(,*)/g, '') as any}
                        onChange={(val) => setAmountValue(Number(val) || 0)}
                        placeholder="Nhập số tiền nạp..."
                        addonAfter="₫"
                    />
                </Form.Item>

                {/* Quick Amount Selection */}
                <div className="mb-4">
                    <div className="text-[11px] text-muted-foreground font-medium mb-1.5 uppercase tracking-wide">
                        Gợi ý mức nạp nhanh
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                        {QUICK_AMOUNTS.map((amt) => (
                            <button
                                key={amt}
                                type="button"
                                onClick={() => {
                                    form.setFieldValue('amount', amt);
                                    setAmountValue(amt);
                                }}
                                className={`text-xs px-2.5 py-1 rounded border font-mono transition-all duration-150 active:scale-95 ${
                                    amountValue === amt
                                        ? 'bg-primary-container text-on-primary-container border-primary-container font-semibold'
                                        : 'bg-surface-container-lowest text-foreground border-outline-variant/60 hover:border-primary-container/80'
                                }`}
                            >
                                {amt >= 1000000 ? `${amt / 1000000}Tr` : `${amt / 1000}K`}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Transaction Date */}
                <Form.Item
                    name="date"
                    label={
                        <span className="text-xs font-mono font-medium text-muted-foreground uppercase tracking-wide flex items-center gap-1">
                            <Calendar className="w-3.5 h-3.5" />
                            Ngày Nạp
                        </span>
                    }
                    rules={[{ required: true, message: 'Vui lòng chọn ngày nạp' }]}
                >
                    <DatePicker className="w-full !rounded" format="DD/MM/YYYY" allowClear={false} />
                </Form.Item>

                {/* Note Field */}
                <Form.Item
                    name="note"
                    label={
                        <span className="text-xs font-mono font-medium text-muted-foreground uppercase tracking-wide flex items-center gap-1">
                            <FileText className="w-3.5 h-3.5" />
                            Ghi Chú / Nội Dung Nạp
                        </span>
                    }
                >
                    <Input.TextArea
                        rows={2}
                        placeholder="Ví dụ: Đóng quỹ sinh hoạt nhóm tháng 9"
                        maxLength={200}
                        showCount
                        className="!rounded"
                    />
                </Form.Item>
            </Form>

            {/* Projection Summary Card */}
            {selectedAccount && !isInsufficientBalance && (
                <div className="p-3 bg-surface-container rounded-lg border border-outline-variant/40 text-xs space-y-1.5">
                    <div className="font-semibold text-foreground flex items-center gap-1.5 text-xs">
                        <CheckCircle2 className="w-3.5 h-3.5 text-primary" />
                        <span>Tóm tắt sau giao dịch</span>
                    </div>
                    <div className="flex justify-between text-muted-foreground">
                        <span>Số dư còn lại của &ldquo;{selectedAccount.name}&rdquo;:</span>
                        <span className="font-mono font-medium text-foreground">
                            {formatCurrency(projectedAccountBalance)}
                        </span>
                    </div>
                    <div className="flex justify-between text-muted-foreground">
                        <span>Số dư mới của Quỹ nhóm:</span>
                        <span className="font-mono font-semibold text-primary">
                            {formatCurrency(projectedGroupBalance)}
                        </span>
                    </div>
                </div>
            )}
        </Modal>
    );
}
