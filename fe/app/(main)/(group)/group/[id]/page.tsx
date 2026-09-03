"use client";

import React, { useState } from 'react';
import { Button, Tabs, Spin, Tag } from 'antd';
import type { TabsProps } from 'antd';
import {
    ArrowLeftOutlined,
    AppstoreOutlined,
    TeamOutlined,
    WalletOutlined,
    TagsOutlined,
} from '@ant-design/icons';
import { useRouter, useParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { apiService } from '@/lib/api';
import { useAuth } from '@/components/provider/AuthProvider';
import { PiggyBank, ArrowDownLeft, ShieldCheck, Users, Clock } from 'lucide-react';
import dayjs from 'dayjs';

import MembersTab from './components/MembersTab';
import CategoriesTab from './components/CategoriesTab';
import TransactionsTab from './components/TransactionsTab';
import BudgetsTab from './components/BudgetsTab';
import GroupDepositModal from '../components/GroupDepositModal';

export default function GroupDetailPage() {
    const router = useRouter();
    const params = useParams();
    const groupId = params?.id as string;
    const { token } = useAuth();
    const [activeTab, setActiveTab] = useState('overview');
    const [isDepositModalOpen, setIsDepositModalOpen] = useState(false);

    const { data: groupData, isLoading } = useQuery({
        queryKey: ['groupDetail', groupId],
        queryFn: () => apiService.getGroupById(token!, groupId),
        enabled: !!token && !!groupId,
    });

    const group = groupData?.data || groupData;

    const formatCurrency = (val: number) => {
        return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(val || 0);
    };

    const tabItems: TabsProps['items'] = [
        {
            key: 'overview',
            label: (
                <span className="flex items-center gap-2">
                    <AppstoreOutlined />
                    Tổng quan
                </span>
            ),
            children: (
                <div className="py-2 space-y-6 animate-in fade-in duration-300">
                    {/* Hero Group Fund Card */}
                    <div className="p-6 rounded-2xl bg-gradient-to-br from-surface-container-low to-surface-container border border-outline-variant/40 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 shadow-sm">
                        <div className="space-y-2">
                            <div className="flex items-center gap-2">
                                <span className="font-mono text-xs px-2.5 py-0.5 rounded-full bg-surface-container-lowest text-muted-foreground border border-outline-variant/40">
                                    {group?.code || 'GROUP'}
                                </span>
                                <Tag color={group?.status === 'active' ? 'success' : 'default'} className="rounded-full">
                                    {group?.status === 'active' ? 'Đang hoạt động' : 'Tạm dừng'}
                                </Tag>
                            </div>
                            <h3 className="text-2xl font-bold text-foreground">{group?.name}</h3>
                            {group?.description && (
                                <p className="text-sm text-muted-foreground max-w-xl">{group.description}</p>
                            )}
                        </div>

                        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 w-full md:w-auto bg-surface-container-lowest p-4 rounded-xl border border-outline-variant/30">
                            <div>
                                <div className="text-xs text-muted-foreground font-medium uppercase tracking-wide">
                                    Số Dư Quỹ Nhóm
                                </div>
                                <div className="text-2xl font-mono font-bold text-primary mt-0.5">
                                    {formatCurrency(Number(group?.balance) || 0)}
                                </div>
                            </div>
                            <Button
                                type="primary"
                                icon={<ArrowDownLeft className="w-4 h-4" />}
                                onClick={() => setIsDepositModalOpen(true)}
                                className="!bg-primary-container !text-on-primary-container font-semibold rounded-lg border-none hover:!opacity-90 active:scale-[.98] h-10 px-4"
                            >
                                Nạp Tiền Vào Quỹ
                            </Button>
                        </div>
                    </div>

                    {/* Quick Stats Grid */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
                        <div className="p-4 rounded-xl bg-card border border-border flex items-center gap-3">
                            <div className="p-3 rounded-lg bg-surface-container text-primary">
                                <Users className="w-5 h-5" />
                            </div>
                            <div>
                                <div className="text-xs text-muted-foreground">Thành viên</div>
                                <div className="text-lg font-bold text-foreground">{group?.total_members || 1} người</div>
                            </div>
                        </div>

                        <div className="p-4 rounded-xl bg-card border border-border flex items-center gap-3">
                            <div className="p-3 rounded-lg bg-surface-container text-primary">
                                <ShieldCheck className="w-5 h-5" />
                            </div>
                            <div>
                                <div className="text-xs text-muted-foreground">Vai trò của bạn</div>
                                <div className="text-lg font-bold text-foreground capitalize">{group?.role || 'Member'}</div>
                            </div>
                        </div>

                        <div className="p-4 rounded-xl bg-card border border-border flex items-center gap-3">
                            <div className="p-3 rounded-lg bg-surface-container text-primary">
                                <PiggyBank className="w-5 h-5" />
                            </div>
                            <div>
                                <div className="text-xs text-muted-foreground">Quản lý ngân sách</div>
                                <Button
                                    type="link"
                                    className="p-0 text-sm font-semibold text-primary h-auto"
                                    onClick={() => setActiveTab('budgets')}
                                >
                                    Xem chi tiết →
                                </Button>
                            </div>
                        </div>

                        <div className="p-4 rounded-xl bg-card border border-border flex items-center gap-3">
                            <div className="p-3 rounded-lg bg-surface-container text-primary">
                                <Clock className="w-5 h-5" />
                            </div>
                            <div>
                                <div className="text-xs text-muted-foreground">Ngày tạo</div>
                                <div className="text-sm font-medium text-foreground">
                                    {group?.created_at ? dayjs(group.created_at).format('DD/MM/YYYY') : '—'}
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Quick Shortcuts */}
                    <div className="p-5 rounded-xl bg-card border border-border space-y-3">
                        <h4 className="font-semibold text-foreground text-sm uppercase tracking-wide">
                            Hành động nhanh
                        </h4>
                        <div className="flex flex-wrap gap-2.5">
                            <Button
                                icon={<ArrowDownLeft className="w-4 h-4" />}
                                onClick={() => setIsDepositModalOpen(true)}
                                className="!bg-primary-container !text-on-primary-container font-medium rounded active:scale-[.98] border-none"
                            >
                                Nạp quỹ nhóm
                            </Button>
                            <Button
                                icon={<WalletOutlined />}
                                onClick={() => setActiveTab('transactions')}
                                className="rounded"
                            >
                                Quản lý giao dịch
                            </Button>
                            <Button
                                icon={<TeamOutlined />}
                                onClick={() => setActiveTab('members')}
                                className="rounded"
                            >
                                Mời thành viên
                            </Button>
                            <Button
                                icon={<TagsOutlined />}
                                onClick={() => setActiveTab('categories')}
                                className="rounded"
                            >
                                Danh mục chi tiêu
                            </Button>
                        </div>
                    </div>
                </div>
            ),
        },
        {
            key: 'members',
            label: (
                <span className="flex items-center gap-2">
                    <TeamOutlined />
                    Thành viên
                </span>
            ),
            children: (
                <div className="py-4 animate-in fade-in duration-300">
                    <MembersTab groupId={groupId} />
                </div>
            ),
        },
        {
            key: 'categories',
            label: (
                <span className="flex items-center gap-2">
                    <TagsOutlined />
                    Danh mục
                </span>
            ),
            children: (
                <div className="py-4 animate-in fade-in duration-300">
                    <CategoriesTab groupId={groupId} />
                </div>
            ),
        },
        {
            key: 'transactions',
            label: (
                <span className="flex items-center gap-2">
                    <WalletOutlined />
                    Giao dịch
                </span>
            ),
            children: (
                <div className="py-4 animate-in fade-in duration-300">
                    <TransactionsTab groupId={groupId} onOpenDeposit={() => setIsDepositModalOpen(true)} />
                </div>
            ),
        },
        {
            key: 'budgets',
            label: (
                <span className="flex items-center gap-2">
                    <PiggyBank className="w-4 h-4" />
                    Ngân sách
                </span>
            ),
            children: (
                <div className="py-4 animate-in fade-in duration-300">
                    <BudgetsTab groupId={groupId} />
                </div>
            ),
        },
    ];

    if (isLoading) {
        return (
            <div className="flex items-center justify-center min-h-[400px]">
                <Spin size="large" />
            </div>
        );
    }

    return (
        <div className="flex flex-col gap-6 w-full animate-in fade-in zoom-in-95 duration-300">
            {/* Header */}
            <div className="bg-card p-4 rounded-xl shadow-sm border border-border flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                    <Button
                        icon={<ArrowLeftOutlined />}
                        onClick={() => router.back()}
                        type="text"
                        className="hover:!bg-surface-container"
                    />
                    <div>
                        <div className="flex items-center gap-2">
                            <h2 className="font-semibold text-foreground text-xl leading-tight">
                                {group?.name || 'Chi tiết nhóm'}
                            </h2>
                            {group?.code && (
                                <span className="text-xs font-mono px-2 py-0.5 rounded bg-surface-container text-muted-foreground border border-outline-variant/30">
                                    {group.code}
                                </span>
                            )}
                        </div>
                        <div className="text-xs text-muted-foreground">
                            Quản lý tài chính, ngân sách và thành viên nhóm
                        </div>
                    </div>
                </div>

                <div className="flex items-center gap-3">
                    <div className="text-right hidden sm:block">
                        <div className="text-[11px] text-muted-foreground font-medium uppercase tracking-wider">
                            Quỹ nhóm
                        </div>
                        <div className="text-base font-mono font-bold text-primary">
                            {formatCurrency(Number(group?.balance) || 0)}
                        </div>
                    </div>
                    <Button
                        type="primary"
                        icon={<ArrowDownLeft className="w-4 h-4" />}
                        onClick={() => setIsDepositModalOpen(true)}
                        className="!bg-primary-container !text-on-primary-container font-semibold rounded border-none hover:!opacity-90 active:scale-[.98]"
                    >
                        Nạp quỹ nhóm
                    </Button>
                </div>
            </div>

            {/* Main Tabs Card */}
            <div className="bg-card px-6 py-4 rounded-xl shadow-sm border border-border min-h-[60vh]">
                <Tabs
                    activeKey={activeTab}
                    onChange={setActiveTab}
                    items={tabItems}
                    size="large"
                    className="group-detail-tabs"
                />
            </div>

            {/* Group Deposit Modal */}
            {group && (
                <GroupDepositModal
                    visible={isDepositModalOpen}
                    group={group}
                    onClose={() => setIsDepositModalOpen(false)}
                />
            )}
        </div>
    );
}
