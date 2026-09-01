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
} from '@ant-design/icons';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Button, Input, Table, Switch, Dropdown, Modal, Select, Tag, Tooltip, App } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import type { MenuProps } from 'antd';
import dayjs from 'dayjs';
import { PiggyBank, AlertCircle } from 'lucide-react';

import { apiService } from '@/lib/api';
import { useAuth } from '@/components/provider/AuthProvider';
import SearchFilterCard from '@/components/common/SearchFilterCard';
import BudgetModal from './components/BudgetModal';
import BudgetStatsCards from './components/BudgetStatsCards';
import BudgetTransactionsModal from './components/BudgetTransactionsModal';

export default function PersonalBudgetPage() {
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
        }, 400);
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
            message.success('Xóa ngân sách cá nhân thành công');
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
            icon: <WalletOutlined className="text-primary" />,
            label: <span className="font-semibold text-primary">Xem giao dịch</span>,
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
                width: 60,
                align: 'center',
                render: (_, __, index) => (page - 1) * limit + index + 1,
            },
            {
                key: 'code',
                dataIndex: 'code',
                title: 'Mã ngân sách',
                width: 150,
                render: (text) => (
                    <span className="font-mono text-xs font-semibold bg-surface-container px-2 py-1 rounded text-on-surface">
                        {text}
                    </span>
                ),
            },
            {
                key: 'name',
                title: 'Tên ngân sách',
                render: (_, record) => (
                    <div className="flex items-center gap-2">
                        {record.icon ? (
                            <span className="text-lg">{record.icon}</span>
                        ) : (
                            <div className="w-7 h-7 rounded-lg bg-surface-container flex items-center justify-center text-primary text-xs">
                                <PiggyBank className="w-3.5 h-3.5" />
                            </div>
                        )}
                        <div>
                            <div className="font-semibold text-foreground">{record.name}</div>
                            {record.description && (
                                <div className="text-xs text-muted-foreground line-clamp-1 max-w-[220px]">
                                    {record.description}
                                </div>
                            )}
                        </div>
                    </div>
                ),
            },
            {
                key: 'period',
                title: 'Chu kỳ & Hiệu lực',
                width: 180,
                render: (_, record) => (
                    <div className="flex flex-col gap-1">
                        <div>{getPeriodLabel(record.period_type)}</div>
                        <span className="text-[11px] font-mono text-muted-foreground">
                            {record.start_date ? dayjs(record.start_date).format('DD/MM/YYYY') : '—'} -{' '}
                            {record.end_date ? dayjs(record.end_date).format('DD/MM/YYYY') : '—'}
                        </span>
                    </div>
                ),
            },
            {
                key: 'scope',
                title: 'Phạm vi áp dụng',
                render: (_, record) => {
                    if (record.scope_type === 'all') {
                        return <Tag color="processing">Toàn bộ chi tiêu</Tag>;
                    }
                    const cats = record.categories || [];
                    if (cats.length === 0) return <span className="text-muted-foreground text-xs">—</span>;
                    return (
                        <div className="flex flex-wrap gap-1 max-w-[240px]">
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
                width: 160,
                render: (amount: number) => (
                    <span className="font-mono font-bold text-foreground text-sm">
                        {formatCurrency(amount)}
                    </span>
                ),
            },
            {
                key: 'alert',
                title: 'Cảnh báo',
                align: 'center',
                width: 130,
                render: (_, record) => {
                    if (!record.alert_enabled) {
                        return <Tag color="default">Tắt</Tag>;
                    }
                    return (
                        <Tag color="warning" className="font-mono">
                            ≥ {record.alert_threshold || 80}%
                        </Tag>
                    );
                },
            },
            {
                key: 'status',
                title: 'Trạng thái',
                align: 'center',
                width: 100,
                render: (_, record) => <Switch checked={record.status === 'active'} disabled size="small" />,
            },
            {
                key: 'action',
                title: '',
                width: 90,
                align: 'center',
                fixed: 'right',
                render: (_, record) => (
                    <div className="flex items-center justify-center gap-1">
                        <Tooltip title="Xem các giao dịch của quỹ này">
                            <Button
                                type="text"
                                size="small"
                                icon={<WalletOutlined className="text-primary" />}
                                onClick={() => {
                                    setSelectedBudgetForTransactions(record);
                                    setIsTransactionsModalVisible(true);
                                }}
                                className="hover:bg-primary-container/20 rounded-lg"
                            />
                        </Tooltip>
                        <Dropdown menu={{ items: getActionMenu(record) }} trigger={['click']} placement="bottomRight">
                            <Button type="text" size="small" icon={<MoreOutlined />} />
                        </Dropdown>
                    </div>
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
            {/* Page Header */}
            <div className="bg-card p-5 rounded-2xl shadow-sm border border-border flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div className="flex items-center gap-3.5">
                    <div className="w-12 h-12 rounded-xl bg-primary-container/20 flex items-center justify-center text-primary">
                        <PiggyBank className="w-6 h-6" />
                    </div>
                    <div>
                        <h1 className="text-2xl font-bold text-foreground tracking-tight m-0">Ngân sách cá nhân</h1>
                        <p className="text-xs text-muted-foreground mt-1 mb-0">
                            Thiết lập hạn mức chi tiêu định kỳ và theo dõi cảnh báo cho chi tiêu cá nhân của bạn
                        </p>
                    </div>
                </div>

                <Button
                    onClick={() => {
                        setSelectedBudget(null);
                        setModalMode('create');
                        setIsModalVisible(true);
                    }}
                    type="primary"
                    icon={<PlusOutlined className="w-4 h-4" />}
                    size="large"
                    className="bg-primary-container text-on-primary-container font-semibold rounded-xl border-0 shadow-sm hover:opacity-90 active:scale-[.98] transition-all"
                >
                    Thêm ngân sách
                </Button>
            </div>

            {/* Stats KPI Cards */}
            <BudgetStatsCards items={items} total={totalCount} isLoading={isLoading} />

            {/* Hint Notice */}
            <div className="bg-surface-container-low border border-outline-variant/40 rounded-xl p-3.5 flex items-center gap-3 text-xs text-on-surface-variant">
                <AlertCircle className="w-4 h-4 text-primary shrink-0" />
                <div>
                    💡 <strong>Ngân sách cá nhân:</strong> Áp dụng cho các giao dịch cá nhân của bạn. Để quản lý ngân sách nhóm, vui lòng truy cập vào chi tiết từng nhóm trong phần <strong>Quản lý nhóm</strong>.
                </div>
            </div>

            {/* Search & Filter Card */}
            <SearchFilterCard>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-4 mt-2">
                    <div className="flex flex-col gap-1">
                        <label className="font-mono text-xs font-medium text-muted-foreground uppercase tracking-wide">
                            Tên hoặc mã ngân sách
                        </label>
                        <Input
                            placeholder="Tìm kiếm ngân sách..."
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
                            placeholder="Chọn chu kỳ"
                            value={periodFilter || undefined}
                            onChange={(value) => setPeriodFilter(value || '')}
                            allowClear
                            options={[
                                { value: '', label: 'Tất cả chu kỳ' },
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
                            placeholder="Chọn phạm vi"
                            value={scopeFilter || undefined}
                            onChange={(value) => setScopeFilter(value || '')}
                            allowClear
                            options={[
                                { value: '', label: 'Tất cả phạm vi' },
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
                            placeholder="Chọn trạng thái"
                            value={statusFilter || undefined}
                            onChange={(value) => setStatusFilter(value || '')}
                            allowClear
                            options={[
                                { value: '', label: 'Tất cả trạng thái' },
                                { value: 'active', label: 'Hoạt động' },
                                { value: 'inactive', label: 'Khóa / Tạm dừng' },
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

            {/* Budget Table */}
            <div className="w-full p-4 bg-card rounded-2xl shadow-sm border border-border">
                <div className="flex items-center justify-between mb-4">
                    <h2 className="font-semibold text-foreground text-base m-0">Danh sách ngân sách cá nhân</h2>
                    <span className="text-xs text-muted-foreground">
                        Tổng cộng: <strong className="text-foreground">{totalCount}</strong> ngân sách
                    </span>
                </div>
                <Table
                    columns={columns}
                    dataSource={items}
                    loading={isLoading || isFetching}
                    rowKey="id"
                    bordered
                    size="middle"
                    locale={{ emptyText: 'Không tìm thấy ngân sách cá nhân nào phù hợp.' }}
                    scroll={{ x: 'max-content' }}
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
                    className="rounded-xl overflow-hidden"
                />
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
