"use client";

import React, { useState, useEffect, useMemo } from 'react';
import {
    SearchOutlined,
    PlusOutlined,
    UndoOutlined,
    MoreOutlined,
    EditOutlined,
    EyeOutlined,
    DeleteOutlined,
    HistoryOutlined,
    AppstoreOutlined,
    BarsOutlined,
} from '@ant-design/icons';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
    Button,
    Input,
    Table,
    Dropdown,
    Modal,
    Select,
    Tag,
    Tooltip,
    App,
    Progress,
    Segmented,
    Card,
    Empty,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import type { MenuProps } from 'antd';
import dayjs from 'dayjs';
import {
    Target,
    ArrowDownLeft,
    ArrowUpRight,
    History,
    Calendar,
    Coins,
    TrendingUp,
    CheckCircle2,
    Clock,
    AlertCircle,
} from 'lucide-react';

import { apiService } from '@/lib/api';
import { useAuth } from '@/components/provider/AuthProvider';
import SearchFilterCard from '@/components/common/SearchFilterCard';
import GoalStatsCards from './components/GoalStatsCards';
import GoalModal from './components/GoalModal';
import GoalDepositWithdrawModal from './components/GoalDepositWithdrawModal';
import GoalTransactionsModal from './components/GoalTransactionsModal';

