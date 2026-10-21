"use client";

import React, { useState, useMemo } from 'react';
import { Table, Button, Input, Select, Tag, Tooltip, App, Modal, Switch, Dropdown } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import type { MenuProps } from 'antd';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import dayjs from 'dayjs';
import { 
    Lightbulb, 
    ArrowRight, 
    Search, 
    SlidersHorizontal, 
    Plus, 
    Pencil, 
    Trash2, 
    ChevronLeft, 
    ChevronRight,
    Eye,
    Wallet,
    MoreHorizontal,
    PiggyBank
} from 'lucide-react';

import { apiService } from '@/lib/api';
import { useAuth } from '@/components/provider/AuthProvider';
import BudgetModal from '@/app/(main)/budget/components/BudgetModal';
import BudgetTransactionsModal from '@/app/(main)/budget/components/BudgetTransactionsModal';

interface BudgetsTabProps {
    groupId: string;
}

export default function BudgetsTab({ groupId }: BudgetsTabProps) {
    const { token, user } = useAuth();
    const { message } = App.useApp();
    const queryClient = useQueryClient();

    // Filter states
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
    const [isGuideOpen, setIsGuideOpen] = useState(false);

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

    // Query members to detect role of current user
    const { data: membersData } = useQuery({
        queryKey: ['groupMembers', groupId],
        queryFn: () => apiService.getGroupMembers(token!, groupId, 1, 100),
        enabled: !!token && !!groupId,
    });

    const isOwnerOrAdmin = useMemo(() => {
        const list = membersData?.data?.items || (Array.isArray(membersData?.data) ? membersData.data : membersData?.items || membersData?.data?.data || []);
        if (!list.length || !user) return false;
        const currentMember = list.find(
            (m: any) => m.user_id === user.id || m.user_email === user.email
        );
        return currentMember?.role === 'owner' || currentMember?.role === 'admin';
    }, [membersData, user]);

    // Fetch budgets for this group
    const { data: budgetData, isLoading, isFetching } = useQuery({
        queryKey: ['groupBudgets', groupId, page, limit, debouncedSearch, periodFilter, scopeFilter, statusFilter, token],
        queryFn: () =>
            apiService.getAllBudgets(token!, {
                owner_type: 'group',
                group_id: groupId,
                page,
                limit,
                search: debouncedSearch || undefined,
                period_type: periodFilter || undefined,
                scope_type: scopeFilter || undefined,
                status: statusFilter || undefined,
            }),
        enabled: !!token && !!groupId,
        placeholderData: (previousData) => previousData,
    });

    // Delete mutation
    const deleteMutation = useMutation({
        mutationFn: (id: string) => apiService.deleteBudget(token!, id),
        onSuccess: () => {
            message.success('Đã xóa ngân sách nhóm');
            queryClient.invalidateQueries({ queryKey: ['groupBudgets', groupId] });
        },
        onError: (err: any) => {
            message.error(err?.message || 'Có lỗi xảy ra khi xóa ngân sách');
        },
    });

    const handleDelete = (record: any) => {
        Modal.confirm({
            title: 'Xóa ngân sách nhóm',
            content: `Bạn có chắc chắn muốn xóa ngân sách "${record.name}" (${record.code})?`,
            okText: 'Xóa',
            cancelText: 'Hủy',
            okButtonProps: { danger: true },
            onOk: () => deleteMutation.mutate(record.id),
        });
    };

    const formatCurrency = (val: number) => {
        return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(val);
    };

    const getPeriodLabel = (type: string) => {
        switch (type) {
            case 'weekly':
                return <span className="bg-blue-50 text-blue-600 font-medium text-xs px-2 py-0.5 rounded-md whitespace-nowrap">Hàng tuần</span>;
            case 'monthly':
                return <span className="bg-cyan-50 text-cyan-600 font-medium text-xs px-2 py-0.5 rounded-md whitespace-nowrap">Hàng tháng</span>;
            case 'quarterly':
                return <span className="bg-purple-50 text-purple-600 font-medium text-xs px-2 py-0.5 rounded-md whitespace-nowrap">Hàng quý</span>;
            case 'yearly':
                return <span className="bg-amber-50 text-amber-600 font-medium text-xs px-2 py-0.5 rounded-md whitespace-nowrap">Hàng năm</span>;
            case 'custom':
                return <span className="bg-slate-100 text-slate-600 font-medium text-xs px-2 py-0.5 rounded-md whitespace-nowrap">Tùy chỉnh</span>;
            default:
                return <span className="bg-slate-100 text-slate-600 font-medium text-xs px-2 py-0.5 rounded-md whitespace-nowrap">{type}</span>;
        }
    };

    const getActionMenu = (record: any): MenuProps['items'] => [
        {
            key: 'transactions',
            icon: <Wallet className="w-4 h-4 text-primary" />,
            label: <span className="font-semibold text-primary">Xem giao dịch</span>,
            onClick: () => {
                setSelectedBudgetForTransactions(record);
                setIsTransactionsModalVisible(true);
            },
        },
        {
            key: 'view',
            icon: <Eye className="w-4 h-4 text-slate-500" />,
            label: 'Xem chi tiết',
            onClick: () => {
                setSelectedBudget(record);
                setModalMode('view');
                setIsModalOpen(true);
            },
        },
        {
            key: 'edit',
            icon: <Pencil className="w-4 h-4 text-slate-500" />,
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
            icon: <Trash2 className="w-4 h-4" />,
            label: 'Xóa ngân sách',
            danger: true,
            disabled: !isOwnerOrAdmin,
            onClick: () => handleDelete(record),
        },
    ];

    const columns: ColumnsType<any> = [
        {
            title: 'STT',
            key: 'stt',
            render: (_: any, __: any, index: number) => (
                <span className="text-slate-600 font-medium text-xs md:text-sm">
                    {(page - 1) * limit + index + 1}
                </span>
            ),
            width: 60,
            align: 'center' as const,
        },
        {
            title: 'MÃ NGÂN SÁCH',
            dataIndex: 'code',
            key: 'code',
            width: 140,
            render: (code: string) => (
                <span className="font-mono text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200 px-2.5 py-1 rounded-md inline-block">
                    {code}
                </span>
            ),
        },
        {
            title: 'TÊN NGÂN SÁCH',
            dataIndex: 'name',
            key: 'name',
            render: (_: any, record: any) => (
                <div className="flex items-center gap-2.5">
                    {record.icon ? (
                        <span className="text-lg">{record.icon}</span>
                    ) : (
                        <div className="w-7 h-7 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center text-xs flex-shrink-0">
                            <PiggyBank className="w-4 h-4" />
                        </div>
                    )}
                    <div>
                        <div className="font-bold text-slate-900 text-sm">{record.name}</div>
                        {record.description && (
                            <div className="text-xs text-slate-400 line-clamp-1 max-w-[200px]">
                                {record.description}
                            </div>
                        )}
                    </div>
                </div>
            ),
        },
        {
            title: 'MÔ TẢ',
            dataIndex: 'description',
            key: 'description',
            render: (description: string) => <span className="text-slate-500 text-xs">{description || '—'}</span>,
        },
        {
            title: 'CHU KỲ & HIỆU LỰC',
            key: 'period',
            width: 170,
            render: (_: any, record: any) => (
                <div className="flex flex-col gap-1">
                    <div>{getPeriodLabel(record.period_type)}</div>
                    <span className="text-[11px] font-mono text-slate-400">
                        {record.start_date ? dayjs(record.start_date).format('DD/MM/YY') : '—'} -{' '}
                        {record.end_date ? dayjs(record.end_date).format('DD/MM/YY') : '—'}
                    </span>
                </div>
            ),
        },
        {
            title: 'PHẠM VI',
            key: 'scope',
            render: (_: any, record: any) => {
                if (record.scope_type === 'all') {
                    return <Tag color="processing">Toàn bộ chi tiêu nhóm</Tag>;
                }
                const cats = record.categories || [];
                if (cats.length === 0) return <span className="text-slate-400 text-xs">—</span>;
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
            title: 'HẠN MỨC',
            dataIndex: 'amount_limit',
            key: 'amount_limit',
            align: 'right' as const,
            width: 150,
            render: (amount: number) => (
                <span className="font-mono font-bold text-slate-900 text-sm">
                    {formatCurrency(amount)}
                </span>
            ),
        },
        {
            title: 'TRẠNG THÁI',
            dataIndex: 'status',
            key: 'status',
            align: 'center' as const,
            width: 90,
            render: (status: string) => <Switch checked={status === 'active'} disabled size="small" />,
        },
        {
            title: 'NGƯỜI TẠO',
            key: 'creator',
            render: (_: any, record: any) => {
                const creatorName = record.creator_name || '—';
                return (
                    <span className="font-semibold text-slate-800 text-xs md:text-sm">
                        {creatorName}
                    </span>
                );
            },
        },
        {
            title: 'NGÀY TẠO',
            dataIndex: 'created_at',
            key: 'created_at',
            render: (date: string) => (
                <span className="text-xs text-slate-500 font-mono">
                    {date ? dayjs(date).format('DD/MM/YYYY HH:mm') : '—'}
                </span>
            ),
        },
        {
            title: 'THAO TÁC',
            key: 'action',
            width: 90,
            align: 'center' as const,
            render: (_: any, record: any) => (
                <div className="flex items-center justify-center gap-1">
                    <Tooltip title="Xem giao dịch">
                        <Button
                            type="text"
                            size="small"
                            icon={<Wallet className="w-4 h-4 text-emerald-600" />}
                            onClick={() => {
                                setSelectedBudgetForTransactions(record);
                                setIsTransactionsModalVisible(true);
                            }}
                            className="!p-1.5 !w-8 !h-8 text-slate-400 hover:!text-emerald-600 hover:!bg-emerald-50 !rounded-lg"
                        />
                    </Tooltip>
                    <Dropdown menu={{ items: getActionMenu(record) }} trigger={['click']} placement="bottomRight">
                        <Button type="text" size="small" icon={<MoreHorizontal className="w-4 h-4 text-slate-500" />} className="!p-1.5 !w-8 !h-8 !rounded-lg" />
                    </Dropdown>
                </div>
            ),
        },
    ];

    const rawList = Array.isArray(budgetData?.data)
        ? budgetData.data
        : budgetData?.data?.items || budgetData?.items || budgetData?.data?.data || [];
    const totalCount = budgetData?.data?.total || budgetData?.total || rawList.length || 0;

    // Pagination calculations
    const fromCount = totalCount === 0 ? 0 : (page - 1) * limit + 1;
    const toCount = Math.min(page * limit, totalCount);
    const totalPages = Math.ceil(totalCount / limit) || 1;

    return (
        <div className="space-y-4">
            {/* Top Green Banner */}
            <div className="rounded-2xl bg-[#F0FDF4] border border-[#DCFCE7] p-4 sm:p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-xs">
                <div className="flex items-start gap-3.5">
                    <div className="w-9 h-9 rounded-full bg-emerald-100/90 text-emerald-600 flex items-center justify-center flex-shrink-0 mt-0.5">
                        <Lightbulb className="w-5 h-5 text-emerald-600" />
                    </div>
                    <div>
                        <div className="flex items-center gap-2.5 flex-wrap">
                            <h3 className="font-bold text-slate-900 text-sm md:text-base">
                                Quy tắc ngân sách nhóm
                            </h3>
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 border border-emerald-200/80">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
                                Phân quyền thành viên
                            </span>
                        </div>
                        <p className="text-xs md:text-sm text-slate-600 mt-1 leading-relaxed">
                            Mọi thành viên đều có thể tạo và theo dõi ngân sách nhóm. Riêng thao tác <strong>xóa</strong> yêu cầu quyền <strong>Trưởng nhóm</strong> hoặc <strong>Quản trị viên</strong>. Ngân sách giúp kiểm soát chi tiêu theo chu kỳ và định mức.
                        </p>
                    </div>
                </div>
                <Button
                    type="link"
                    onClick={() => setIsGuideOpen(true)}
                    className="!p-0 !h-auto text-xs md:text-sm font-semibold !text-emerald-700 hover:!text-emerald-800 hover:underline whitespace-nowrap self-start md:self-center cursor-pointer flex items-center gap-1"
                >
                    Xem tài liệu hướng dẫn
                    <ArrowRight className="w-4 h-4 ml-0.5" />
                </Button>
            </div>

            {/* Header controls & Filter Toolbar */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-3 sm:p-3.5 shadow-xs flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-3 flex-1">
                    {/* Search input with ⌘K */}
                    <Input
                        prefix={<Search className="w-4 h-4 text-slate-400 mr-1" />}
                        suffix={
                            <span className="text-[11px] font-mono font-medium text-slate-400 bg-slate-100 px-1.5 py-0.5 rounded pointer-events-none">
                                ⌘K
                            </span>
                        }
                        placeholder="Tìm kiếm theo mã, tên ngân sách..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        allowClear
                        className="flex-1 min-w-[220px] max-w-sm !h-10"
                    />

                    {/* Period Filter */}
                    <Select
                        value={periodFilter}
                        onChange={(val) => {
                            setPeriodFilter(val);
                            setPage(1);
                        }}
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

                    {/* Scope Filter */}
                    <Select
                        value={scopeFilter}
                        onChange={(val) => {
                            setScopeFilter(val);
                            setPage(1);
                        }}
                        className="w-36"
                        options={[
                            { value: '', label: 'Tất cả phạm vi' },
                            { value: 'all', label: 'Toàn bộ chi tiêu' },
                            { value: 'categories', label: 'Danh mục' },
                        ]}
                    />

                    {/* Status Filter */}
                    <Select
                        value={statusFilter}
                        onChange={(val) => {
                            setStatusFilter(val);
                            setPage(1);
                        }}
                        className="w-36"
                        options={[
                            { value: '', label: 'Tất cả trạng thái' },
                            { value: 'active', label: 'Hoạt động' },
                            { value: 'inactive', label: 'Tạm ngưng' },
                        ]}
                    />
                </div>

                <div className="flex items-center gap-2.5 justify-end">
                    <Button
                        onClick={() => {
                            setStatusFilter('');
                            setPeriodFilter('');
                            setScopeFilter('');
                            setSearch('');
                        }}
                        icon={<SlidersHorizontal className="w-4 h-4" />}
                        className="!p-2.5 !w-10 !h-10 border-slate-200 text-slate-500 hover:text-slate-800 hover:bg-slate-50 transition-colors cursor-pointer flex items-center justify-center"
                        title="Đặt lại bộ lọc"
                    />

                    <Button
                        type="primary"
                        icon={<Plus className="w-4 h-4 stroke-[2.5]" />}
                        onClick={() => {
                            setSelectedBudget(null);
                            setModalMode('create');
                            setIsModalOpen(true);
                        }}
                        className="!bg-primary-container hover:!bg-primary-hover !text-on-primary-container font-semibold px-4 !h-10 text-sm flex items-center gap-2 shadow-xs active:scale-[.98] transition-all whitespace-nowrap cursor-pointer border-none"
                    >
                        <span>Thêm ngân sách</span>
                    </Button>
                </div>
            </div>

            {/* Table Container */}
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">               
                    <Table
                        columns={columns}
                        dataSource={rawList}
                        rowKey="id"
                        scroll={{x: 'max-content'}}
                        loading={isLoading || isFetching}
                        pagination={false}
                        className="custom-budget-table"
                    />

                {/* Custom Footer / Pagination */}
                <div className="p-4 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs sm:text-sm text-slate-500">
                    <div>
                        Hiển thị <strong className="text-slate-800 font-semibold">{fromCount} - {toCount}</strong> trong tổng số <strong className="text-slate-800 font-semibold">{totalCount}</strong> ngân sách
                    </div>

                    <div className="flex items-center gap-4">
                        <div className="flex items-center gap-2">
                            <span>Hiển thị:</span>
                            <Select
                                value={limit}
                                onChange={(l) => {
                                    setLimit(l);
                                    setPage(1);
                                }}
                                size="small"
                                className="w-28"
                                options={[
                                    { label: '5 / trang', value: 5 },
                                    { label: '10 / trang', value: 10 },
                                    { label: '20 / trang', value: 20 },
                                    { label: '50 / trang', value: 50 },
                                ]}
                            />
                        </div>

                        {/* Page Numbers */}
                        <div className="flex items-center gap-1">
                            <Button
                                size="small"
                                icon={<ChevronLeft className="w-4 h-4" />}
                                onClick={() => setPage((p) => Math.max(1, p - 1))}
                                disabled={page <= 1}
                                className="!w-8 !h-8 !rounded-lg border-slate-200 flex items-center justify-center text-slate-500 hover:bg-slate-50 disabled:opacity-30 disabled:cursor-not-allowed transition-colors !p-0"
                            />

                            {Array.from({ length: totalPages }, (_, i) => i + 1).slice(
                                Math.max(0, page - 3),
                                Math.min(totalPages, page + 2)
                            ).map((pageNum) => (
                                <Button
                                    key={pageNum}
                                    size="small"
                                    onClick={() => setPage(pageNum)}
                                    className={`!w-8 !h-8 !rounded-lg text-xs font-semibold transition-colors !p-0 ${
                                        page === pageNum
                                            ? '!bg-emerald-50 !text-emerald-600 !border-emerald-500'
                                            : 'border-transparent text-slate-600 hover:bg-slate-100'
                                    }`}
                                >
                                    {pageNum}
                                </Button>
                            ))}

                            <Button
                                size="small"
                                icon={<ChevronRight className="w-4 h-4" />}
                                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                                disabled={page >= totalPages}
                                className="!w-8 !h-8 !rounded-lg border-slate-200 flex items-center justify-center text-slate-500 hover:bg-slate-50 disabled:opacity-30 disabled:cursor-not-allowed transition-colors !p-0"
                            />
                        </div>
                    </div>
                </div>
            </div>

            {/* Modal */}
            <BudgetModal
                visible={isModalOpen}
                mode={modalMode}
                ownerType="group"
                groupId={groupId}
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

            {/* Documentation / Guide Modal */}
            <Modal
                title={
                    <div className="flex items-center gap-2 text-slate-900 font-bold">
                        <Lightbulb className="w-5 h-5 text-emerald-600" />
                        <span>Hướng dẫn & Quy tắc ngân sách nhóm</span>
                    </div>
                }
                open={isGuideOpen}
                onCancel={() => setIsGuideOpen(false)}
                footer={null}
                centered
            >
                <div className="space-y-3 pt-2 text-sm text-slate-600 leading-relaxed">
                    <div className="p-3 bg-emerald-50/70 border border-emerald-100 rounded-xl">
                        <h4 className="font-semibold text-emerald-900 mb-1">1. Quản lý hạn mức</h4>
                        <p className="text-xs text-emerald-800">
                            Ngân sách giúp thiết lập trần chi tiêu cho toàn bộ nhóm hoặc theo từng danh mục cụ thể trong một chu kỳ xác định (tuần, tháng, quý, năm).
                        </p>
                    </div>
                    <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
                        <h4 className="font-semibold text-slate-900 mb-1">2. Cảnh báo vượt mức</h4>
                        <p className="text-xs text-slate-600">
                            Hệ thống sẽ gửi cảnh báo tự động khi tổng chi tiêu nhóm chạm ngưỡng phần trăm định trước (mặc định 80%).
                        </p>
                    </div>
                    <div className="p-3 bg-rose-50/70 border border-rose-100 rounded-xl">
                        <h4 className="font-semibold text-rose-900 mb-1">3. Thao tác xóa</h4>
                        <p className="text-xs text-rose-800">
                            Chỉ <strong>Trưởng nhóm</strong> hoặc <strong>Quản trị viên</strong> mới có quyền xóa ngân sách để đảm bảo tính ổn định trong kế hoạch tài chính nhóm.
                        </p>
                    </div>
                </div>
            </Modal>
        </div>
    );
}
