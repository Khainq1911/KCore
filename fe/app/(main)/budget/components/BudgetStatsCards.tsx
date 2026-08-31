"use client";

import React from 'react';
import { Card } from 'antd';
import { PiggyBank, Bell, CheckCircle2, Layers } from 'lucide-react';

interface BudgetStatsCardsProps {
    items: any[];
    total: number;
    isLoading?: boolean;
}

export default function BudgetStatsCards({ items = [], total = 0, isLoading = false }: BudgetStatsCardsProps) {
    const activeBudgets = items.filter((b) => b.status === 'active');
    const totalAmountLimit = activeBudgets.reduce((sum, b) => sum + (Number(b.amount_limit) || 0), 0);
    const alertCount = activeBudgets.filter((b) => b.alert_enabled).length;
    const categorySpecificCount = activeBudgets.filter((b) => b.scope_type === 'categories').length;
    const allScopeCount = activeBudgets.filter((b) => b.scope_type === 'all').length;

    const formatCurrency = (val: number) => {
        return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(val);
    };

    const stats = [
        {
            label: 'Tổng hạn mức đang áp dụng',
            value: formatCurrency(totalAmountLimit),
            subtext: `${activeBudgets.length} ngân sách đang kích hoạt`,
            icon: PiggyBank,
            color: 'bg-primary-container',
            textColor: 'text-on-primary-container',
            isMono: true,
        },
        {
            label: 'Ngân sách hoạt động',
            value: `${activeBudgets.length} / ${total || items.length}`,
            subtext: `${items.length - activeBudgets.length} ngân sách tạm khóa`,
            icon: CheckCircle2,
            color: 'bg-surface-container',
            textColor: 'text-primary',
            isMono: true,
        },
        {
            label: 'Cảnh báo hạn mức',
            value: `${alertCount} ngân sách`,
            subtext: 'Bật thông báo khi chạm ngưỡng',
            icon: Bell,
            color: 'bg-surface-container',
            textColor: 'text-amber-600',
            isMono: false,
        },
        {
            label: 'Phạm vi ngân sách',
            value: `${allScopeCount} toàn bộ · ${categorySpecificCount} danh mục`,
            subtext: 'Phân bổ theo phạm vi chi tiêu',
            icon: Layers,
            color: 'bg-surface-container',
            textColor: 'text-blue-600',
            isMono: false,
        },
    ];

    return (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 w-full">
            {stats.map((stat, idx) => {
                const Icon = stat.icon;
                return (
                    <Card
                        key={idx}
                        loading={isLoading}
                        className="border-border shadow-sm hover:shadow-md transition-all duration-200 hover:-translate-y-0.5 rounded-2xl bg-card"
                        styles={{ body: { padding: '20px' } }}
                    >
                        <div className="flex items-center justify-between mb-3">
                            <span className="text-xs text-muted-foreground font-medium uppercase tracking-wide">
                                {stat.label}
                            </span>
                            <span className={`p-2 rounded-xl ${stat.color}`}>
                                <Icon className={`w-4 h-4 ${stat.textColor}`} />
                            </span>
                        </div>
                        <div
                            className={`text-2xl font-bold text-foreground tracking-tight ${
                                stat.isMono ? 'font-mono' : ''
                            }`}
                        >
                            {stat.value}
                        </div>
                        <div className="text-xs text-muted-foreground mt-1">{stat.subtext}</div>
                    </Card>
                );
            })}
        </div>
    );
}