export default function GoalPage() {
    const { token } = useAuth();
    const { message } = App.useApp();
    const queryClient = useQueryClient();

    // Filter states
    const [search, setSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState<string>('');
    const [ownerTypeFilter, setOwnerTypeFilter] = useState<string>('user');

    // Debounced search states
    const [debouncedSearch, setDebouncedSearch] = useState('');
    const [debouncedStatus, setDebouncedStatus] = useState('');

    // View mode: 'grid' (cards) or 'table'
    const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');

    // Pagination states
    const [page, setPage] = useState(1);
    const [limit, setLimit] = useState(12);

    // Goal Modal states
    const [isGoalModalVisible, setIsGoalModalVisible] = useState(false);
    const [goalModalMode, setGoalModalMode] = useState<'create' | 'edit' | 'view'>('create');
    const [selectedGoal, setSelectedGoal] = useState<any>(null);

    // Deposit / Withdraw Modal states
    const [isFundModalVisible, setIsFundModalVisible] = useState(false);
    const [fundType, setFundType] = useState<'deposit' | 'withdraw'>('deposit');
    const [selectedGoalForFund, setSelectedGoalForFund] = useState<any>(null);

    // Transactions History Modal states
    const [isTransactionsModalVisible, setIsTransactionsModalVisible] = useState(false);
    const [selectedGoalForTransactions, setSelectedGoalForTransactions] = useState<any>(null);

    // Debounce search
    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearch(search);
            setDebouncedStatus(statusFilter);
            setPage(1);
        }, 400);
        return () => clearTimeout(timer);
    }, [search, statusFilter]);

    // Query goals
    const { data: goalData, isLoading, isFetching } = useQuery({
        queryKey: [
            'goals',
            page,
            limit,
            debouncedSearch,
            debouncedStatus,
            ownerTypeFilter,
            token,
        ],
        queryFn: () =>
            apiService.getAllGoals(token!, {
                owner_type: ownerTypeFilter || undefined,
                page,
                limit,
                search: debouncedSearch || undefined,
                status: debouncedStatus || undefined,
            }),
        enabled: !!token,
        placeholderData: (previousData) => previousData,
    });

    // Delete mutation
    const deleteMutation = useMutation({
        mutationFn: (id: string) => apiService.deleteGoal(token!, id),
        onSuccess: () => {
            message.success('Xóa mục tiêu thành công');
            queryClient.invalidateQueries({ queryKey: ['goals'] });
        },
        onError: (err: any) => {
            message.error(err?.message || 'Có lỗi xảy ra khi xóa mục tiêu');
        },
    });

    const handleDelete = (goal: any) => {
        Modal.confirm({
            title: 'Xác nhận xóa mục tiêu',
            content: `Bạn có chắc chắn muốn xóa mục tiêu "${goal.name}" (${goal.code})?`,
            okText: 'Xóa',
            okType: 'danger',
            cancelText: 'Hủy',
            onOk: () => deleteMutation.mutate(goal.id),
        });
    };

    const formatCurrency = (val: number) => {
        return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(val);
    };

    const openDeposit = (goal: any) => {
        setSelectedGoalForFund(goal);
        setFundType('deposit');
        setIsFundModalVisible(true);
    };

    const openWithdraw = (goal: any) => {
        setSelectedGoalForFund(goal);
        setFundType('withdraw');
        setIsFundModalVisible(true);
    };

    const openTransactions = (goal: any) => {
        setSelectedGoalForTransactions(goal);
        setIsTransactionsModalVisible(true);
    };

    const openEdit = (goal: any) => {
        setSelectedGoal(goal);
        setGoalModalMode('edit');
        setIsGoalModalVisible(true);
    };

    const openView = (goal: any) => {
        setSelectedGoal(goal);
        setGoalModalMode('view');
        setIsGoalModalVisible(true);
    };

    const openCreate = () => {
        setSelectedGoal(null);
        setGoalModalMode('create');
        setIsGoalModalVisible(true);
    };

    const getActionMenu = (record: any): MenuProps['items'] => [
        {
            key: 'deposit',
            label: 'Nạp tiền vào mục tiêu',
            icon: <ArrowDownLeft className="w-4 h-4 text-primary" />,
            onClick: () => openDeposit(record),
        },
        {
            key: 'withdraw',
            label: 'Rút tiền khỏi mục tiêu',
            icon: <ArrowUpRight className="w-4 h-4 text-amber-600" />,
            disabled: (Number(record.current_amount) || 0) <= 0,
            onClick: () => openWithdraw(record),
        },
        {
            key: 'history',
            label: 'Lịch sử tích lũy',
            icon: <History className="w-4 h-4 text-blue-600" />,
            onClick: () => openTransactions(record),
        },
        {
            type: 'divider',
        },
        {
            key: 'view',
            label: 'Xem chi tiết',
            icon: <EyeOutlined />,
            onClick: () => openView(record),
        },
        {
            key: 'edit',
            label: 'Chỉnh sửa',
            icon: <EditOutlined />,
            onClick: () => openEdit(record),
        },
        {
            key: 'delete',
            label: 'Xóa mục tiêu',
            icon: <DeleteOutlined />,
            danger: true,
            onClick: () => handleDelete(record),
        },
    ];

    const columns: ColumnsType<any> = [
        {
            title: 'MÃ & TÊN MỤC TIÊU',
            key: 'name',
            render: (_, record) => (
                <div className="flex items-center gap-3">
                    <span className="w-10 h-10 rounded-xl bg-surface-container-low border border-border flex items-center justify-center text-xl flex-shrink-0">
                        {record.icon || '🎯'}
                    </span>
                    <div>
                        <div className="font-semibold text-foreground hover:text-primary transition-colors cursor-pointer" onClick={() => openView(record)}>
                            {record.name}
                        </div>
                        <div className="font-mono text-xs text-muted-foreground">{record.code}</div>
                    </div>
                </div>
            ),
        },
        {
            title: 'TIẾN ĐỘ TÍCH LŨY',
            key: 'progress',
            width: 260,
            render: (_, record) => {
                const current = Number(record.current_amount) || 0;
                const target = Number(record.target_amount) || 0;
                const pct = target > 0 ? Math.min(100, Math.round((current / target) * 100)) : 0;
                return (
                    <div className="space-y-1">
                        <div className="flex justify-between text-xs">
                            <span className="font-mono font-semibold text-primary">{formatCurrency(current)}</span>
                            <span className="font-mono text-muted-foreground">/ {formatCurrency(target)}</span>
                        </div>
                        <Progress
                            percent={pct}
                            strokeColor={record.color || '#8BC34A'}
                            trailColor="#E2E8F8"
                            size="small"
                        />
                    </div>
                );
            },
        },
        {
            title: 'THỜI HẠN',
            key: 'dates',
            width: 200,
            render: (_, record) => (
                <div className="text-xs text-muted-foreground font-mono space-y-0.5">
                    <div>Bắt đầu: {dayjs(record.start_date).format('DD/MM/YYYY')}</div>
                    <div>Hạn chót: {dayjs(record.end_date).format('DD/MM/YYYY')}</div>
                </div>
            ),
        },
        {
            title: 'TRẠNG THÁI',
            dataIndex: 'status',
            key: 'status',
            width: 130,
            render: (status, record) => {
                const isComplete = status === 'completed' || (record.current_amount >= record.target_amount && record.target_amount > 0);
                if (isComplete) {
                    return <Tag color="success">Đã hoàn thành</Tag>;
                }
                if (status === 'active') {
                    return <Tag color="processing">Đang thực hiện</Tag>;
                }
                return <Tag color="default">Tạm dừng</Tag>;
            },
        },
        {
            title: 'THAO TÁC',
            key: 'actions',
            width: 140,
            align: 'right',
            render: (_, record) => (
                <div className="flex items-center justify-end gap-1">
                    <Tooltip title="Nạp tiền">
                        <Button
                            type="text"
                            size="small"
                            icon={<ArrowDownLeft className="w-4 h-4 text-primary" />}
                            onClick={() => openDeposit(record)}
                        />
                    </Tooltip>
                    <Tooltip title="Lịch sử">
                        <Button
                            type="text"
                            size="small"
                            icon={<History className="w-4 h-4 text-muted-foreground" />}
                            onClick={() => openTransactions(record)}
                        />
                    </Tooltip>
                    <Dropdown menu={{ items: getActionMenu(record) }} trigger={['click']}>
                        <Button type="text" size="small" icon={<MoreOutlined />} />
                    </Dropdown>
                </div>
            ),
        },
    ];

    const goals = goalData?.items || [];
    const total = goalData?.total || 0;

    return (
        <div className="flex-1 space-y-4 p-4 md:p-6 bg-background min-h-screen">
            {/* Header */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
                        <Target className="w-6 h-6 text-primary" />
                        Mục Tiêu Tài Chính
                    </h1>
                    <p className="text-xs text-muted-foreground mt-0.5">
                        Thiết lập mục tiêu tiết kiệm, theo dõi tiến độ tích lũy và xây dựng thói quen tài chính kỷ luật
                    </p>
                </div>
                <div className="flex items-center gap-2">
                    <Segmented
                        value={viewMode}
                        onChange={(val) => setViewMode(val as 'grid' | 'table')}
                        options={[
                            { value: 'grid', icon: <AppstoreOutlined /> },
                            { value: 'table', icon: <BarsOutlined /> },
                        ]}
                    />
                    <Button
                        type="primary"
                        icon={<PlusOutlined />}
                        onClick={openCreate}
                        className="!bg-primary-container !text-on-primary-container hover:!opacity-90 font-medium rounded-lg border-none shadow-sm active:scale-[.98]"
                    >
                        Tạo mục tiêu mới
                    </Button>
                </div>
            </div>

            {/* Stats Cards */}
            <GoalStatsCards items={goals} total={total} isLoading={isLoading} />

            {/* Search & Filter */}
            <SearchFilterCard title="Bộ lọc mục tiêu">
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
                    <div>
                        <label className="font-mono text-xs font-medium text-muted-foreground uppercase tracking-wide block mb-1">
                            TÌM KIẾM
                        </label>
                        <Input
                            placeholder="Tên mục tiêu, mã..."
                            prefix={<SearchOutlined className="text-muted-foreground" />}
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            allowClear
                            className="rounded-lg"
                        />
                    </div>
                    <div>
                        <label className="font-mono text-xs font-medium text-muted-foreground uppercase tracking-wide block mb-1">
                            TRẠNG THÁI
                        </label>
                        <Select
                            placeholder="Tất cả trạng thái"
                            value={statusFilter || undefined}
                            onChange={(val) => setStatusFilter(val || '')}
                            allowClear
                            className="w-full rounded-lg"
                            options={[
                                { label: 'Tất cả trạng thái', value: '' },
                                { label: '🟢 Đang thực hiện (Active)', value: 'active' },
                                { label: '✅ Đã hoàn thành (Completed)', value: 'completed' },
                                { label: '⏸️ Tạm ngưng (Inactive)', value: 'inactive' },
                            ]}
                        />
                    </div>
                    <div className="flex items-end">
                        <Button
                            icon={<UndoOutlined />}
                            onClick={() => {
                                setSearch('');
                                setStatusFilter('');
                            }}
                            className="rounded-lg w-full sm:w-auto"
                        >
                            Đặt lại
                        </Button>
                    </div>
                </div>
            </SearchFilterCard>

            {/* Content Display (Grid or Table) */}
            {viewMode === 'grid' ? (
                <div className="space-y-4">
                    {isLoading ? (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                            {[1, 2, 3, 4].map((i) => (
                                <Card key={i} loading className="rounded-2xl border-border" />
                            ))}
                        </div>
                    ) : goals.length === 0 ? (
                        <Card className="rounded-2xl border-border py-12 text-center bg-card">
                            <Empty
                                image={Empty.PRESENTED_IMAGE_SIMPLE}
                                description={
                                    <div className="space-y-1">
                                        <p className="text-base font-semibold text-foreground">Chưa có mục tiêu tài chính nào</p>
                                        <p className="text-xs text-muted-foreground">
                                            Hãy tạo mục tiêu đầu tiên (mua nhà, mua xe, du lịch...) để bắt đầu tích lũy!
                                        </p>
                                    </div>
                                }
                            >
                                <Button
                                    type="primary"
                                    icon={<PlusOutlined />}
                                    onClick={openCreate}
                                    className="!bg-primary-container !text-on-primary-container hover:!opacity-90 font-medium rounded-lg border-none mt-2"
                                >
                                    Tạo mục tiêu ngay
                                </Button>
                            </Empty>
                        </Card>
                    ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                            {goals.map((goal: any) => {
                                const current = Number(goal.current_amount) || 0;
                                const target = Number(goal.target_amount) || 0;
                                const remaining = Math.max(0, target - current);
                                const pct = target > 0 ? Math.min(100, Math.round((current / target) * 100)) : 0;
                                const isComplete = goal.status === 'completed' || (current >= target && target > 0);

                                const daysLeft = dayjs(goal.end_date).diff(dayjs(), 'day');

                                return (
                                    <Card
                                        key={goal.id}
                                        className="rounded-2xl border-border shadow-sm hover:shadow-md transition-all duration-200 hover:-translate-y-0.5 bg-card overflow-hidden flex flex-col justify-between"
                                        styles={{ body: { padding: '20px' } }}
                                    >
                                        {/* Card Top */}
                                        <div>
                                            <div className="flex items-start justify-between gap-2 mb-3">
                                                <div className="flex items-center gap-2.5">
                                                    <span className="w-11 h-11 rounded-2xl bg-surface-container flex items-center justify-center text-2xl shadow-inner border border-border">
                                                        {goal.icon || '🎯'}
                                                    </span>
                                                    <div>
                                                        <h3 className="font-semibold text-foreground text-sm tracking-tight m-0 line-clamp-1">
                                                            {goal.name}
                                                        </h3>
                                                        <span className="font-mono text-[11px] text-muted-foreground">
                                                            {goal.code}
                                                        </span>
                                                    </div>
                                                </div>
                                                <Dropdown menu={{ items: getActionMenu(goal) }} trigger={['click']}>
                                                    <Button type="text" size="small" icon={<MoreOutlined />} className="text-muted-foreground" />
                                                </Dropdown>
                                            </div>

                                            {/* Amount & Progress */}
                                            <div className="space-y-2 my-4">
                                                <div className="flex items-baseline justify-between">
                                                    <div>
                                                        <div className="text-[11px] text-muted-foreground uppercase font-medium">Đã tích lũy</div>
                                                        <div className="font-mono font-bold text-lg text-primary">
                                                            {formatCurrency(current)}
                                                        </div>
                                                    </div>
                                                    <div className="text-right">
                                                        <div className="text-[11px] text-muted-foreground uppercase font-medium">Mục tiêu</div>
                                                        <div className="font-mono font-semibold text-xs text-foreground">
                                                            {formatCurrency(target)}
                                                        </div>
                                                    </div>
                                                </div>

                                                <Progress
                                                    percent={pct}
                                                    strokeColor={goal.color || '#8BC34A'}
                                                    trailColor="#E2E8F8"
                                                    size={{ height: 8 }}
                                                    showInfo={false}
                                                    className="!m-0"
                                                />

                                                <div className="flex items-center justify-between text-xs text-muted-foreground pt-0.5 font-mono">
                                                    <span className="font-bold text-primary">{pct}% hoàn thành</span>
                                                    <span>Còn thiếu: {formatCurrency(remaining)}</span>
                                                </div>
                                            </div>
                                        </div>

                                        {/* Card Bottom Meta & Actions */}
                                        <div className="pt-3 border-t border-border/60 space-y-3">
                                            <div className="flex items-center justify-between text-xs text-muted-foreground">
                                                <span className="flex items-center gap-1">
                                                    <Clock className="w-3.5 h-3.5" />
                                                    {daysLeft > 0 ? (
                                                        <span>Còn <b>{daysLeft}</b> ngày</span>
                                                    ) : isComplete ? (
                                                        <span className="text-emerald-600 font-semibold">Đã đạt mục tiêu</span>
                                                    ) : (
                                                        <span className="text-amber-600">Hết hạn</span>
                                                    )}
                                                </span>
                                                {isComplete ? (
                                                    <Tag color="success" className="!m-0 text-[10px]">Đã xong</Tag>
                                                ) : (
                                                    <Tag color="processing" className="!m-0 text-[10px]">Đang chạy</Tag>
                                                )}
                                            </div>

                                            {/* Action Buttons */}
                                            <div className="grid grid-cols-2 gap-2 pt-1">
                                                <Button
                                                    type="primary"
                                                    size="small"
                                                    icon={<ArrowDownLeft className="w-3.5 h-3.5" />}
                                                    onClick={() => openDeposit(goal)}
                                                    className="!bg-primary-container !text-on-primary-container hover:!opacity-90 font-medium rounded-lg border-none text-xs flex items-center justify-center gap-1"
                                                >
                                                    Nạp tiền
                                                </Button>
                                                <Button
                                                    size="small"
                                                    icon={<History className="w-3.5 h-3.5" />}
                                                    onClick={() => openTransactions(goal)}
                                                    className="rounded-lg text-xs flex items-center justify-center gap-1"
                                                >
                                                    Lịch sử
                                                </Button>
                                            </div>
                                        </div>
                                    </Card>
                                );
                            })}
                        </div>
                    )}
                </div>
            ) : (
                <div className="bg-card rounded-2xl border border-border overflow-hidden shadow-sm">
                    <Table
                        columns={columns}
                        dataSource={goals}
                        rowKey="id"
                        loading={isLoading}
                        pagination={{
                            current: page,
                            pageSize: limit,
                            total: total,
                            showSizeChanger: true,
                            pageSizeOptions: ['10', '20', '50'],
                            onChange: (p, l) => {
                                setPage(p);
                                setLimit(l);
                            },
                            showTotal: (tot) => `Tổng cộng ${tot} mục tiêu`,
                        }}
                    />
                </div>
            )}

            {/* Modals */}
            <GoalModal
                visible={isGoalModalVisible}
                mode={goalModalMode}
                initialData={selectedGoal}
                onClose={() => setIsGoalModalVisible(false)}
            />

            <GoalDepositWithdrawModal
                visible={isFundModalVisible}
                type={fundType}
                goal={selectedGoalForFund}
                onClose={() => setIsFundModalVisible(false)}
            />

            <GoalTransactionsModal
                visible={isTransactionsModalVisible}
                goal={selectedGoalForTransactions}
                onClose={() => setIsTransactionsModalVisible(false)}
                onOpenDeposit={openDeposit}
                onOpenWithdraw={openWithdraw}
            />
        </div>
    );
}
