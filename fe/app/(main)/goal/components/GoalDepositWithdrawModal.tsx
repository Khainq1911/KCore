"use client";

import React, { useEffect, useState, useMemo } from 'react';
import { Modal, Form, InputNumber, Input, DatePicker, Button, Progress, App, Select, Alert } from 'antd';
import { ArrowDownLeft, ArrowUpRight, Wallet, Building2, Calendar, FileText } from 'lucide-react';
import dayjs from 'dayjs';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiService } from '@/lib/api';
import { useAuth } from '@/components/provider/AuthProvider';
import { useIsMobile } from '@/hooks/use-mobile';

interface GoalDepositWithdrawModalProps {
    visible: boolean;
    type: 'deposit' | 'withdraw';
    goal: any;
    onClose: () => void;
}

const QUICK_AMOUNTS = [100000, 200000, 500000, 1000000, 2000000, 5000000];

export default function GoalDepositWithdrawModal({
    visible,
    type,
    goal,
    onClose,
}: GoalDepositWithdrawModalProps) {
    const isMobile = useIsMobile();
    const [form] = Form.useForm();
    const { token } = useAuth();
    const { message } = App.useApp();
    const queryClient = useQueryClient();
    const [amountValue, setAmountValue] = useState<number>(0);
    const [selectedAccountId, setSelectedAccountId] = useState<string>('');

    const isDeposit = type === 'deposit';

    // Fetch user's active accounts to select source/destination account
    const { data: accountsData, isLoading: isAccountsLoading } = useQuery({
        queryKey: ['myAccountsForGoal'],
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
                amount: 500000,
                date: dayjs(),
                note: isDeposit ? `Tích lũy mục tiêu: ${goal?.name || ''}`.trim() : `Rút tiền từ mục tiêu: ${goal?.name || ''}`.trim(),
            });
            setAmountValue(500000);
            if (defaultAccId) {
                setSelectedAccountId(defaultAccId);
            }
        }
    }, [visible, isDeposit, accountsList, goal, form]);

    const formatCurrency = (val: number) => {
        return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(val);
    };

    const currentAmount = Number(goal?.current_amount) || 0;
    const targetAmount = Number(goal?.target_amount) || 0;

    // Projected new goal balance
    const projectedBalance = isDeposit
        ? currentAmount + (amountValue || 0)
        : Math.max(0, currentAmount - (amountValue || 0));

    const currentPercent = targetAmount > 0 ? Math.min(100, Math.round((currentAmount / targetAmount) * 100)) : 0;
    const projectedPercent = targetAmount > 0 ? Math.min(100, Math.round((projectedBalance / targetAmount) * 100)) : 0;

    const accountBalance = selectedAccount ? Number(selectedAccount.current_balance) || 0 : 0;
    const isInsufficientBalance = isDeposit && selectedAccount ? accountBalance < (amountValue || 0) : false;

    const mutation = useMutation({
        mutationFn: async (values: any) => {
            const payload = {
                account_id: values.account_id,
                amount: values.amount,
                note: values.note || '',
                date: values.date ? values.date.format('YYYY-MM-DD') : dayjs().format('YYYY-MM-DD'),
            };

            if (isDeposit) {
                return apiService.depositGoal(token!, goal.id, payload);
            } else {
                return apiService.withdrawGoal(token!, goal.id, payload);
            }
        },
        onSuccess: () => {
            message.success(isDeposit ? 'Nạp tiền vào mục tiêu thành công! 🎉' : 'Rút tiền từ mục tiêu thành công!');
            queryClient.invalidateQueries({ queryKey: ['goals'] });
            queryClient.invalidateQueries({ queryKey: ['goalTransactions', goal?.id] });
            queryClient.invalidateQueries({ queryKey: ['accounts'] });
            queryClient.invalidateQueries({ queryKey: ['myAccountsForGoal'] });
            queryClient.invalidateQueries({ queryKey: ['personalTransactions'] });
            queryClient.invalidateQueries({ queryKey: ['userTransactions'] });
            onClose();
        },
        onError: (err: any) => {
            message.error(err?.message || 'Có lỗi xảy ra, vui lòng thử lại');
        },
    });

    const handleSubmit = async () => {
        try {
            const values = await form.validateFields();
            if (!isDeposit && values.amount > currentAmount) {
                message.error('Số tiền rút không được lớn hơn số dư hiện tại của mục tiêu!');
                return;
            }
            if (isDeposit && selectedAccount && values.amount > accountBalance) {
                message.error('Số dư tài khoản trích tiền không đủ để nạp!');
                return;
            }
            mutation.mutate(values);
        } catch {
            // Validation failed
        }
    };

    return (
        <Modal
            open={visible}
            title={
                <div className="flex items-center gap-2 text-foreground font-semibold text-lg pb-1">
                    <span
                        className={`p-2 rounded-xl flex items-center justify-center ${
                            isDeposit ? 'bg-primary-container text-on-primary-container' : 'bg-amber-100 text-amber-800'
                        }`}
                    >
                        {isDeposit ? <ArrowDownLeft className="w-5 h-5" /> : <ArrowUpRight className="w-5 h-5" />}
                    </span>
                    <span>
                        {isDeposit ? 'Nạp Tiền / Tích Lũy Vào Mục Tiêu' : 'Rút Tiền Khỏi Mục Tiêu'}
                    </span>
                </div>
            }
            onCancel={onClose}
            width={540}
            styles={{
                body: {
                    maxHeight: isMobile ? 'calc(100dvh - 180px)' : '800px',
                    overflowY: 'auto',
                }
            }}
            footer={
                <div className="flex justify-end gap-2 pt-2 border-t border-border">
                    <Button onClick={onClose} className="rounded-lg">
                        Hủy
                    </Button>
                    <Button
                        type="primary"
                        loading={mutation.isPending}
                        disabled={isDeposit && isInsufficientBalance}
                        onClick={handleSubmit}
                        className={`font-medium rounded-lg border-none active:scale-[.98] ${
                            isDeposit
                                ? '!bg-primary-container !text-on-primary-container hover:!opacity-90'
                                : '!bg-amber-600 !text-white hover:!bg-amber-700'
                        }`}
                    >
                        {isDeposit ? 'Xác nhận nạp tiền' : 'Xác nhận rút tiền'}
                    </Button>
                </div>
            }
        >
            {/* Goal Current Status Card */}
            <div className="my-3 p-4 bg-surface-container-low rounded-xl border border-outline-variant/30">
                <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                        <span className="text-xl">{goal?.icon || '🎯'}</span>
                        <div>
                            <div className="font-semibold text-foreground text-sm">{goal?.name}</div>
                            <div className="text-xs text-muted-foreground font-mono">{goal?.code}</div>
                        </div>
                    </div>
                    <div className="text-right">
                        <div className="text-xs text-muted-foreground">Hiện tại</div>
                        <div className="font-mono font-bold text-foreground text-base">{formatCurrency(currentAmount)}</div>
                    </div>
                </div>

                <div className="space-y-1">
                    <div className="flex justify-between text-xs text-muted-foreground font-mono">
                        <span>Tiến độ: {currentPercent}%</span>
                        <span>Mục tiêu: {formatCurrency(targetAmount)}</span>
                    </div>
                    <Progress
                        percent={projectedPercent}
                        strokeColor={isDeposit ? '#8BC34A' : '#FF9800'}
                        trailColor="#E2E8F8"
                        showInfo={false}
                        className="!m-0"
                    />
                    <div className="flex justify-between text-[11px] text-muted-foreground pt-1">
                        <span>Sau giao dịch:</span>
                        <span className="font-mono font-semibold text-primary">
                            {formatCurrency(projectedBalance)} ({projectedPercent}%)
                        </span>
                    </div>
                </div>
            </div>

            <Form form={form} layout="vertical" className="pt-2">
                {/* Account Selection */}
                <Form.Item
                    name="account_id"
                    label={
                        <span className="text-xs font-mono font-medium text-muted-foreground uppercase tracking-wide flex items-center gap-1">
                            <Wallet className="w-3.5 h-3.5" />
                            {isDeposit ? 'Tài Khoản Trích Tiền' : 'Tài Khoản Nhận Tiền (Tùy chọn)'}
                        </span>
                    }
                    rules={
                        isDeposit
                            ? [{ required: true, message: 'Vui lòng chọn tài khoản trích tiền' }]
                            : []
                    }
                >
                    <Select
                        placeholder={isDeposit ? 'Chọn tài khoản nguồn' : 'Chọn tài khoản nhận tiền về (tùy chọn)'}
                        allowClear={!isDeposit}
                        loading={isAccountsLoading}
                        onChange={(val) => setSelectedAccountId(val)}
                        className="w-full"
                        options={accountsList.map((acc: any) => ({
                            value: acc.id,
                            label: (
                                <div className="flex items-center justify-between w-full py-0.5">
                                    <div className="flex items-center gap-2">
                                        <Building2 className="w-3.5 h-3.5 text-muted-foreground" />
                                        <span className="font-medium">{acc.account_name || acc.name}</span>
                                        {(acc.account_number_mask || acc.account_number) && (
                                            <span className="text-xs text-muted-foreground font-mono">
                                                ({acc.account_number_mask || acc.account_number})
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

                {/* Account Balance Alert if insufficient for deposit */}
                {isDeposit && selectedAccount && isInsufficientBalance && (
                    <Alert
                        type="error"
                        showIcon
                        message="Số dư tài khoản không đủ"
                        description={`Tài khoản "${selectedAccount.account_name || selectedAccount.name}" hiện chỉ có ${formatCurrency(accountBalance)}, không đủ để nạp ${formatCurrency(amountValue)}.`}
                        className="mb-4 rounded"
                    />
                )}

                <Form.Item
                    name="amount"
                    label={<span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Số Tiền {isDeposit ? 'Nạp' : 'Rút'} (VND)</span>}
                    rules={[
                        { required: true, message: 'Vui lòng nhập số tiền' },
                        {
                            validator: (_, val) => {
                                if (!val || val <= 0) {
                                    return Promise.reject(new Error('Số tiền phải lớn hơn 0'));
                                }
                                if (!isDeposit && val > currentAmount) {
                                    return Promise.reject(new Error(`Số dư không đủ. Tối đa rút: ${formatCurrency(currentAmount)}`));
                                }
                                return Promise.resolve();
                            },
                        },
                    ]}
                >
                    <InputNumber<number>
                        min={1000}
                        step={50000}
                        formatter={(value) => `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                        parser={(value) => (value ? Number(value.replace(/\$\s?|(,*)/g, '')) : 0)}
                        onChange={(val) => setAmountValue(Number(val) || 0)}
                        placeholder="500,000"
                        className="w-full font-mono text-lg font-bold rounded-lg py-1.5"
                    />
                </Form.Item>

                {/* Quick Amount Pills */}
                <div className="flex flex-wrap gap-1.5 mb-4">
                    {QUICK_AMOUNTS.map((amt) => (
                        <button
                            key={amt}
                            type="button"
                            onClick={() => {
                                form.setFieldValue('amount', amt);
                                setAmountValue(amt);
                            }}
                            className="px-2.5 py-1 text-xs font-mono font-medium rounded-lg bg-card border border-border hover:border-primary hover:text-primary transition-colors cursor-pointer"
                        >
                            +{new Intl.NumberFormat('vi-VN', { notation: 'compact' }).format(amt)}
                        </button>
                    ))}
                    {!isDeposit && currentAmount > 0 && (
                        <button
                            type="button"
                            onClick={() => {
                                form.setFieldValue('amount', currentAmount);
                                setAmountValue(currentAmount);
                            }}
                            className="px-2.5 py-1 text-xs font-medium rounded-lg bg-amber-50 text-amber-700 border border-amber-200 hover:bg-amber-100 transition-colors cursor-pointer"
                        >
                            Rút toàn bộ
                        </button>
                    )}
                </div>

                <Form.Item
                    name="date"
                    label={<span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Ngày Thực Hiện</span>}
                    rules={[{ required: true, message: 'Vui lòng chọn ngày' }]}
                >
                    <DatePicker className="w-full rounded-lg py-2" format="YYYY-MM-DD" />
                </Form.Item>

                <Form.Item
                    name="note"
                    label={<span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Ghi Chú / Nguồn Tiền</span>}
                >
                    <Input placeholder="Ví dụ: Trích lương tháng này, thưởng dự án..." className="rounded-lg py-2" />
                </Form.Item>
            </Form>
        </Modal>
    );
}
