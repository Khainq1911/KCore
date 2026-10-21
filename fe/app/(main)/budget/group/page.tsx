"use client";

import React, { useState } from 'react';
import { Table, Button, Input, Select, Tag, Tooltip, App, Modal, Switch, Dropdown, Progress } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import type { MenuProps } from 'antd';
import {
    PlusOutlined,
    SearchOutlined,
    EditOutlined,
    DeleteOutlined,
    TeamOutlined,
    UndoOutlined,
    MoreOutlined,
    EyeOutlined,
    WalletOutlined,
} from '@ant-design/icons';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import dayjs from 'dayjs';
import { PiggyBank, AlertCircle } from 'lucide-react';

import { apiService } from '@/lib/api';
import { useAuth } from '@/components/provider/AuthProvider';
import BudgetModal from '../components/BudgetModal';
import BudgetTransactionsModal from '../components/BudgetTransactionsModal';

export default function GroupBudgetsPage() {
    const { token } = useAuth();
    const { message } = App.useApp();
    const queryClient = useQueryClient();

    // Filter states
    const [selectedGroupId, setSelectedGroupId] = useState<string>('');
    const [search, setSearch] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');
    const [periodFilter, setPeriodFilter] = useState<string>('');
    const [scopeFilter, setScopeFilter] = useState<string>('');
    const [statusFilter, setStatusFilter] = useState<string>('');
    const [page, setPage] = useState(1);
    const [limit, setLimit] = useState(10);

    // Modal states
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [modalMode, setModalMode] = useState<'create' | 'edit' | 'view'>('create');
    const [selectedBudget, setSelectedBudget] = useState<any>(null);

    // Budget transactions modal states
    const [isTransactionsModalVisible, setIsTransactionsModalVisible] = useState(false);
    const [selectedBudgetForTransactions, setSelectedBudgetForTransactions] = useState<any>(null);

    // Debounce search
    React.useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearch(search);
            setPage(1);
        }, 300);
        return () => clearTimeout(timer);
    }, [search]);

    // Query user's groups
    const { data: groupsData } = useQuery({
        queryKey: ['myGroupsForBudgetGroupPage'],
        queryFn: () => apiService.getAllGroups(token!, 1, 100),
        enabled: !!token,
    });

    const groupsList = groupsData?.items || groupsData?.data?.items || (Array.isArray(groupsData?.data) ? groupsData.data : (Array.isArray(groupsData) ? groupsData : []));

    // Query budgets for groups
    const { data: budgetData, isLoading, isFetching } = useQuery({
        queryKey: ['allGroupBudgets', selectedGroupId, page, limit, debouncedSearch, periodFilter, scopeFilter, statusFilter, token],
        queryFn: () =>
            apiService.getAllBudgets(token!, {
                owner_type: 'group',
                group_id: selectedGroupId || undefined,
                page,
                limit,
                search: debouncedSearch || undefined,
                period_type: periodFilter || undefined,
                scope_type: scopeFilter || undefined,
                status: statusFilter || undefined,
            }),
        enabled: !!token,
        placeholderData: (previousData) => previousData,
    });

    // Delete mutation
    const deleteMutation = useMutation({
        mutationFn: (id: string) => apiService.deleteBudget(token!, id),
        onSuccess: () => {
            message.success('Đã xóa ngân sách nhóm');
            queryClient.invalidateQueries({ queryKey: ['allGroupBudgets'] });
            queryClient.invalidateQueries({ queryKey: ['budgets'] });
        },
        onError: (err: any) => {
            message.error(err?.message || 'Có lỗi xảy ra khi xóa ngân sách');
        },
    });

    const handleDelete = (budget: any) => {
        Modal.confirm({
            title: 'Xóa ngân sách nhóm',
            content: `Bạn có chắc chắn muốn xóa ngân sách "${budget.name}" (${budget.code})? Chỉ trưởng nhóm hoặc quản trị viên mới có quyền xóa.`,
            okText: 'Xóa',
            cancelText: 'Hủy',
            okButtonProps: { danger: true },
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
                setIsModalOpen(true);
            },
        },
        {
            key: 'edit',
            icon: <EditOutlined />,
            label: 'Chỉnh sửa',
            onClick: () => {
                setSelectedBudget(record);
                setModalMode('edit');
                setIsModalOpen(true);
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

    const columns: ColumnsType<any> = [
        {
            title: 'STT',
            key: 'stt',
            render: (_: any, __: any, index: number) => (page - 1) * limit + index + 1,
            width: 60,
            align: 'center' as const,
        },
        {
            title: 'Mã ngân sách',
            dataIndex: 'code',
            key: 'code',
            width: 140,
            render: (code: string) => (
                <span className="font-mono text-xs font-semibold bg-surface-container px-2 py-1 rounded text-on-surface">
                    {code}
                </span>
            ),
        },
        {
            title: 'Tên ngân sách',
            dataIndex: 'name',
            key: 'name',
            render: (_: any, record: any) => (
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
                    </div>
                </div>
            ),
        },
        {
            title: 'Mô tả',
            dataIndex: 'description',
            key: 'description',
            render: (description: string) => <span className="text-muted-foreground">{description || '—'}</span>,
        },
        {
            title: 'Chu kỳ & Hiệu lực',
            key: 'period',
            width: 170,
            render: (_: any, record: any) => (
                <div className="flex flex-col gap-1">
                    <div>{getPeriodLabel(record.period_type)}</div>
                    <span className="text-[11px] font-mono text-muted-foreground">
                        {record.start_date ? dayjs(record.start_date).format('DD/MM/YY') : '—'} -{' '}
                        {record.end_date ? dayjs(record.end_date).format('DD/MM/YY') : '—'}
                    </span>
                </div>
            ),
        },
        {
            title: 'Phạm vi',
            key: 'scope',
            render: (_: any, record: any) => {
                if (record.scope_type === 'all') {
                    return <Tag color="processing">Toàn bộ chi tiêu nhóm</Tag>;
                }
                const cats = record.categories || [];
                if (cats.length === 0) return <span className="text-muted-foreground text-xs">—</span>;
                return (
                    <div className="flex flex-wrap gap-1 max-w-[200px]">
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
            title: 'Hạn mức',
            dataIndex: 'amount_limit',
            key: 'amount_limit',
            align: 'right' as const,
            width: 150,
            render: (amount: number) => (
                <span className="font-mono font-bold text-foreground text-sm">
                    {formatCurrency(amount)}
                </span>
            ),
        },
        {
            title: 'Đã tiêu',
            key: 'spent_percentage',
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
            title: 'Cảnh báo',
            key: 'alert',
            align: 'center' as const,
            width: 120,
            render: (_: any, record: any) => {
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
            title: 'Trạng thái',
            dataIndex: 'status',
            key: 'status',
            align: 'center' as const,
            width: 90,
            render: (status: string) => <Switch checked={status === 'active'} disabled size="small" />,
        },
        {
            title: '',
            key: 'action',
            width: 90,
            align: 'center' as const,
            render: (_: any, record: any) => (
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
    ];

    const rawList = Array.isArray(budgetData?.data)
        ? budgetData.data
        : budgetData?.data?.items || budgetData?.items || budgetData?.data?.data || [];
    const totalCount = budgetData?.data?.total || budgetData?.total || rawList.length || 0;

    const handleReset = () => {
        setSelectedGroupId('');
        setSearch('');
        setPeriodFilter('');
        setScopeFilter('');
        setStatusFilter('');
        setPage(1);
    };

    return (
        <div className="space-y-6 w-full animate-in fade-in zoom-in-95 duration-300">
            {/* Page Header */}
            <div className="bg-card p-5 rounded-2xl shadow-sm border border-border flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div className="flex items-center gap-3.5">
                    <div className="w-12 h-12 rounded-xl bg-surface-container flex items-center justify-center text-primary">
                        <TeamOutlined className="text-xl" />
                    </div>
                    <div>
                        <h1 className="text-2xl font-bold text-foreground tracking-tight m-0">Ngân sách nhóm</h1>
                        <p className="text-xs text-muted-foreground mt-1 mb-0">
                            Quản lý và giám sát hạn mức chi tiêu thuộc các nhóm của bạn
                        </p>
                    </div>
                </div>

                <Button
                    type="primary"
                    icon={<PlusOutlined />}
                    size="large"
                    onClick={() => {
                        setSelectedBudget(null);
                        setModalMode('create');
                        setIsModalOpen(true);
                    }}
                    className="bg-primary-container text-on-primary-container font-semibold rounded-xl border-0 shadow-sm hover:opacity-90 active:scale-[.98] transition-all"
                >
                    Thêm ngân sách nhóm
                </Button>
            </div>

            {/* Hint Notice */}
            <div className="bg-surface-container-low border border-outline-variant/40 rounded-xl p-3.5 flex items-center gap-2 text-xs text-on-surface-variant">
                <AlertCircle className="w-4 h-4 text-primary shrink-0" />
                <span>
                    💡 <strong>Quy tắc ngân sách nhóm:</strong> Mọi thành viên trong nhóm đều có thể tạo và chỉnh sửa ngân sách. Chỉ <strong>Trưởng nhóm</strong> và <strong>Quản trị viên</strong> mới có quyền xóa ngân sách.
                </span>
            </div>

            {/* Filter Card */}
            <div className="bg-card p-4 rounded-xl shadow-sm border border-border flex flex-wrap items-center gap-3">
                <Select
                    value={selectedGroupId || undefined}
                    onChange={(val) => {
                        setSelectedGroupId(val || '');
                        setPage(1);
                    }}
                    allowClear
                    className="w-full sm:w-56"
                    options={[
                        { label: 'Tất cả nhóm của tôi', value: '' },
                        ...groupsList.map((g: any) => ({
                            label: g.name,
                            value: g.id,
                        })),
                    ]}
                />

                <Input
                    prefix={<SearchOutlined className="text-muted-foreground" />}
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    allowClear
                    className="w-full sm:w-60"
                />

                <Select
                    value={periodFilter || undefined}
                    onChange={(val) => {
                        setPeriodFilter(val || '');
                        setPage(1);
                    }}
                    allowClear
                    className="w-36"
                    options={[
                        { value: '', label: 'Tất cả chu kỳ' },
                        { value: 'weekly', label: 'Hàng tuần' },
                        { value: 'monthly', label: 'Hàng tháng' },
                        { value: 'quarterly', label: 'Hàng quý' },
                        { value: 'yearly', label: 'Hàng năm' },
                        { value: 'custom', label: 'Tùy chỉnh' },
                    ]}
                />

                <Select
                    value={scopeFilter || undefined}
                    onChange={(val) => {
                        setScopeFilter(val || '');
                        setPage(1);
                    }}
                    allowClear
                    className="w-36"
                    options={[
                        { value: '', label: 'Tất cả phạm vi' },
                        { value: 'all', label: 'Toàn bộ' },
                        { value: 'categories', label: 'Danh mục' },
                    ]}
                />

                <Select
                    value={statusFilter || undefined}
                    onChange={(val) => {
                        setStatusFilter(val || '');
                        setPage(1);
                    }}
                    allowClear
                    className="w-32"
                    options={[
                        { value: '', label: 'Tất cả' },
                        { value: 'active', label: 'Hoạt động' },
                        { value: 'inactive', label: 'Tạm ngưng' },
                    ]}
                />

                <Button onClick={handleReset} icon={<UndoOutlined className="w-4 h-4" />}>
                    Làm mới
                </Button>
            </div>

            {/* Table */}
            <div className="bg-card p-4 rounded-xl shadow-sm border border-border">
                <div className="flex items-center justify-between mb-4">
                    <h2 className="font-semibold text-foreground text-base m-0">Danh sách dữ liệu</h2>
                    <span className="text-xs text-muted-foreground">
                        Tổng cộng: <strong className="text-foreground">{totalCount}</strong> ngân sách
                    </span>
                </div>
                <Table
                    columns={columns}
                    dataSource={rawList}
                    rowKey="id"
                    loading={isLoading || isFetching}
                    pagination={{
                        current: page,
                        pageSize: limit,
                        total: totalCount,
                        showSizeChanger: true,
                        pageSizeOptions: ['10', '20', '50'],
                        onChange: (p, l) => {
                            setPage(p);
                            setLimit(l);
                        },
                        showTotal: (total, range) => `Hiển thị ${range[0]}-${range[1]} / tổng số ${total} ngân sách`,
                    }}
                    className="rounded-xl overflow-hidden"
                />
            </div>

            {/* Modal */}
            <BudgetModal
                visible={isModalOpen}
                mode={modalMode}
                ownerType="group"
                groupId={selectedGroupId || (groupsList[0]?.id)}
                initialData={selectedBudget}
                onClose={() => {
                    setIsModalOpen(false);
                    setSelectedBudget(null);
                }}
                onViewTransactions={(b) => {
                    setSelectedBudgetForTransactions(b);
                    setIsTransactionsModalVisible(true);
                }}
            />

            {/* Budget Transactions Modal */}
            <BudgetTransactionsModal
                visible={isTransactionsModalVisible}
                budget={selectedBudgetForTransactions}
                onClose={() => {
                    setIsTransactionsModalVisible(false);
                    setSelectedBudgetForTransactions(null);
                }}
            />
        </div>
    );
}
