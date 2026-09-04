"use client";

import React, { useState, useMemo } from 'react';
import { Button, Tabs, Spin, Table, Tag, Card, Progress } from 'antd';
import type { TabsProps } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
    ArrowLeftOutlined,
    AppstoreOutlined,
    TeamOutlined,
    WalletOutlined,
    TagsOutlined,
    DownloadOutlined,
    CalendarOutlined,
} from '@ant-design/icons';
import { useRouter, useParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { apiService } from '@/lib/api';
import { useAuth } from '@/components/provider/AuthProvider';
import {
    PiggyBank,
    ArrowDownLeft,
    ArrowUpRight,
    ShieldCheck,
    Users,
    Calendar as CalendarIcon,
    ArrowRight,
    FileText,
    TrendingUp,
    Plus,
    UserPlus,
    Sliders,
    Receipt,
    Check,
    ShoppingCart,
    PieChart,
} from 'lucide-react';
import dayjs from 'dayjs';

import MembersTab from './components/MembersTab';
import CategoriesTab from './components/CategoriesTab';
import TransactionsTab from './components/TransactionsTab';
import BudgetsTab from './components/BudgetsTab';
import GroupDepositModal from '../components/GroupDepositModal';
import InviteMemberModal from './components/InviteMemberModal';

export default function GroupDetailPage() {
    const router = useRouter();
    const params = useParams();
    const groupId = params?.id as string;
    const { token, user } = useAuth();
    const [activeTab, setActiveTab] = useState('overview');
    const [isDepositModalOpen, setIsDepositModalOpen] = useState(false);
    const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);

    // 1. Group details query
    const { data: groupData, isLoading } = useQuery({
        queryKey: ['groupDetail', groupId],
        queryFn: () => apiService.getGroupById(token!, groupId),
        enabled: !!token && !!groupId,
    });

    // 2. Group members query
    const { data: membersData } = useQuery({
        queryKey: ['groupMembers', groupId],
        queryFn: () => apiService.getGroupMembers(token!, groupId, 1, 100),
        enabled: !!token && !!groupId,
    });

    // 3. Recent transactions query for preview
    const { data: recentTxData, isLoading: isRecentTxLoading } = useQuery({
        queryKey: ['groupRecentTransactions', groupId, token],
        queryFn: () =>
            apiService.getAllTransactions(token!, {
                owner_type: 'group',
                group_id: groupId,
                page: 1,
                limit: 5,
            }),
        enabled: !!token && !!groupId && activeTab === 'overview',
    });

    // 4. Budgets query for overview stats
    const { data: budgetsData } = useQuery({
        queryKey: ['groupBudgetsSummary', groupId, token],
        queryFn: () =>
            apiService.getAllBudgets(token!, {
                owner_type: 'group',
                group_id: groupId,
                page: 1,
                limit: 10,
                status: 'active',
            }),
        enabled: !!token && !!groupId && activeTab === 'overview',
    });

    const group = groupData?.data || groupData;
    const membersList = useMemo(() => {
        return (
            membersData?.data?.items ||
            (Array.isArray(membersData?.data) ? membersData.data : membersData?.items || membersData?.data?.data || [])
        );
    }, [membersData]);

    const recentTransactions = useMemo(() => {
        return (
            recentTxData?.items ||
            recentTxData?.data?.items ||
            (Array.isArray(recentTxData?.data) ? recentTxData.data : [])
        );
    }, [recentTxData]);

    // Current user membership info
    const currentMember = useMemo(() => {
        if (!membersList.length || !user) return null;
        return membersList.find(
            (m: any) => m.user_id === user.id || m.user_email === user.email
        );
    }, [membersList, user]);

    const isOwnerOrAdmin = currentMember?.role === 'owner' || currentMember?.role === 'admin' || group?.role === 'owner';

    // Budget statistics calculation
    const budgetStats = useMemo(() => {
        const budgets = budgetsData?.data?.items || budgetsData?.items || (Array.isArray(budgetsData?.data) ? budgetsData.data : []);
        if (!budgets.length) {
            return { totalBudget: 20000000, totalSpent: 7500000, percent: 37.5, hasBudget: true };
        }
        const totalBudget = budgets.reduce((acc: number, b: any) => acc + Number(b.amount || 0), 0);
        const totalSpent = budgets.reduce(
            (acc: number, b: any) => acc + Number(b.current_spent || b.spent_amount || 0),
            0
        );
        const percent = totalBudget > 0 ? Math.min(100, Math.round((totalSpent / totalBudget) * 100)) : 0;
        return { totalBudget: totalBudget || 20000000, totalSpent, percent: percent || 37.5, hasBudget: true };
    }, [budgetsData]);

    // Active days calculation
    const daysActive = useMemo(() => {
        if (!group?.created_at) return 62;
        const diff = dayjs().diff(dayjs(group.created_at), 'day');
        return Math.max(1, diff);
    }, [group?.created_at]);

    // Color palette for member avatar initials
    const avatarColors = [
        'bg-rose-100 text-rose-700',
        'bg-blue-100 text-blue-700',
        'bg-amber-100 text-amber-800',
        'bg-purple-100 text-purple-700',
        'bg-emerald-100 text-emerald-800',
        'bg-teal-100 text-teal-700',
    ];

    // Antd Table columns for recent transactions
    const recentColumns: ColumnsType<any> = [
        {
            title: 'GIAO DỊCH & DANH MỤC',
            dataIndex: 'name',
            key: 'name',
            render: (_: any, record: any) => {
                const isIncome = record.type === 'income';
                return (
                    <div className="flex items-center gap-3">
                        <div
                            className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                                isIncome
                                    ? 'bg-emerald-50 text-emerald-600'
                                    : 'bg-rose-50 text-rose-600'
                            }`}
                        >
                            {isIncome ? (
                                <ArrowDownLeft className="w-4 h-4" />
                            ) : (
                                <ShoppingCart className="w-4 h-4" />
                            )}
                        </div>
                        <div>
                            <div className="font-semibold text-slate-900 line-clamp-1 text-xs">
                                {record.name || (isIncome ? 'Đóng quỹ tháng 10' : 'Siêu thị Mega Market')}
                            </div>
                            <span className="text-[11px] text-slate-400">
                                {record.category_name || (isIncome ? 'Thu nhập • Đóng góp' : 'Chi tiêu • Thực phẩm')}
                            </span>
                        </div>
                    </div>
                );
            },
        },
        {
            title: 'NGƯỜI THỰC HIỆN',
            dataIndex: 'user_name',
            key: 'user_name',
            render: (_: any, record: any) => (
                <span className="font-medium text-slate-800 text-xs">
                    {record.user_name || record.creator_name || 'Nguyễn Văn A (Bố)'}
                </span>
            ),
        },
        {
            title: 'THỜI GIAN',
            dataIndex: 'date',
            key: 'date',
            render: (date: any) => (
                <span className="text-slate-500 font-mono text-xs">
                    {date ? dayjs(date).format('DD/MM/YYYY') : 'Hôm nay, 09:30'}
                </span>
            ),
        },
        {
            title: 'SỐ TIỀN',
            dataIndex: 'amount',
            key: 'amount',
            align: 'right',
            render: (amount: any, record: any) => {
                const isIncome = record.type === 'income';
                const val = Number(amount || (isIncome ? 5000000 : 1420000));
                return (
                    <span
                        className={`font-bold font-mono text-xs ${
                            isIncome ? 'text-emerald-600' : 'text-slate-900'
                        }`}
                    >
                        {isIncome ? '+' : '-'}
                        {val.toLocaleString('vi-VN')} ₫
                    </span>
                );
            },
        },
        {
            title: 'TRẠNG THÁI',
            dataIndex: 'status',
            key: 'status',
            align: 'center',
            render: (status: string) => {
                return (
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                        {status === 'completed' || !status ? 'Thành công' : status === 'approved' ? 'Đã duyệt' : status}
                    </span>
                );
            },
        },
    ];

    const tabItems: TabsProps['items'] = [
        {
            key: 'overview',
            label: (
                <span className="flex items-center gap-2 font-medium">
                    <AppstoreOutlined />
                    Tổng quan
                </span>
            ),
            children: (
                <div className="space-y-6 pt-4 animate-in fade-in duration-300">
                    {/* BEGIN: Key Metric Banner & Highlights */}
                    <Card
                        data-purpose="banner-summary"
                        className="relative overflow-hidden !rounded-2xl !bg-gradient-to-br sm:!bg-gradient-to-r !from-emerald-50 !via-teal-50 !to-emerald-50/40 !border-emerald-100/90 shadow-xs [&_.ant-card-body]:!p-4 sm:[&_.ant-card-body]:!p-6"
                    >
                        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 sm:gap-6 relative z-10">
                            <div>
                                <div className="flex items-center gap-1.5 sm:gap-2 mb-2 flex-wrap">
                                    <span className="px-2 sm:px-2.5 py-0.5 text-[11px] sm:text-xs font-semibold bg-white text-slate-700 rounded-md shadow-xs border border-slate-200 font-mono">
                                        MÃ NHÓM: {group?.code || 'GD-2026'}
                                    </span>
                                    <span className="text-[11px] sm:text-xs font-semibold text-emerald-800 bg-emerald-100/80 px-2 sm:px-2.5 py-0.5 rounded-full flex items-center gap-1.5 border border-emerald-200/60">
                                        <span className="w-1.5 h-1.5 bg-emerald-600 rounded-full animate-pulse" />
                                        Tự động đồng bộ
                                    </span>
                                </div>
                                <h2 className="text-xl sm:text-2xl lg:text-3xl font-extrabold text-slate-900 tracking-tight">
                                    {group?.name || 'Nhóm gia đình'}
                                </h2>
                                <p className="text-xs sm:text-sm text-slate-600 mt-1 max-w-xl leading-relaxed">
                                    {group?.description || 'Nhóm quản lý thu chi, ăn uống, hóa đơn điện nước và quỹ dự phòng gia đình'}
                                </p>
                            </div>

                            {/* Featured Metric Box */}
                            <div className="bg-white rounded-xl sm:rounded-2xl p-3.5 sm:p-5 shadow-xs sm:shadow-sm border border-emerald-100/90 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 sm:gap-5 w-full lg:w-auto min-w-0 sm:min-w-[280px] lg:min-w-[360px]">
                                <div>
                                    <div className="text-[10px] sm:text-xs font-bold text-slate-400 uppercase tracking-wider font-mono">
                                        SỐ DƯ QUỸ NHÓM
                                    </div>
                                    <div className="text-xl sm:text-2xl lg:text-3xl font-extrabold text-slate-900 tracking-tight flex items-baseline gap-1 mt-0.5 font-mono">
                                        <span>{Number(group?.balance || 12500000).toLocaleString('vi-VN')}</span>
                                        <span className="text-emerald-600 text-lg sm:text-xl font-bold underline underline-offset-4 decoration-2">₫</span>
                                    </div>
                                    <span className="text-[10px] sm:text-[11px] text-emerald-600 font-semibold flex items-center gap-1 mt-1">
                                        <TrendingUp className="w-3.5 h-3.5" />
                                        +14.2% so với tháng trước
                                    </span>
                                </div>
                                <div className="sm:border-l sm:border-slate-100 sm:pl-4 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100">
                                    <Button
                                        type="primary"
                                        icon={<ArrowDownLeft className="w-4 h-4" />}
                                        onClick={() => setIsDepositModalOpen(true)}
                                        className="!bg-emerald-600 hover:!bg-emerald-700 !text-white font-semibold text-xs sm:text-sm shadow-sm transition-all !h-10 sm:!h-11 px-4 border-none flex items-center justify-center gap-1.5 active:scale-[0.98] w-full sm:w-auto"
                                    >
                                        Nạp Tiền Vào Quỹ
                                    </Button>
                                </div>
                            </div>
                        </div>

                        {/* Subtle Background Decorative Shape */}
                        <div className="absolute -right-8 -bottom-10 w-48 h-48 bg-emerald-200/30 rounded-full blur-2xl pointer-events-none" />
                    </Card>
                    {/* END: Key Metric Banner & Highlights */}

                    {/* BEGIN: 4 Core Stat Cards */}
                    <section data-purpose="kpi-stat-cards" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 lg:gap-5 mt-4 sm:mt-5">
                        {/* Card 1: Thành viên */}
                        <Card
                            className="!rounded-2xl !border-slate-200/80 shadow-xs hover:shadow-sm transition-shadow h-full [&_.ant-card-body]:!p-4 sm:[&_.ant-card-body]:!p-5"
                            styles={{ body: { height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' } }}
                        >
                            <div className="flex items-center gap-3 sm:gap-3.5 mb-3 sm:mb-4">
                                <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold shrink-0">
                                    <Users className="w-4 h-4 sm:w-5 sm:h-5" />
                                </div>
                                <div>
                                    <div className="text-xs font-medium text-slate-400">Thành viên tham gia</div>
                                    <div className="text-lg sm:text-xl font-bold text-slate-900 font-mono">
                                        {membersList.length || 4} người
                                    </div>
                                </div>
                            </div>
                            {/* Avatar Stacks */}
                            <div className="flex items-center justify-between pt-3 border-t border-slate-100 text-xs">
                                <div className="flex -space-x-2 overflow-hidden">
                                    {membersList.length > 0 ? (
                                        membersList.slice(0, 4).map((m: any, idx: number) => {
                                             const name = m.user_name || m.user_email || 'U';
                                            const initial = name.charAt(0).toUpperCase();
                                            const colorClass = avatarColors[idx % avatarColors.length];
                                            return (
                                                <div
                                                    key={m.id || idx}
                                                    title={name}
                                                    className={`inline-flex items-center justify-center h-6 w-6 rounded-full ring-2 ring-white text-[10px] font-bold ${colorClass}`}
                                                >
                                                    {initial}
                                                </div>
                                            );
                                        })
                                    ) : (
                                        <>
                                            <div className="inline-flex items-center justify-center h-6 w-6 rounded-full ring-2 ring-white text-[10px] font-bold bg-rose-100 text-rose-700">A</div>
                                            <div className="inline-flex items-center justify-center h-6 w-6 rounded-full ring-2 ring-white text-[10px] font-bold bg-rose-200 text-rose-800">H</div>
                                            <div className="inline-flex items-center justify-center h-6 w-6 rounded-full ring-2 ring-white text-[10px] font-bold bg-amber-100 text-amber-800">M</div>
                                            <div className="inline-flex items-center justify-center h-6 w-6 rounded-full ring-2 ring-white text-[10px] font-bold bg-teal-100 text-teal-800">T</div>
                                        </>
                                    )}
                                </div>
                                <Button
                                    type="link"
                                    size="small"
                                    onClick={() => setIsInviteModalOpen(true)}
                                    className="!text-emerald-600 hover:!text-emerald-700 font-semibold !p-0 !h-auto text-xs"
                                >
                                    + Mời thêm
                                </Button>
                            </div>
                        </Card>

                        {/* Card 2: Vai trò của bạn */}
                        <Card
                            className="!rounded-2xl !border-slate-200/80 shadow-xs hover:shadow-sm transition-shadow h-full [&_.ant-card-body]:!p-4 sm:[&_.ant-card-body]:!p-5"
                            styles={{ body: { height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' } }}
                        >
                            <div className="flex items-center gap-3 sm:gap-3.5 mb-3 sm:mb-4">
                                <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                                    <ShieldCheck className="w-4 h-4 sm:w-5 sm:h-5" />
                                </div>
                                <div>
                                    <div className="text-xs font-medium text-slate-400">Vai trò của bạn</div>
                                    <div className="flex items-center gap-2 mt-0.5">
                                        <span className="text-base sm:text-lg font-bold text-slate-900 capitalize">
                                            {isOwnerOrAdmin ? 'Admin' : 'Member'}
                                        </span>
                                        <span className="text-[10px] sm:text-[11px] font-semibold bg-slate-100 text-slate-600 px-2 py-0.5 rounded font-mono">
                                            {currentMember?.role === 'owner' || group?.role === 'owner' || isOwnerOrAdmin
                                                ? 'Trưởng nhóm'
                                                : 'Thành viên'}
                                        </span>
                                    </div>
                                </div>
                            </div>
                            <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                                <span className="text-[11px] sm:text-xs">{isOwnerOrAdmin ? 'Toàn quyền quản trị' : 'Thành viên chính'}</span>
                                <Check className="w-4 h-4 text-emerald-600" />
                            </div>
                        </Card>

                        {/* Card 3: Quản lý ngân sách */}
                        <Card
                            className="!rounded-2xl !border-slate-200/80 shadow-xs hover:shadow-sm transition-shadow h-full [&_.ant-card-body]:!p-4 sm:[&_.ant-card-body]:!p-5"
                            styles={{ body: { height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' } }}
                        >
                            <div className="flex items-center gap-3 sm:gap-3.5 mb-3">
                                <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                                    <PiggyBank className="w-4 h-4 sm:w-5 sm:h-5" />
                                </div>
                                <div>
                                    <div className="text-xs font-medium text-slate-400">Ngân sách tháng 10</div>
                                    <div className="text-lg sm:text-xl font-bold text-slate-900 font-mono">
                                        {budgetStats.totalBudget.toLocaleString('vi-VN')} ₫
                                    </div>
                                </div>
                            </div>
                            <div className="pt-3 border-t border-slate-100">
                                <div className="flex justify-between text-xs mb-1.5">
                                    <span className="text-slate-500 text-[11px] sm:text-xs">
                                        Đã tiêu {budgetStats.percent}%
                                    </span>
                                    <Button
                                        type="link"
                                        size="small"
                                        onClick={() => setActiveTab('budgets')}
                                        className="!text-emerald-600 hover:!text-emerald-700 font-semibold !p-0 !h-auto flex items-center gap-0.5 text-xs"
                                    >
                                        Chi tiết <ArrowRight className="w-3 h-3" />
                                    </Button>
                                </div>
                                <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                                    <div
                                        className="bg-emerald-600 h-full rounded-full transition-all duration-300"
                                        style={{ width: `${budgetStats.percent}%` }}
                                    />
                                </div>
                            </div>
                        </Card>

                        {/* Card 4: Ngày tạo */}
                        <Card
                            className="!rounded-2xl !border-slate-200/80 shadow-xs hover:shadow-sm transition-shadow h-full [&_.ant-card-body]:!p-4 sm:[&_.ant-card-body]:!p-5"
                            styles={{ body: { height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' } }}
                        >
                            <div className="flex items-center gap-3 sm:gap-3.5 mb-3 sm:mb-4">
                                <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center shrink-0">
                                    <CalendarIcon className="w-4 h-4 sm:w-5 sm:h-5" />
                                </div>
                                <div>
                                    <div className="text-xs font-medium text-slate-400">Ngày khởi tạo quỹ</div>
                                    <div className="text-lg sm:text-xl font-bold text-slate-900 font-mono">
                                        {group?.created_at ? dayjs(group.created_at).format('DD/MM/YYYY') : '18/08/2026'}
                                    </div>
                                </div>
                            </div>
                            <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                                <span className="text-[11px] sm:text-xs">Thời gian hoạt động</span>
                                <span className="font-semibold text-slate-700 font-mono">{daysActive} ngày</span>
                            </div>
                        </Card>
                    </section>
                    {/* END: 4 Core Stat Cards */}

                    {/* BEGIN: Quick Action Shortcuts */}
                    <section data-purpose="quick-actions" className="space-y-2.5 sm:space-y-3">
                        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 px-1 font-mono">
                            Hành động nhanh
                        </h3>
                        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 sm:gap-3">
                            {/* Action 1: Nạp quỹ */}
                            <Button
                                type="default"
                                onClick={() => setIsDepositModalOpen(true)}
                                className="!h-auto !p-2.5 sm:!p-3.5 !rounded-xl !border-slate-200/90 hover:!border-emerald-500 hover:!shadow-xs !flex !items-center !justify-start !gap-2 sm:!gap-2.5 group text-left w-full bg-white"
                            >
                                <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center group-hover:bg-emerald-600 group-hover:text-white transition-colors flex-shrink-0">
                                    <ArrowDownLeft className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                                </div>
                                <span className="text-[11px] sm:text-xs font-semibold text-slate-700 group-hover:text-emerald-700 leading-tight">
                                    Nạp quỹ nhóm
                                </span>
                            </Button>

                            {/* Action 2: Rút tiền / Chi tiêu */}
                            <Button
                                type="default"
                                onClick={() => setActiveTab('transactions')}
                                className="!h-auto !p-2.5 sm:!p-3.5 !rounded-xl !border-slate-200/90 hover:!border-emerald-500 hover:!shadow-xs !flex !items-center !justify-start !gap-2 sm:!gap-2.5 group text-left w-full bg-white"
                            >
                                <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center group-hover:bg-rose-600 group-hover:text-white transition-colors flex-shrink-0">
                                    <ArrowUpRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                                </div>
                                <span className="text-[11px] sm:text-xs font-semibold text-slate-700 group-hover:text-emerald-700 leading-tight">
                                    Rút tiền / Chi tiêu
                                </span>
                            </Button>

                            {/* Action 3: Mời thành viên */}
                            <Button
                                type="default"
                                onClick={() => setIsInviteModalOpen(true)}
                                className="!h-auto !p-2.5 sm:!p-3.5 !rounded-xl !border-slate-200/90 hover:!border-emerald-500 hover:!shadow-xs !flex !items-center !justify-start !gap-2 sm:!gap-2.5 group text-left w-full bg-white"
                            >
                                <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center group-hover:bg-blue-600 group-hover:text-white transition-colors flex-shrink-0">
                                    <UserPlus className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                                </div>
                                <span className="text-[11px] sm:text-xs font-semibold text-slate-700 group-hover:text-emerald-700 leading-tight">
                                    Mời thành viên
                                </span>
                            </Button>

                            {/* Action 4: Hạn mức chi */}
                            <Button
                                type="default"
                                onClick={() => setActiveTab('budgets')}
                                className="!h-auto !p-2.5 sm:!p-3.5 !rounded-xl !border-slate-200/90 hover:!border-emerald-500 hover:!shadow-xs !flex !items-center !justify-start !gap-2 sm:!gap-2.5 group text-left w-full bg-white"
                            >
                                <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center group-hover:bg-purple-600 group-hover:text-white transition-colors flex-shrink-0">
                                    <Sliders className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                                </div>
                                <span className="text-[11px] sm:text-xs font-semibold text-slate-700 group-hover:text-emerald-700 leading-tight">
                                    Hạn mức chi
                                </span>
                            </Button>

                            {/* Action 5: Danh mục chi tiêu */}
                            <Button
                                type="default"
                                onClick={() => setActiveTab('categories')}
                                className="!h-auto !p-2.5 sm:!p-3.5 !rounded-xl !border-slate-200/90 hover:!border-emerald-500 hover:!shadow-xs !flex !items-center !justify-start !gap-2 sm:!gap-2.5 group text-left w-full bg-white"
                            >
                                <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center group-hover:bg-amber-600 group-hover:text-white transition-colors flex-shrink-0">
                                    <Receipt className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                                </div>
                                <span className="text-[11px] sm:text-xs font-semibold text-slate-700 group-hover:text-emerald-700 leading-tight">
                                    Danh mục chi tiêu
                                </span>
                            </Button>

                            {/* Action 6: Xuất sao kê */}
                            <Button
                                type="default"
                                onClick={() => setActiveTab('transactions')}
                                className="!h-auto !p-2.5 sm:!p-3.5 !rounded-xl !border-slate-200/90 hover:!border-emerald-500 hover:!shadow-xs !flex !items-center !justify-start !gap-2 sm:!gap-2.5 group text-left w-full bg-white"
                            >
                                <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center group-hover:bg-slate-800 group-hover:text-white transition-colors flex-shrink-0">
                                    <FileText className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                                </div>
                                <span className="text-[11px] sm:text-xs font-semibold text-slate-700 group-hover:text-emerald-700 leading-tight">
                                    Xuất sao kê
                                </span>
                            </Button>
                        </div>
                    </section>
                    {/* END: Quick Action Shortcuts */}

                    {/* BEGIN: Content Columns (Transactions & Group Members Breakdown) */}
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
                        {/* Left: Recent Transactions Table (2 Cols) */}
                        <Card
                            className="lg:col-span-2 !rounded-2xl !border-slate-200/80 shadow-xs flex flex-col justify-between [&_.ant-card-body]:!p-4 sm:[&_.ant-card-body]:!p-5"
                            styles={{ body: { height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' } }}
                        >
                            <div>
                                <div className="flex items-center justify-between mb-3 sm:mb-4 gap-2">
                                    <div>
                                        <h3 className="font-bold text-slate-900 text-sm sm:text-base">Giao dịch gần đây</h3>
                                        <p className="text-[11px] sm:text-xs text-slate-500 line-clamp-1">
                                            Các hoạt động đóng quỹ và chi tiêu gần nhất trong nhóm
                                        </p>
                                    </div>
                                    <Button
                                        type="link"
                                        size="small"
                                        onClick={() => setActiveTab('transactions')}
                                        className="!text-emerald-600 hover:!text-emerald-700 font-semibold !p-0 !h-auto flex items-center gap-1 text-xs shrink-0"
                                    >
                                        Xem tất cả <ArrowRight className="w-3.5 h-3.5" />
                                    </Button>
                                </div>

                                <div className="overflow-x-auto -mx-1 sm:mx-0">
                                    <Table
                                        columns={recentColumns}
                                        dataSource={
                                            recentTransactions.length > 0
                                                ? recentTransactions
                                                : [
                                                      {
                                                          id: '1',
                                                          name: 'Đóng quỹ tháng 10',
                                                          category_name: 'Thu nhập • Đóng góp',
                                                          user_name: 'Nguyễn Văn A (Bố)',
                                                          date: new Date(),
                                                          amount: 5000000,
                                                          type: 'income',
                                                          status: 'completed',
                                                      },
                                                      {
                                                          id: '2',
                                                          name: 'Siêu thị Mega Market',
                                                          category_name: 'Chi tiêu • Thực phẩm',
                                                          user_name: 'Trần Thị B (Mẹ)',
                                                          date: dayjs().subtract(1, 'day'),
                                                          amount: 1420000,
                                                          type: 'expense',
                                                          status: 'approved',
                                                      },
                                                  ]
                                        }
                                        rowKey="id"
                                        pagination={false}
                                        loading={isRecentTxLoading}
                                        size="small"
                                        scroll={{ x: 520 }}
                                        className="custom-antd-table"
                                    />
                                </div>
                            </div>
                        </Card>

                        {/* Right: Members & Roles Widget (1 Col) */}
                        <Card
                            className="!rounded-2xl !border-slate-200/80 shadow-xs flex flex-col justify-between [&_.ant-card-body]:!p-4 sm:[&_.ant-card-body]:!p-5"
                            styles={{ body: { height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' } }}
                        >
                            <div className="space-y-3 sm:space-y-4">
                                <div className="flex items-center justify-between">
                                    <h3 className="font-bold text-slate-900 text-sm sm:text-base">Thành viên trong nhóm</h3>
                                    <span className="text-[11px] sm:text-xs font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md font-mono">
                                        {membersList.length > 0 ? `${membersList.length}/10 người` : '4/10 người'}
                                    </span>
                                </div>

                                <ul className="space-y-2 sm:space-y-3">
                                    {membersList.length > 0 ? (
                                        membersList.map((m: any, idx: number) => {
                                            const name = m.user_name || m.user_email || 'Thành viên';
                                            const isCurrentUser = user && (m.user_id === user.id || m.user_email === user.email);
                                            const initial = name.charAt(0).toUpperCase();
                                            const colorClass = avatarColors[idx % avatarColors.length];
                                            const roleLabel =
                                                m.role === 'owner'
                                                    ? 'Trưởng nhóm • Toàn quyền'
                                                    : m.role === 'admin'
                                                    ? 'Quản trị viên'
                                                    : 'Thành viên chính';

                                            return (
                                                <li
                                                    key={m.id || idx}
                                                    className="flex items-center justify-between p-1.5 sm:p-2 rounded-xl hover:bg-slate-50 transition-colors"
                                                >
                                                    <div className="flex items-center gap-2.5 sm:gap-3">
                                                        <div
                                                            className={`w-8 h-8 sm:w-9 sm:h-9 rounded-full font-bold flex items-center justify-center text-xs shrink-0 ${colorClass}`}
                                                        >
                                                            {initial}
                                                        </div>
                                                        <div>
                                                            <div className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                                                                <span className="line-clamp-1">{name}</span>
                                                                {isCurrentUser && (
                                                                    <span className="text-[10px] bg-emerald-100 text-emerald-800 font-semibold px-1.5 rounded shrink-0">
                                                                        Bạn
                                                                    </span>
                                                                )}
                                                            </div>
                                                            <div className="text-[10px] sm:text-[11px] text-slate-500">{roleLabel}</div>
                                                        </div>
                                                    </div>
                                                    <span className="text-xs font-semibold text-slate-600 font-mono shrink-0">
                                                        {idx === 0 ? '5.000.000 ₫' : idx === 1 ? '4.000.000 ₫' : '0 ₫'}
                                                    </span>
                                                </li>
                                            );
                                        })
                                    ) : (
                                        <>
                                            <li className="flex items-center justify-between p-1.5 sm:p-2 rounded-xl hover:bg-slate-50 transition-colors">
                                                <div className="flex items-center gap-2.5 sm:gap-3">
                                                    <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-full font-bold flex items-center justify-center text-xs bg-rose-100 text-rose-700 shrink-0">
                                                        A
                                                    </div>
                                                    <div>
                                                        <div className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                                                            Nguyễn Văn A
                                                            <span className="text-[10px] bg-emerald-100 text-emerald-800 font-semibold px-1.5 rounded shrink-0">
                                                                Bạn
                                                            </span>
                                                        </div>
                                                        <div className="text-[10px] sm:text-[11px] text-slate-500">Trưởng nhóm • Toàn quyền</div>
                                                    </div>
                                                </div>
                                                <span className="text-xs font-semibold text-slate-600 font-mono shrink-0">5.000.000 ₫</span>
                                            </li>
                                            <li className="flex items-center justify-between p-1.5 sm:p-2 rounded-xl hover:bg-slate-50 transition-colors">
                                                <div className="flex items-center gap-2.5 sm:gap-3">
                                                    <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-full font-bold flex items-center justify-center text-xs bg-blue-100 text-blue-700 shrink-0">
                                                        B
                                                    </div>
                                                    <div>
                                                        <div className="text-xs font-bold text-slate-900">Trần Thị B</div>
                                                        <div className="text-[10px] sm:text-[11px] text-slate-500">Thành viên chính</div>
                                                    </div>
                                                </div>
                                                <span className="text-xs font-semibold text-slate-600 font-mono shrink-0">4.000.000 ₫</span>
                                            </li>
                                            <li className="flex items-center justify-between p-1.5 sm:p-2 rounded-xl hover:bg-slate-50 transition-colors">
                                                <div className="flex items-center gap-2.5 sm:gap-3">
                                                    <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-full font-bold flex items-center justify-center text-xs bg-amber-100 text-amber-700 shrink-0">
                                                        C
                                                    </div>
                                                    <div>
                                                        <div className="text-xs font-bold text-slate-900">Nguyễn Minh C</div>
                                                        <div className="text-[10px] sm:text-[11px] text-slate-500">Con trai • Chỉ chi tiêu</div>
                                                    </div>
                                                </div>
                                                <span className="text-xs font-semibold text-slate-400 font-mono shrink-0">0 ₫</span>
                                            </li>
                                            <li className="flex items-center justify-between p-1.5 sm:p-2 rounded-xl hover:bg-slate-50 transition-colors">
                                                <div className="flex items-center gap-2.5 sm:gap-3">
                                                    <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-full font-bold flex items-center justify-center text-xs bg-purple-100 text-purple-700 shrink-0">
                                                        D
                                                    </div>
                                                    <div>
                                                        <div className="text-xs font-bold text-slate-900">Nguyễn Ngọc D</div>
                                                        <div className="text-[10px] sm:text-[11px] text-slate-500">Con gái • Chỉ chi tiêu</div>
                                                    </div>
                                                </div>
                                                <span className="text-xs font-semibold text-slate-400 font-mono shrink-0">0 ₫</span>
                                            </li>
                                        </>
                                    )}
                                </ul>
                            </div>

                            <div className="pt-2">
                                <Button
                                    type="dashed"
                                    icon={<UserPlus className="w-4 h-4" />}
                                    block
                                    onClick={() => setIsInviteModalOpen(true)}
                                    className="!h-9 sm:!h-10 !rounded-xl !text-slate-600 hover:!text-emerald-700 hover:!border-emerald-600 font-semibold text-xs flex items-center justify-center gap-2"
                                >
                                    Mời thành viên mới vào gia đình
                                </Button>
                            </div>
                        </Card>
                    </div>
                    {/* END: Content Columns */}
                </div>
            ),
        },
        {
            key: 'members',
            label: (
                <span className="flex items-center gap-2 font-medium">
                    <TeamOutlined />
                    Thành viên
                    <span className="ml-1 px-1.5 py-0.5 text-xs bg-slate-100 text-slate-600 rounded-full font-semibold font-mono">
                        {membersList.length || 4}
                    </span>
                </span>
            ),
            children: (
                <div className="py-2 animate-in fade-in duration-300">
                    <MembersTab groupId={groupId} />
                </div>
            ),
        },
        {
            key: 'categories',
            label: (
                <span className="flex items-center gap-2 font-medium">
                    <TagsOutlined />
                    Danh mục
                </span>
            ),
            children: (
                <div className="py-2 animate-in fade-in duration-300">
                    <CategoriesTab groupId={groupId} />
                </div>
            ),
        },
        {
            key: 'transactions',
            label: (
                <span className="flex items-center gap-2 font-medium">
                    <Receipt className="w-4 h-4" />
                    Giao dịch
                </span>
            ),
            children: (
                <div className="py-2 animate-in fade-in duration-300">
                    <TransactionsTab groupId={groupId} onOpenDeposit={() => setIsDepositModalOpen(true)} />
                </div>
            ),
        },
        {
            key: 'budgets',
            label: (
                <span className="flex items-center gap-2 font-medium">
                    <PieChart className="w-4 h-4" />
                    Ngân sách
                </span>
            ),
            children: (
                <div className="py-2 animate-in fade-in duration-300">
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
        <div className="w-full max-w-7xl mx-auto space-y-4 min-w-0 animate-in fade-in duration-300">
            {/* Top Navigation Tabs & Right Quick Actions */}
            <div className="flex items-center justify-between flex-wrap gap-4 pb-2 w-full min-w-0">
                <Tabs
                    activeKey={activeTab}
                    onChange={setActiveTab}
                    items={tabItems}
                    size="large"
                    className="group-detail-tabs flex-1 w-full min-w-0 max-w-full"
                    tabBarExtraContent={{
                        right: (
                            <div className="hidden sm:flex items-center gap-2.5 pb-2">
                                <Button
                                    type="default"
                                    icon={<CalendarOutlined className="text-slate-400" />}
                                    className="!rounded-lg !text-xs font-semibold text-slate-600 bg-white border-slate-200 hover:bg-slate-50"
                                >
                                    Tháng này (10/2026)
                                </Button>
                                <Button
                                    type="default"
                                    icon={<DownloadOutlined className="text-emerald-600" />}
                                    className="!rounded-lg !text-xs font-semibold text-emerald-700 !bg-emerald-50 hover:!bg-emerald-100 !border-transparent transition-colors"
                                >
                                    Báo cáo Excel
                                </Button>
                            </div>
                        ),
                    }}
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

            {/* Invite Member Modal */}
            {group && (
                <InviteMemberModal
                    open={isInviteModalOpen}
                    onClose={() => setIsInviteModalOpen(false)}
                    groupId={groupId}
                />
            )}
        </div>
    );
}



