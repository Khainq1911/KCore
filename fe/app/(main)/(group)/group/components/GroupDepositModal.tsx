"use client";

import React, { useEffect, useState, useMemo } from 'react';
import { Modal, Form, InputNumber, Input, DatePicker, Select, App, Alert } from 'antd';
import { ArrowDownLeft, Wallet, Building2, Calendar, FileText, CheckCircle2, ShieldAlert } from 'lucide-react';
import dayjs from 'dayjs';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiService } from '@/lib/api';
import { useAuth } from '@/components/provider/AuthProvider';
import { useIsMobile } from '@/hooks/use-mobile';

interface GroupDepositModalProps {
    visible: boolean;
    group: any;
    onClose: () => void;
    onSuccess?: () => void;
}

const QUICK_AMOUNTS = [100000, 200000, 500000, 1000000, 2000000, 5000000];

export default function GroupDepositModal({
    visible,
    group,
    onClose,
    onSuccess,
}: GroupDepositModalProps) {
    const isMobile = useIsMobile();
    const [form] = Form.useForm();
    const { token } = useAuth();
    const { message } = App.useApp();
    const queryClient = useQueryClient();
    const [amountValue, setAmountValue] = useState<number>(500000);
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
                amount: 500000,
                date: dayjs(),
                note: `Nạp quỹ nhóm ${group?.name || ''}`.trim(),
            });
            setAmountValue(500000);
            if (defaultAccId) {
                setSelectedAccountId(defaultAccId);
            }
        }
    }, [visible, accountsList, group, form]);

    const formatCurrency = (val: number) => {
        return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(val || 0);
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
            queryClient.invalidateQueries({ queryKey: ['groupRecentTransactions', group?.id] });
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
            onCancel={onClose}
            width={580}
            centered
            className="stitch-modal rounded-3xl overflow-hidden"
            styles={{
                body: {
                    maxHeight: isMobile ? 'calc(100dvh - 180px)' : '800px',
                    overflowY: 'auto',
                }
            }}
            footer={
                <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100 px-1">
                    <button
                        type="button"
                        onClick={onClose}
                        className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 font-semibold text-sm transition-all focus:outline-none active:scale-95"
                    >
                        Hủy bỏ
                    </button>
                    <button
                        type="button"
                        disabled={depositMutation.isPending || isInsufficientBalance}
                        onClick={handleSubmit}
                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-white font-semibold text-sm shadow-md shadow-primary/25 active:scale-[0.98] transition-all disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2"
                    >
                        <ArrowDownLeft className="w-4 h-4 rotate-45" />
                        <span>{depositMutation.isPending ? 'Đang xử lý...' : 'Xác nhận nạp quỹ'}</span>
                    </button>
                </div>
            }
        >
            {/* Modal Header */}
            <div className="flex items-start justify-between pb-4 mb-4 border-b border-slate-100">
                <div className="flex items-center gap-3.5">
                    <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center flex-shrink-0 shadow-xs border border-emerald-100">
                        <ArrowDownLeft className="w-6 h-6 rotate-45 stroke-current" />
                    </div>
                    <div>
                        <h3 className="text-xl font-bold text-slate-900 leading-tight">Nạp quỹ nhóm</h3>
                        <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                            Tiền nạp sẽ được cộng trực tiếp vào số dư quỹ chung của nhóm
                        </p>
                    </div>
                </div>
            </div>

            <div className="space-y-4 max-h-[70vh] overflow-y-auto px-0.5">
                {/* Current Group Balance Card */}
                <div className="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 border border-slate-200/70">
                    <div className="flex items-center gap-2">
                        <Wallet className="w-4 h-4 text-emerald-600" />
                        <span className="text-xs sm:text-sm font-medium text-slate-600">
                            Số dư quỹ hiện tại:
                        </span>
                    </div>
                    <div className="text-sm font-bold text-slate-900 font-mono">
                        {Number(currentGroupBalance).toLocaleString('vi-VN')}{' '}
                        <span className="text-primary font-semibold">₫</span>
                    </div>
                </div>

                <Form form={form} layout="vertical" className="space-y-3">
                    {/* Amount Field */}
                    <div className="space-y-1.5">
                        <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 font-mono">
                            Số tiền nạp (VNĐ) <span className="text-rose-500">*</span>
                        </label>
                        <div className="relative rounded-2xl shadow-xs">
                            <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                                <span className="text-xl font-bold text-slate-400">₫</span>
                            </div>
                            <InputNumber
                                value={amountValue}
                                min={1000}
                                className="w-full !pl-8 !pr-14 !py-1 text-2xl font-extrabold text-slate-900 bg-white border border-slate-200 !rounded-2xl font-mono focus:border-primary"
                                formatter={(val) => `${val}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                                parser={(val) => val?.replace(/\$\s?|(,*)/g, '') as any}
                                onChange={(val) => {
                                    const num = Number(val) || 0;
                                    setAmountValue(num);
                                    form.setFieldValue('amount', num);
                                }}
                                placeholder="0"
                            />
                            <div className="absolute inset-y-0 right-0 pr-4 flex items-center pointer-events-none">
                                <span className="text-xs font-semibold px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 font-mono">
                                    VND
                                </span>
                            </div>
                        </div>

                        {/* Quick Amount Buttons */}
                        <div className="flex flex-wrap items-center gap-2 pt-1">
                            {QUICK_AMOUNTS.map((amt) => {
                                const isSelected = amountValue === amt;
                                return (
                                    <button
                                        key={amt}
                                        type="button"
                                        onClick={() => {
                                            form.setFieldValue('amount', amt);
                                            setAmountValue(amt);
                                        }}
                                        className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold font-mono transition-all active:scale-95 ${
                                            isSelected
                                                ? 'border border-primary bg-emerald-50 text-primary font-bold shadow-xs'
                                                : 'border border-slate-200 bg-white hover:border-emerald-200 hover:bg-emerald-50/50 hover:text-primary text-slate-600'
                                        }`}
                                    >
                                        +{amt.toLocaleString('vi-VN')}đ
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {/* Source Account Field */}
                    <Form.Item
                        name="account_id"
                        label={
                            <span className="text-xs font-bold uppercase tracking-wider text-slate-600 font-mono flex items-center gap-1.5">
                                <Building2 className="w-3.5 h-3.5 text-slate-500" />
                                Tài khoản trích tiền <span className="text-rose-500">*</span>
                            </span>
                        }
                        rules={[{ required: true, message: 'Vui lòng chọn tài khoản trích tiền' }]}
                        className="!mb-2"
                    >
                        <Select
                            placeholder="Chọn tài khoản nguồn"
                            loading={isAccountsLoading}
                            onChange={(val) => setSelectedAccountId(val)}
                            className="w-full !rounded-xl"
                            size="large"
                            options={accountsList.map((acc: any) => ({
                                value: acc.id,
                                label: (
                                    <div className="flex items-center justify-between w-full py-0.5">
                                        <div className="flex items-center gap-2">
                                            <span className="font-medium text-slate-800">{acc.name}</span>
                                            {acc.account_number && (
                                                <span className="text-xs text-slate-400 font-mono">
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

                    {/* Insufficient balance alert */}
                    {selectedAccount && isInsufficientBalance && (
                        <Alert
                            type="error"
                            showIcon
                            icon={<ShieldAlert className="w-4 h-4 text-rose-500" />}
                            message="Số dư tài khoản trích tiền không đủ"
                            description={`Tài khoản "${selectedAccount.name}" hiện chỉ còn ${formatCurrency(accountBalance)}, không đủ để nạp ${formatCurrency(amountValue)}.`}
                            className="!rounded-xl border-rose-200 bg-rose-50/70"
                        />
                    )}

                    {/* Date Field */}
                    <Form.Item
                        name="date"
                        label={
                            <span className="text-xs font-bold uppercase tracking-wider text-slate-600 font-mono flex items-center gap-1.5">
                                <Calendar className="w-3.5 h-3.5 text-slate-500" />
                                Ngày nạp
                            </span>
                        }
                        rules={[{ required: true, message: 'Vui lòng chọn ngày nạp' }]}
                        className="!mb-2"
                    >
                        <DatePicker
                            className="w-full !rounded-xl"
                            format="DD/MM/YYYY"
                            allowClear={false}
                            size="large"
                        />
                    </Form.Item>

                    {/* Note Field */}
                    <Form.Item
                        name="note"
                        label={
                            <span className="text-xs font-bold uppercase tracking-wider text-slate-600 font-mono flex items-center gap-1.5">
                                <FileText className="w-3.5 h-3.5 text-slate-500" />
                                Ghi chú nạp tiền (tùy chọn)
                            </span>
                        }
                        className="!mb-2"
                    >
                        <Input
                            placeholder="Ví dụ: Đóng quỹ sinh hoạt gia đình..."
                            className="!rounded-xl text-sm"
                            size="large"
                        />
                    </Form.Item>
                </Form>

                {/* Payment Breakdown Card matching Stitch */}
                <div className="p-4 rounded-2xl bg-slate-50/80 border border-slate-200/60 space-y-2">
                    <div className="flex justify-between text-xs text-slate-500">
                        <span>Số tiền nạp</span>
                        <span className="font-semibold text-slate-800 font-mono">
                            {formatCurrency(amountValue || 0)}
                        </span>
                    </div>
                    <div className="flex justify-between text-xs text-slate-500">
                        <span>Phí giao dịch</span>
                        <span className="font-semibold text-primary">Miễn phí</span>
                    </div>
                    {selectedAccount && !isInsufficientBalance && (
                        <div className="flex justify-between text-xs text-slate-500">
                            <span>Số dư còn lại của tài khoản</span>
                            <span className="font-mono font-medium text-slate-700">
                                {formatCurrency(projectedAccountBalance)}
                            </span>
                        </div>
                    )}
                    <div className="border-t border-slate-200/70 pt-2 flex justify-between items-baseline">
                        <div className="flex items-center gap-1.5">
                            <CheckCircle2 className="w-4 h-4 text-primary" />
                            <span className="text-sm font-bold text-slate-900">Tổng thanh toán</span>
                        </div>
                        <div className="text-right">
                            <span className="text-lg font-extrabold text-primary font-mono">
                                {Number(amountValue || 0).toLocaleString('vi-VN')}
                            </span>
                            <span className="text-sm font-bold text-primary ml-1">₫</span>
                        </div>
                    </div>
                </div>
            </div>
        </Modal>
    );
}
