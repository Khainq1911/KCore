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
    WalletOutlined,
    AppstoreOutlined,
    BarsOutlined,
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
    Tooltip,
    App,
    Segmented,
    Card,
    Empty,
    Pagination,
    Progress,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import type { MenuProps } from 'antd';
import dayjs from 'dayjs';
import { PiggyBank, Calendar, Tag as TagIcon, AlertCircle } from 'lucide-react';

import { apiService } from '@/lib/api';
import { useAuth } from '@/components/provider/AuthProvider';
import SearchFilterCard from '@/components/common/SearchFilterCard';
import BudgetModal from './components/BudgetModal';
import BudgetTransactionsModal from './components/BudgetTransactionsModal';

export default function BudgetPage() {
    const { token } = useAuth();
    const { message } = App.useApp();
    const queryClient = useQueryClient();

    // Filter states
    const [search, setSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState<string>('');
    const [periodFilter, setPeriodFilter] = useState<string>('');
    const [scopeFilter, setScopeFilter] = useState<string>('');

    // Debounced search states
    const [debouncedSearch, setDebouncedSearch] = useState('');
    const [debouncedStatus, setDebouncedStatus] = useState('');

    // View mode: 'table' | 'grid'
    const [viewMode, setViewMode] = useState<'table' | 'grid'>('table');

    // Pagination states
    const [page, setPage] = useState(1);
    const [limit, setLimit] = useState(10);

    // Modal states
    const [isModalVisible, setIsModalVisible] = useState(false);
    const [modalMode, setModalMode] = useState<'create' | 'edit' | 'view'>('create');
    const [selectedBudget, setSelectedBudget] = useState<any>(null);

    // Budget transactions modal states
    const [isTransactionsModalVisible, setIsTransactionsModalVisible] = useState(false);
    const [selectedBudgetForTransactions, setSelectedBudgetForTransactions] = useState<any>(null);

    // Debounce search
    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearch(search);
            setDebouncedStatus(statusFilter);
            setPage(1);
        }, 500);
        return () => clearTimeout(timer);
    }, [search, statusFilter]);

    // Query personal budgets
    const { data: budgetData, isLoading, isFetching } = useQuery({
        queryKey: [
            'personalBudgets',
            page,
            limit,
            debouncedSearch,
            debouncedStatus,
            periodFilter,
            scopeFilter,
            token,
        ],
        queryFn: () =>
            apiService.getAllBudgets(token!, {
                owner_type: 'user',
                page,
                limit,
                search: debouncedSearch || undefined,
                status: debouncedStatus || undefined,
                period_type: periodFilter || undefined,
                scope_type: scopeFilter || undefined,
            }),
        enabled: !!token,
        placeholderData: (previousData) => previousData,
    });

    // Delete mutation
    const deleteMutation = useMutation({
        mutationFn: (id: string) => apiService.deleteBudget(token!, id),
        onSuccess: () => {
            message.success('Xóa ngân sách thành công');
            queryClient.invalidateQueries({ queryKey: ['personalBudgets'] });
            queryClient.invalidateQueries({ queryKey: ['budgets'] });
        },
        onError: (err: any) => {
            message.error(err?.message || 'Có lỗi xảy ra khi xóa ngân sách');
        },
    });

    const handleDelete = (budget: any) => {
        Modal.confirm({
            title: 'Xác nhận xóa ngân sách',
            content: `Bạn có chắc chắn muốn xóa ngân sách "${budget.name}" (${budget.code})? Hành động này không thể hoàn tác.`,
            okText: 'Xóa',
            okType: 'danger',
            cancelText: 'Hủy',
            onOk: () => deleteMutation.mutate(budget.id),
        });
    };

    const formatCurrency = (val: number) => {
        return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(val);
    };

    const getPeriodLabel = (type: string) => {
        switch (type) {
            case 'weekly':
                return <Tag color="blue">Hàng tuần</Tag>;
            case 'monthly':
                return <Tag color="cyan">Hàng tháng</Tag>;
            case 'quarterly':
                return <Tag color="purple">Hàng quý</Tag>;
            case 'yearly':
                return <Tag color="gold">Hàng năm</Tag>;
            case 'custom':
                return <Tag color="default">Tùy chỉnh</Tag>;
            default:
                return <Tag>{type}</Tag>;
        }
    };

    const getActionMenu = (record: any): MenuProps['items'] => [
        {
            key: 'transactions',
            icon: <WalletOutlined />,
            label: 'Xem giao dịch',
            onClick: () => {
                setSelectedBudgetForTransactions(record);
                setIsTransactionsModalVisible(true);
            },
        },
        {
            key: 'view',
            icon: <EyeOutlined />,
            label: 'Xem chi tiết',
            onClick: () => {
                setSelectedBudget(record);
                setModalMode('view');
                setIsModalVisible(true);
            },
        },
        {
            key: 'edit',
            icon: <EditOutlined />,
            label: 'Chỉnh sửa',
            onClick: () => {
                setSelectedBudget(record);
                setModalMode('edit');
                setIsModalVisible(true);
            },
        },
        {
            type: 'divider',
        },
        {
            key: 'delete',
            icon: <DeleteOutlined />,
            label: 'Xóa ngân sách',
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
                title: 'Mã ngân sách',
                width: 140,
                render: (text) => <span className="font-mono text-sm">{text}</span>,
            },
            {
                key: 'name',
                title: 'Tên ngân sách',
                render: (_, record) => (
                    <div className="flex items-center gap-2">
                        {record.icon ? (
                            <span className="text-base">{record.icon}</span>
                        ) : (
                            <PiggyBank className="w-4 h-4 text-primary" />
                        )}
                        <div>
                            <div className="font-medium text-foreground">{record.name}</div>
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
                key: 'period',
                title: 'Chu kỳ',
                width: 130,
                render: (_, record) => getPeriodLabel(record.period_type),
            },
            {
                key: 'scope',
                title: 'Phạm vi',
                render: (_, record) => {
                    if (record.scope_type === 'all') {
                        return <Tag color="processing">Toàn bộ chi tiêu</Tag>;
                    }
                    const cats = record.categories || [];
                    if (cats.length === 0) return <span className="text-muted-foreground text-xs">—</span>;
                    return (
                        <div className="flex flex-wrap gap-1 max-w-[220px]">
                            {cats.slice(0, 2).map((c: any) => (
                                <Tag key={c.id || c.name} className="text-xs">
                                    {c.name}
                                </Tag>
                            ))}
                            {cats.length > 2 && (
                                <Tooltip title={cats.slice(2).map((c: any) => c.name).join(', ')}>
                                    <Tag className="text-xs">+{cats.length - 2}</Tag>
                                </Tooltip>
                            )}
                        </div>
                    );
                },
            },
            {
                key: 'amount_limit',
                dataIndex: 'amount_limit',
                title: 'Hạn mức',
                align: 'right',
                width: 150,
                render: (amount: number) => (
                    <span className="font-mono font-bold text-primary text-sm">
                        {formatCurrency(amount)}
                    </span>
                ),
            },
            {
                key: 'spent_percentage',
                title: 'Đã tiêu',
                width: 175,
                render: (_: any, record: any) => {
                    const percent = Number(record.spent_percentage || 0);
                    return (
                        <div className="min-w-[135px]">
                            <div className="flex justify-between text-xs mb-1">
                                <span className="text-muted-foreground">{formatCurrency(record.spent_amount || 0)}</span>
                                <span className={`font-semibold ${record.is_exceeded ? 'text-destructive' : 'text-foreground'}`}>
                                    {percent.toFixed(1)}%
                                </span>
                            </div>
                            <Progress percent={Math.min(Math.round(percent), 100)} status={record.is_exceeded ? 'exception' : 'normal'} strokeColor={record.is_alert ? '#faad14' : undefined} showInfo={false} size="small" />
                        </div>
                    );
                },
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

    const items = Array.isArray(budgetData?.data)
        ? budgetData.data
        : budgetData?.data?.items || budgetData?.items || budgetData?.data?.data || [];
    const totalCount = budgetData?.data?.total || budgetData?.total || budgetData?.data?.total_count || items.length || 0;

    const handleReset = () => {
        setSearch('');
        setStatusFilter('');
        setPeriodFilter('');
        setScopeFilter('');
        setPage(1);
    };

    return (
        <div className="flex flex-col gap-6 w-full animate-in fade-in zoom-in-95 duration-300">
            {/* Filters & Search */}
            <SearchFilterCard>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 mb-4 mt-2">
                    <div className="flex flex-col gap-1">
                        <label className="font-mono text-xs font-medium text-muted-foreground uppercase tracking-wide">
                            Tên hoặc mã ngân sách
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
                            Chu kỳ
                        </label>
                        <Select
                            value={periodFilter}
                            onChange={(value) => setPeriodFilter(value)}
                            options={[
                                { value: '', label: 'Tất cả' },
                                { value: 'weekly', label: 'Hàng tuần' },
                                { value: 'monthly', label: 'Hàng tháng' },
                                { value: 'quarterly', label: 'Hàng quý' },
                                { value: 'yearly', label: 'Hàng năm' },
                                { value: 'custom', label: 'Tùy chỉnh' },
                            ]}
                            className="w-full"
                        />
                    </div>

                    <div className="flex flex-col gap-1">
                        <label className="font-mono text-xs font-medium text-muted-foreground uppercase tracking-wide">
                            Phạm vi
                        </label>
                        <Select
                            value={scopeFilter}
                            onChange={(value) => setScopeFilter(value)}
                            options={[
                                { value: '', label: 'Tất cả' },
                                { value: 'all', label: 'Toàn bộ chi tiêu' },
                                { value: 'categories', label: 'Danh mục chỉ định' },
                            ]}
                            className="w-full"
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
                            setSelectedBudget(null);
                            setModalMode('create');
                            setIsModalVisible(true);
                        }}
                        type="primary"
                        icon={<PlusOutlined className="w-4 h-4" />}
                    >
                        Thêm mới
                    </Button>
                </div>
            </SearchFilterCard>

            {/* Budget Table / Grid Container */}
            <div className="w-full p-4 bg-card rounded shadow-sm border border-border">
                <div className="flex items-center justify-between mb-4">
                    <h2 className="font-semibold text-foreground m-0">Danh sách dữ liệu</h2>
                    <Segmented
                        value={viewMode}
                        onChange={(val) => setViewMode(val as 'table' | 'grid')}
                        options={[
                            { value: 'table', icon: <BarsOutlined /> },
                            { value: 'grid', icon: <AppstoreOutlined /> },
                        ]}
                    />
                </div>

                {viewMode === 'table' ? (
                    <Table
                        columns={columns}
                        dataSource={items}
                        loading={isLoading || isFetching}
                        rowKey="id"
                        bordered
                        size="middle"
                        locale={{ emptyText: 'Không tìm thấy ngân sách nào.' }}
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
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                                {[1, 2, 3, 4].map((i) => (
                                    <Card key={i} loading className="rounded-xl border-border" />
                                ))}
                            </div>
                        ) : items.length === 0 ? (
                            <div className="py-12 text-center">
                                <Empty description="Không tìm thấy ngân sách nào." />
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                                {items.map((item: any) => (
                                    <Card
                                        key={item.id}
                                        className="rounded-xl border-border shadow-sm hover:shadow-md transition-all duration-200 bg-card overflow-hidden flex flex-col justify-between"
                                        styles={{ body: { padding: '16px' } }}
                                    >
                                        <div>
                                            {/* Header */}
                                            <div className="flex items-start justify-between gap-2 mb-2">
                                                <div className="flex items-center gap-2">
                                                    <span className="w-9 h-9 rounded-lg bg-surface-container flex items-center justify-center text-lg flex-shrink-0">
                                                        {item.icon || '🐷'}
                                                    </span>
                                                    <div>
                                                        <h3 className="font-semibold text-foreground text-sm m-0 line-clamp-1">
                                                            {item.name}
                                                        </h3>
                                                        <span className="font-mono text-[11px] text-muted-foreground">
                                                            {item.code}
                                                        </span>
                                                    </div>
                                                </div>
                                                <Dropdown menu={{ items: getActionMenu(item) }} trigger={['click']} placement="bottomRight">
                                                    <Button type="text" size="small" icon={<MoreOutlined />} className="text-muted-foreground" />
                                                </Dropdown>
                                            </div>

                                            {/* Amount Limit */}
                                            <div className="my-3 p-2.5 bg-surface-container-low rounded-lg border border-border/60">
                                                <div className="text-[11px] text-muted-foreground font-medium uppercase">
                                                    Hạn mức ngân sách
                                                </div>
                                                <div className="font-mono text-lg font-bold text-primary mt-0.5">
                                                    {formatCurrency(item.amount_limit || 0)}
                                                </div>
                                            </div>

                                            <div className="mb-3">
                                                <div className="flex justify-between text-xs mb-1">
                                                    <span className="text-muted-foreground">Đã tiêu</span>
                                                    <span className={`font-semibold ${item.is_exceeded ? 'text-destructive' : 'text-foreground'}`}>
                                                        {Number(item.spent_percentage || 0).toFixed(1)}%
                                                    </span>
                                                </div>
                                                <Progress percent={Math.min(Math.round(Number(item.spent_percentage || 0)), 100)} status={item.is_exceeded ? 'exception' : 'normal'} strokeColor={item.is_alert ? '#faad14' : undefined} showInfo={false} size="small" />
                                            </div>

                                            {/* Period & Scope */}
                                            <div className="space-y-1.5 text-xs text-muted-foreground">
                                                <div className="flex items-center justify-between">
                                                    <span>Chu kỳ:</span>
                                                    <span>{getPeriodLabel(item.period_type)}</span>
                                                </div>
                                                <div className="flex items-center justify-between">
                                                    <span>Phạm vi:</span>
                                                    <span className="font-medium text-foreground">
                                                        {item.scope_type === 'all' ? 'Toàn bộ chi tiêu' : `${item.categories?.length || 0} danh mục`}
                                                    </span>
                                                </div>
                                            </div>
                                        </div>

                                        {/* Footer */}
                                        <div className="pt-2.5 mt-3 border-t border-border/60 flex items-center justify-between text-xs">
                                            <Button
                                                type="link"
                                                size="small"
                                                icon={<WalletOutlined />}
                                                onClick={() => {
                                                    setSelectedBudgetForTransactions(item);
                                                    setIsTransactionsModalVisible(true);
                                                }}
                                                className="!p-0 text-primary"
                                            >
                                                Xem giao dịch
                                            </Button>
                                            {item.status === 'active' ? (
                                                <Tag color="success" className="!m-0 text-[10px]">Hoạt động</Tag>
                                            ) : (
                                                <Tag color="default" className="!m-0 text-[10px]">Khóa</Tag>
                                            )}
                                        </div>
                                    </Card>
                                ))}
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

            {/* Budget Modal */}
            <BudgetModal
                visible={isModalVisible}
                mode={modalMode}
                ownerType="user"
                initialData={selectedBudget}
                onClose={() => setIsModalVisible(false)}
                onViewTransactions={(b) => {
                    setSelectedBudgetForTransactions(b);
                    setIsTransactionsModalVisible(true);
                }}
            />

            {/* Budget Transactions Modal */}
            <BudgetTransactionsModal
                visible={isTransactionsModalVisible}
                budget={selectedBudgetForTransactions}
                onClose={() => setIsTransactionsModalVisible(false)}
            />
        </div>
    );
}
