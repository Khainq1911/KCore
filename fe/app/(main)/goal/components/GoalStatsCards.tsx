"use client";

import React from 'react';
import { Card } from 'antd';
import { Target, TrendingUp, CheckCircle2, Clock, Coins } from 'lucide-react';

interface GoalStatsCardsProps {
    items: any[];
    total: number;
    isLoading?: boolean;
}

export default function GoalStatsCards({ items = [], total = 0, isLoading = false }: GoalStatsCardsProps) {
    const activeGoals = items.filter((g) => g.status === 'active');
    const completedGoals = items.filter((g) => g.status === 'completed' || (g.current_amount >= g.target_amount && g.target_amount > 0));
    
    const totalTarget = items.reduce((sum, g) => sum + (Number(g.target_amount) || 0), 0);
    const totalAccumulated = items.reduce((sum, g) => sum + (Number(g.current_amount) || 0), 0);
    const overallProgress = totalTarget > 0 ? Math.min(100, Math.round((totalAccumulated / totalTarget) * 100)) : 0;

    const formatCurrency = (val: number) => {
        return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(val);
    };

    const stats = [
        {
            label: 'Tổng tiền đã tích lũy',
            value: formatCurrency(totalAccumulated),
            subtext: `Tiến độ chung: ${overallProgress}%`,
            icon: Coins,
            color: 'bg-primary-container',
            textColor: 'text-on-primary-container',
            isMono: true,
        },
        {
            label: 'Tổng mục tiêu đặt ra',
            value: formatCurrency(totalTarget),
            subtext: `${items.length} mục tiêu được tạo`,
            icon: Target,
            color: 'bg-surface-container',
            textColor: 'text-primary',
            isMono: true,
        },
        {
            label: 'Mục tiêu đang thực hiện',
            value: `${activeGoals.length} / ${total || items.length}`,
            subtext: `${completedGoals.length} mục tiêu đã hoàn thành`,
            icon: Clock,
            color: 'bg-surface-container',
            textColor: 'text-amber-600',
            isMono: true,
        },
        {
            label: 'Tỷ lệ hoàn thành',
            value: `${overallProgress}%`,
            subtext: `${completedGoals.length} mục tiêu đạt 100%`,
            icon: TrendingUp,
            color: 'bg-surface-container',
            textColor: 'text-emerald-600',
            isMono: true,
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
