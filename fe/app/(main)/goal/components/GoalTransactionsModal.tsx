"use client";

import React, { useState } from 'react';
import { Modal, Table, Tag, Button, Progress, Empty, Tooltip, Space } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { PlusOutlined, MinusOutlined } from '@ant-design/icons';
import {
    History,
    ArrowDownLeft,
    ArrowUpRight,
    Coins,
    Calendar,
    RefreshCw,
} from 'lucide-react';
import dayjs from 'dayjs';
import { useQuery } from '@tanstack/react-query';
import { apiService } from '@/lib/api';
import { useAuth } from '@/components/provider/AuthProvider';
import { useIsMobile } from '@/hooks/use-mobile';

interface GoalTransactionsModalProps {
    visible: boolean;
    goal: any;
    onClose: () => void;
    onOpenDeposit: (goal: any) => void;
    onOpenWithdraw: (goal: any) => void;
}

export default function GoalTransactionsModal({
    visible,
    goal,
    onClose,
    onOpenDeposit,
    onOpenWithdraw,
}: GoalTransactionsModalProps) {
    const isMobile = useIsMobile();
    const { token } = useAuth();
    const [page, setPage] = useState(1);
    const [limit, setLimit] = useState(10);

    const { data, isLoading, refetch, isFetching } = useQuery({
        queryKey: ['goalTransactions', goal?.id, page, limit, token],
        queryFn: () =>
            apiService.getGoalTransactions(token!, goal?.id, {
                page,
                limit,
            }),
        enabled: !!token && !!goal?.id && visible,
    });

    const formatCurrency = (val: number) => {
        return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(val);
    };

    const currentAmount = Number(goal?.current_amount) || 0;
    const targetAmount = Number(goal?.target_amount) || 0;
    const progressPercent = targetAmount > 0 ? Math.min(100, Math.round((currentAmount / targetAmount) * 100)) : 0;

    const columns: ColumnsType<any> = [
        {
            title: 'NGÀY GIAO DỊCH',
            dataIndex: 'transaction_date',
            key: 'transaction_date',
            width: 140,
            render: (text) => (
                <span className="font-mono text-xs text-foreground font-medium flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-muted-foreground" />
                    {text ? dayjs(text).format('DD/MM/YYYY') : '-'}
                </span>
            ),
        },
        {
            title: 'LOẠI GIAO DỊCH',
            dataIndex: 'type',
            key: 'type',
            width: 140,
            render: (type) => {
                const isDeposit = type === 'deposit';
                return (
                    <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                            isDeposit
                                ? 'bg-primary-container/30 text-on-primary-container border border-primary-container/40'
                                : 'bg-amber-100 text-amber-800 border border-amber-200'
                        }`}
                    >
                        {isDeposit ? <ArrowDownLeft className="w-3.5 h-3.5" /> : <ArrowUpRight className="w-3.5 h-3.5" />}
                        {isDeposit ? 'Nạp tiền' : 'Rút tiền'}
                    </span>
                );
            },
        },
        {
            title: 'SỐ TIỀN',
            dataIndex: 'amount',
            key: 'amount',
            width: 160,
            align: 'right',
            render: (amount, record) => {
                const isDeposit = record.type === 'deposit';
                return (
                    <span
                        className={`font-mono font-bold text-sm ${
                            isDeposit ? 'text-primary' : 'text-amber-600'
                        }`}
                    >
                        {isDeposit ? '+' : '-'}
                        {formatCurrency(amount)}
                    </span>
                );
            },
        },
        {
            title: 'SỐ DƯ SAU GD',
            dataIndex: 'balance_after',
            key: 'balance_after',
            width: 160,
            align: 'right',
            render: (val) => (
                <span className="font-mono text-foreground font-semibold text-xs">
                    {formatCurrency(val)}
                </span>
            ),
        },
        {
            title: 'GHI CHÚ / NGUỒN TIỀN',
            dataIndex: 'note',
            key: 'note',
            render: (text) => (
                <span className="text-xs text-muted-foreground italic">
                    {text || 'Không có ghi chú'}
                </span>
            ),
        },
    ];

    const transactions = data?.items || [];
    const total = data?.total || 0;

    return (
        <Modal
            open={visible}
            title={
                <div className="flex items-center justify-between pr-8">
                    <div className="flex items-center gap-2 text-foreground font-semibold text-lg">
                        <span className="p-2 rounded-xl bg-surface-container text-primary flex items-center justify-center">
                            <History className="w-5 h-5" />
                        </span>
                        <div>
                            <div className="flex items-center gap-2">
                                <span>Lịch Sử Giao Dịch Mục Tiêu</span>
                                <span className="text-xs font-mono px-2 py-0.5 rounded bg-surface-container-high text-muted-foreground">
                                    {goal?.code}
                                </span>
                            </div>
                            <div className="text-xs text-muted-foreground font-normal mt-0.5">
                                {goal?.name}
                            </div>
                        </div>
                    </div>
                    <Button
                        size="small"
                        icon={<RefreshCw className={`w-3.5 h-3.5 ${isFetching ? 'animate-spin' : ''}`} />}
                        onClick={() => refetch()}
                        className="text-xs"
                    >
                        Làm mới
                    </Button>
                </div>
            }
            onCancel={onClose}
            width={840}
            styles={{
                body: {
                    maxHeight: isMobile ? 'calc(100dvh - 180px)' : '800px',
                    overflowY: 'auto',
                }
            }}
            footer={
                <div className="flex items-center justify-between pt-2 border-t border-border">
                    <div className="flex items-center gap-2">
                        <Button
                            type="primary"
                            icon={<PlusOutlined />}
                            onClick={() => {
                                onClose();
                                onOpenDeposit(goal);
                            }}
                            className="!bg-primary-container !text-on-primary-container hover:!opacity-90 font-medium rounded-lg border-none"
                        >
                            Nạp tiền
                        </Button>
                        <Button
                            icon={<MinusOutlined />}
                            disabled={currentAmount <= 0}
                            onClick={() => {
                                onClose();
                                onOpenWithdraw(goal);
                            }}
                            className="rounded-lg"
                        >
                            Rút tiền
                        </Button>
                    </div>
                    <Button onClick={onClose} className="rounded-lg">
                        Đóng
                    </Button>
                </div>
            }
        >
            {/* Goal Overview Banner */}
            <div className="my-3 p-4 bg-surface-container-low rounded-2xl border border-outline-variant/30 flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="flex items-center gap-3 w-full sm:w-auto">
                    <div className="w-12 h-12 rounded-2xl bg-card border border-border shadow-sm flex items-center justify-center text-2xl flex-shrink-0">
                        {goal?.icon || '🎯'}
                    </div>
                    <div>
                        <div className="font-semibold text-foreground text-sm">{goal?.name}</div>
                        <div className="text-xs text-muted-foreground">
                            Thời hạn: {dayjs(goal?.start_date).format('DD/MM/YYYY')} - {dayjs(goal?.end_date).format('DD/MM/YYYY')}
                        </div>
                    </div>
                </div>

                <div className="flex items-center gap-6 w-full sm:w-auto justify-between sm:justify-end">
                    <div>
                        <div className="text-xs text-muted-foreground">Đã tích lũy</div>
                        <div className="font-mono font-bold text-foreground text-base text-primary">
                            {formatCurrency(currentAmount)}
                        </div>
                    </div>
                    <div>
                        <div className="text-xs text-muted-foreground">Mục tiêu</div>
                        <div className="font-mono font-bold text-foreground text-base">
                            {formatCurrency(targetAmount)}
                        </div>
                    </div>
                    <div className="w-20">
                        <div className="text-xs text-muted-foreground text-right">{progressPercent}%</div>
                        <Progress
                            percent={progressPercent}
                            strokeColor="#8BC34A"
                            trailColor="#E2E8F8"
                            size="small"
                            showInfo={false}
                        />
                    </div>
                </div>
            </div>

            {/* Transactions Table */}
            <Table
                columns={columns}
                dataSource={transactions}
                rowKey="id"
                loading={isLoading}
                pagination={{
                    current: page,
                    pageSize: limit,
                    total: total,
                    showSizeChanger: true,
                    pageSizeOptions: ['5', '10', '20'],
                    onChange: (p, l) => {
                        setPage(p);
                        setLimit(l);
                    },
                    showTotal: (tot) => `Tổng cộng ${tot} giao dịch`,
                }}
                locale={{
                    emptyText: (
                        <div className="py-8 text-center text-muted-foreground">
                            <Coins className="w-10 h-10 mx-auto mb-2 opacity-40 text-primary" />
                            <p className="text-sm font-medium">Chưa có giao dịch tích lũy nào cho mục tiêu này</p>
                            <p className="text-xs">Bấm &quot;Nạp tiền&quot; bên dưới để bắt đầu hành trình tiết kiệm!</p>
                        </div>
                    ),
                }}
                className="rounded-xl overflow-hidden border border-border mt-3"
                size="small"
            />
        </Modal>
    );
}
