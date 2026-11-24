"use client";
import RecordCard from '@/components/common/RecordCard';
import ListViewSwitch, { useListView } from '@/components/common/ListViewSwitch';

import React, { useState, useEffect, useMemo } from 'react';
import {
    SearchOutlined,
    PlusOutlined,
    UndoOutlined,
    MoreOutlined,
    EditOutlined,
    EyeOutlined,
    DeleteOutlined,
} from '@ant-design/icons';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
    Button,
    Input,
    Table,
    Switch,
    Dropdown,
    Modal,
    Select,
    Tag,
    App,
    Progress,
    Card,
    Empty,
    Pagination,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import type { MenuProps } from 'antd';
import dayjs from 'dayjs';
import {
    Target,
    ArrowDownLeft,
    ArrowUpRight,
    History,
    Clock,
} from 'lucide-react';

import { apiService } from '@/lib/api';
import { useAuth } from '@/components/provider/AuthProvider';
import SearchFilterCard from '@/components/common/SearchFilterCard';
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

    // Debounced search states
    const [debouncedSearch, setDebouncedSearch] = useState('');
    const [debouncedStatus, setDebouncedStatus] = useState('');

    // View mode: 'table' | 'grid'
    const [viewMode, setViewMode] = useListView();

    // Pagination states
    const [page, setPage] = useState(1);
    const [limit, setLimit] = useState(10);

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
        }, 500);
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
            token,
        ],
        queryFn: () =>
            apiService.getAllGoals(token!, {
                owner_type: 'user',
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

    const getActionMenu = (record: any): MenuProps['items'] => [
        {
            key: 'deposit',
            icon: <ArrowDownLeft className="w-4 h-4 text-primary" />,
            label: <span className="text-primary font-medium">Nạp tiền vào mục tiêu</span>,
            onClick: () => openDeposit(record),
        },
        {
            key: 'withdraw',
            icon: <ArrowUpRight className="w-4 h-4 text-amber-600" />,
            label: 'Rút tiền khỏi mục tiêu',
            disabled: (Number(record.current_amount) || 0) <= 0,
            onClick: () => openWithdraw(record),
        },
        {
            key: 'history',
            icon: <History className="w-4 h-4 text-blue-600" />,
            label: 'Lịch sử tích lũy',
            onClick: () => openTransactions(record),
        },
        {
            type: 'divider',
        },
        {
            key: 'view',
            icon: <EyeOutlined />,
            label: 'Xem chi tiết',
            onClick: () => {
                setSelectedGoal(record);
                setGoalModalMode('view');
                setIsGoalModalVisible(true);
            },
        },
        {
            key: 'edit',
            icon: <EditOutlined />,
            label: 'Chỉnh sửa',
            onClick: () => {
                setSelectedGoal(record);
                setGoalModalMode('edit');
                setIsGoalModalVisible(true);
            },
        },
        {
            type: 'divider',
        },
        {
            key: 'delete',
            icon: <DeleteOutlined />,
            label: 'Xóa mục tiêu',
            danger: true,
            onClick: () => handleDelete(record),
        },
    ];

    const columns: ColumnsType<any> = useMemo(
        () => [
            {
                title: 'STT',
                key: 'index',
                width: 70,
                align: 'center',
                render: (_, __, index) => (page - 1) * limit + index + 1,
            },
            {
                key: 'code',
                dataIndex: 'code',
                title: 'Mã mục tiêu',
                width: 140,
                render: (text) => <span className="font-mono text-sm">{text}</span>,
            },
            {
                key: 'name',
                title: 'Tên mục tiêu',
                render: (_, record) => (
                    <div className="flex items-center gap-2.5">
                        <span className="w-7 h-7 rounded-lg bg-surface-container flex items-center justify-center text-sm flex-shrink-0">
                            {record.icon || '🎯'}
                        </span>
                        <div>
                            <span className="font-medium text-foreground">{record.name}</span>
                        </div>
                    </div>
                ),
            },
            {
                key: 'description',
                dataIndex: 'description',
                title: 'Mô tả',
                render: (text: string) => <span className="text-muted-foreground">{text || '—'}</span>,
            },
            {
                key: 'progress',
                title: 'Tiến độ tích lũy',
                width: 220,
                render: (_, record) => {
                    const current = Number(record.current_amount) || 0;
                    const target = Number(record.target_amount) || 0;
                    const pct = target > 0 ? Math.min(100, Math.round((current / target) * 100)) : 0;
                    return (
                        <div className="space-y-1">
                            <div className="flex justify-between text-xs font-mono">
                                <span className="font-semibold text-primary">{formatCurrency(current)}</span>
                                <span className="text-muted-foreground">/ {formatCurrency(target)}</span>
                            </div>
                            <Progress
                                percent={pct}
                                strokeColor={record.color || '#8BC34A'}
                                size="small"
                                showInfo={false}
                            />
                        </div>
                    );
                },
            },
            {
                key: 'target_amount',
                dataIndex: 'target_amount',
                title: 'Mục tiêu',
                align: 'right',
                width: 150,
                render: (target) => (
                    <span className="font-mono font-bold text-primary text-sm">
                        {formatCurrency(target)}
                    </span>
                ),
            },
            {
                key: 'dates',
                title: 'Thời hạn',
                width: 190,
                render: (_, record) => (
                    <span className="text-xs font-mono text-muted-foreground">
                        {record.start_date ? dayjs(record.start_date).format('DD/MM/YYYY') : '—'} -{' '}
                        {record.end_date ? dayjs(record.end_date).format('DD/MM/YYYY') : '—'}
                    </span>
                ),
            },
            {
                key: 'status',
                title: 'Trạng thái',
                align: 'center',
                width: 110,
                render: (_, record) => <Switch checked={record.status === 'active'} disabled />,
            },
            {
                key: 'created_at',
                dataIndex: 'created_at',
                title: 'Ngày tạo',
                width: 120,
                render: (date: string) => (date ? dayjs(date).format('DD/MM/YYYY') : '—'),
            },
            {
                key: 'action',
                title: '',
                width: 50,
                align: 'center',
                fixed: 'right',
                render: (_, record) => (
                    <Dropdown menu={{ items: getActionMenu(record) }} trigger={['click']} placement="bottomRight">
                        <Button type="text" icon={<MoreOutlined />} />
                    </Dropdown>
                ),
            },
        ],
        [page, limit]
    );

    const items = goalData?.items || [];
    const totalCount = goalData?.total || 0;

    const handleReset = () => {
        setSearch('');
        setStatusFilter('');
        setPage(1);
    };

    return (
        <div className="flex flex-col gap-6 w-full animate-in fade-in zoom-in-95 duration-300">
            {/* Filters & Search */}
            <SearchFilterCard>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 mb-4 mt-2">
                    <div className="flex flex-col gap-1">
                        <label className="font-mono text-xs font-medium text-muted-foreground uppercase tracking-wide">
                            Tên hoặc mã mục tiêu
                        </label>
                        <Input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            prefix={<SearchOutlined className="text-muted-foreground w-4 h-4 mr-2" />}
                            className="bg-input"
                        />
                    </div>
                    <div className="flex flex-col gap-1">
                        <label className="font-mono text-xs font-medium text-muted-foreground uppercase tracking-wide">
                            Trạng thái
                        </label>
                        <Select
                            value={statusFilter}
                            onChange={(value) => setStatusFilter(value)}
                            options={[
                                { value: '', label: 'Tất cả' },
                                { value: 'active', label: 'Hoạt động' },
                                { value: 'inactive', label: 'Khóa' },
                            ]}
                            className="w-full"
                        />
                    </div>
                </div>
                <div className="flex justify-end gap-2">
                    <Button onClick={handleReset} icon={<UndoOutlined className="w-4 h-4" />}>
                        Làm mới
                    </Button>
                    <Button
                        onClick={() => {
                            setSelectedGoal(null);
                            setGoalModalMode('create');
                            setIsGoalModalVisible(true);
                        }}
                        type="primary"
                        icon={<PlusOutlined className="w-4 h-4" />}
                    >
                        Thêm mới
                    </Button>
                </div>
            </SearchFilterCard>

            {/* Goal Table / Grid Container */}
            <div className="w-full p-4 bg-card rounded shadow-sm border border-border">
                <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                    <h2 className="font-semibold text-foreground m-0">Danh sách dữ liệu</h2>
                    <ListViewSwitch value={viewMode} onChange={setViewMode} />
                </div>

                {viewMode === 'table' ? (
                    <Table
                        columns={columns}
                        dataSource={items}
                        loading={isLoading || isFetching}
                        rowKey="id"
                        bordered
                        size="middle"
                        locale={{ emptyText: 'Không tìm thấy mục tiêu tài chính nào.' }}
                        scroll={{ x: 'max-content', y: 'calc(65vh - 220px)' }}
                        pagination={{
                            current: page,
                            pageSize: limit,
                            total: totalCount,
                            onChange: (p, size) => {
                                setPage(p);
                                setLimit(size);
                            },
                            showSizeChanger: true,
                            pageSizeOptions: ['10', '20', '50', '100'],
                            showTotal: (total, range) => `Hiển thị ${range[0]}-${range[1]} / tổng số ${total} bản ghi`,
                        }}
                    />
                ) : (
                    <div className="space-y-4">
                        {isLoading || isFetching ? (
                            <div className="grid grid-cols-1 lg:grid-cols-2 items-start gap-3">
                                {[1, 2, 3, 4].map((i) => (
                                    <Card key={i} loading className="rounded-xl border-border" />
                                ))}
                            </div>
                        ) : items.length === 0 ? (
                            <div className="py-12 text-center">
                                <Empty description="Không tìm thấy mục tiêu tài chính nào." />
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 lg:grid-cols-2 items-start gap-3">
                                {items.map((item: any) => {
                                    const current = Number(item.current_amount) || 0;
                                    const target = Number(item.target_amount) || 0;
                                    const pct = target > 0 ? Math.min(100, Math.round((current / target) * 100)) : 0;
                                    const daysLeft = dayjs(item.end_date).diff(dayjs(), 'day');

                                    return (
                                        <RecordCard key={item.id} icon={item.icon || <Target size={22} />} title={item.name}
                                            subtitle={daysLeft > 0 ? 'Còn ' + daysLeft + ' ngày' : 'Hết hạn'}
                                            value={formatCurrency(current)} status={<Tag color={item.status === 'active' ? 'success' : 'default'}>{item.status === 'active' ? 'Hoạt động' : 'Khóa'}</Tag>} code={item.code} date={item.created_at ? dayjs(item.created_at).format('DD/MM/YYYY') : '—'}
                                            actions={<Dropdown menu={{ items: getActionMenu(item) }} trigger={['click']} placement="bottomRight"><Button type="text" size="small" aria-label="Thao tác" icon={<MoreOutlined />} /></Dropdown>}>
                                            <div className="record-card-progress"><span>Mục tiêu: {formatCurrency(target)}</span><Progress percent={pct} strokeColor={item.color || '#8BC34A'} size="small" /></div>
                                        </RecordCard>
                                    );
                                })}
                            </div>
                        )}

                        {/* Card View Pagination */}
                        {totalCount > 0 && (
                            <div className="flex justify-end pt-2">
                                <Pagination
                                    current={page}
                                    pageSize={limit}
                                    total={totalCount}
                                    onChange={(p, size) => {
                                        setPage(p);
                                        setLimit(size);
                                    }}
                                    showSizeChanger
                                    pageSizeOptions={['10', '20', '50', '100']}
                                    showTotal={(total, range) => `Hiển thị ${range[0]}-${range[1]} / tổng số ${total} bản ghi`}
                                />
                            </div>
                        )}
                    </div>
                )}
            </div>

            {/* Goal Modal */}
            <GoalModal
                visible={isGoalModalVisible}
                mode={goalModalMode}
                initialData={selectedGoal}
                onClose={() => setIsGoalModalVisible(false)}
            />

            {/* Deposit / Withdraw Modal */}
            <GoalDepositWithdrawModal
                visible={isFundModalVisible}
                type={fundType}
                goal={selectedGoalForFund}
                onClose={() => setIsFundModalVisible(false)}
            />

            {/* Goal Transactions Modal */}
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
