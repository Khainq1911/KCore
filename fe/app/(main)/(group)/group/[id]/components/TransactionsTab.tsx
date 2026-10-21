"use client";

import React, { useState, useMemo } from 'react';
import { Table, Button, Input, Select, Tooltip, App, Modal } from 'antd';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiService } from '@/lib/api';
import { useAuth } from '@/components/provider/AuthProvider';
import TransactionModal from '@/app/(main)/transaction/components/TransactionModal';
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
    ArrowDownLeft
} from 'lucide-react';

interface TransactionsTabProps {
    groupId: string;
    onOpenDeposit?: () => void;
}

export default function TransactionsTab({ groupId, onOpenDeposit }: TransactionsTabProps) {
    const { token, user } = useAuth();
    const { message } = App.useApp();
    const queryClient = useQueryClient();

    // Filter states
    const [search, setSearch] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');
    const [typeFilter, setTypeFilter] = useState<string>('');
    const [categoryFilter, setCategoryFilter] = useState<string>('');
    const [statusFilter, setStatusFilter] = useState<string>('');
    const [page, setPage] = useState(1);
    const [limit, setLimit] = useState(10);

    // Modal states
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [modalMode, setModalMode] = useState<'create' | 'edit' | 'view'>('create');
    const [selectedTx, setSelectedTx] = useState<any>(null);
    const [isGuideOpen, setIsGuideOpen] = useState(false);

    // Debounce search
    React.useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearch(search);
            setPage(1);
        }, 300);
        return () => clearTimeout(timer);
    }, [search]);

    // Query members to detect if current user is the group owner
    const { data: membersData } = useQuery({
        queryKey: ['groupMembers', groupId],
        queryFn: () => apiService.getGroupMembers(token!, groupId, 1, 100),
        enabled: !!token && !!groupId,
    });

    const isGroupOwner = useMemo(() => {
        const list = membersData?.data?.items || (Array.isArray(membersData?.data) ? membersData.data : membersData?.items || membersData?.data?.data || []);
        if (!list.length || !user) return false;
        const currentMember = list.find(
            (m: any) => m.user_id === user.id || m.user_email === user.email
        );
        return currentMember?.role === 'owner';
    }, [membersData, user]);

    // Fetch categories for this group
    const { data: categoriesData } = useQuery({
        queryKey: ['groupCategoriesForTxTab', groupId, token],
        queryFn: () =>
            apiService.getAllCategories(token!, {
                owner_type: 'group',
                group_id: groupId,
                limit: 100,
            }),
        enabled: !!token && !!groupId,
    });
    const categoriesList = categoriesData?.items || categoriesData?.data?.items || (Array.isArray(categoriesData?.data) ? categoriesData.data : []);

    // Fetch transactions for this group
    const { data: txData, isLoading } = useQuery({
        queryKey: ['groupTransactions', groupId, page, limit, debouncedSearch, typeFilter, categoryFilter, statusFilter, token],
        queryFn: () =>
            apiService.getAllTransactions(token!, {
                owner_type: 'group',
                group_id: groupId,
                page,
                limit,
                search: debouncedSearch || undefined,
                type: typeFilter || undefined,
                category_id: categoryFilter || undefined,
                status: statusFilter || undefined,
            }),
        enabled: !!token && !!groupId,
    });

    // Delete mutation
    const deleteMutation = useMutation({
        mutationFn: (id: string) => apiService.deleteTransaction(token!, id),
        onSuccess: () => {
            message.success('Đã xóa giao dịch');
            queryClient.invalidateQueries({ queryKey: ['groupTransactions', groupId] });
        },
        onError: (err: any) => {
            message.error(err?.message || 'Có lỗi xảy ra khi xóa giao dịch');
        },
    });

    const handleDelete = (record: any) => {
        if (record.status === 'completed') {
            message.warning('Giao dịch đã hoàn thành không thể xóa');
            return;
        }
        Modal.confirm({
            title: 'Xóa giao dịch',
            content: `Bạn có chắc chắn muốn xóa giao dịch "${record.name}" (${record.code})?`,
            okText: 'Xóa',
            cancelText: 'Hủy',
            okButtonProps: { danger: true },
            onOk: () => deleteMutation.mutate(record.id),
        });
    };

    const formatCurrency = (val: number) => {
        return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(val);
    };

    const renderTypeBadge = (type: string) => {
        switch (type) {
            case 'income':
                return <span className="bg-emerald-50 text-emerald-600 font-medium text-xs px-2.5 py-1 rounded-md whitespace-nowrap">Thu nhập</span>;
            case 'expense':
                return <span className="bg-rose-50 text-rose-600 font-medium text-xs px-2.5 py-1 rounded-md whitespace-nowrap">Chi tiêu</span>;
            case 'transfer':
                return <span className="bg-blue-50 text-blue-600 font-medium text-xs px-2.5 py-1 rounded-md whitespace-nowrap">Chuyển khoản</span>;
            case 'refund':
                return <span className="bg-cyan-50 text-cyan-600 font-medium text-xs px-2.5 py-1 rounded-md whitespace-nowrap">Hoàn tiền</span>;
            case 'group_deposit':
                return <span className="bg-purple-50 text-purple-600 font-medium text-xs px-2.5 py-1 rounded-md whitespace-nowrap">Nạp quỹ</span>;
            case 'goal_deposit':
                return <span className="bg-amber-50 text-amber-600 font-medium text-xs px-2.5 py-1 rounded-md whitespace-nowrap">Nạp mục tiêu</span>;
            case 'adjustment':
                return <span className="bg-orange-50 text-orange-600 font-medium text-xs px-2.5 py-1 rounded-md whitespace-nowrap">Điều chỉnh</span>;
            default:
                return <span className="bg-slate-100 text-slate-600 font-medium text-xs px-2.5 py-1 rounded-md whitespace-nowrap">{type}</span>;
        }
    };

    const renderStatusBadge = (status: string) => {
        switch (status) {
            case 'completed':
                return (
                    <span className="inline-flex items-center gap-1.5 bg-emerald-50/80 text-emerald-700 border border-emerald-200/80 rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                        Hoàn thành
                    </span>
                );
            case 'pending':
                return (
                    <span className="inline-flex items-center gap-1.5 bg-amber-50 text-amber-700 border border-amber-200/80 rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap">
                        <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
                        Chờ xử lý
                    </span>
                );
            case 'cancelled':
                return (
                    <span className="inline-flex items-center gap-1.5 bg-rose-50 text-rose-700 border border-rose-200 rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap">
                        <span className="w-1.5 h-1.5 rounded-full bg-rose-500"></span>
                        Đã hủy
                    </span>
                );
            case 'reversed':
                return (
                    <span className="inline-flex items-center gap-1.5 bg-slate-50 text-slate-600 border border-slate-200 rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap">
                        <span className="w-1.5 h-1.5 rounded-full bg-slate-400"></span>
                        Hoàn tác
                    </span>
                );
            default:
                return <span className="text-xs text-slate-500">{status}</span>;
        }
    };

    const columns = [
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
            title: 'MÃ GIAO DỊCH',
            dataIndex: 'code',
            key: 'code',
            render: (code: string) => (
                <span className="font-mono text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200 px-2.5 py-1 rounded-md inline-block">
                    {code}
                </span>
            ),
        },
        {
            title: 'TÊN GIAO DỊCH',
            dataIndex: 'name',
            key: 'name',
            render: (name: string) => <span className="font-bold text-slate-900 text-sm">{name}</span>,
        },
        {
            title: 'MÔ TẢ',
            dataIndex: 'description',
            key: 'description',
            render: (description: string) => <span className="text-slate-500 text-xs">{description || '—'}</span>,
        },
        {
            title: 'LOẠI',
            dataIndex: 'type',
            key: 'type',
            width: 110,
            render: (type: string) => renderTypeBadge(type),
        },
        {
            title: 'DANH MỤC',
            dataIndex: 'category',
            key: 'category',
            render: (cat: any) => (
                <span className="text-slate-700 font-medium text-xs md:text-sm">
                    {cat?.name || '—'}
                </span>
            ),
        },
        {
            title: 'SỐ TIỀN',
            dataIndex: 'amount',
            key: 'amount',
            align: 'right' as const,
            render: (amount: number, record: any) => {
                const isDeposit = record.type === 'group_deposit' || record.type === 'income' || record.type === 'refund';
                const isExpense = record.type === 'expense';
                return (
                    <span
                        className={`font-mono font-bold text-sm ${
                            isDeposit ? 'text-primary' : isExpense ? 'text-destructive' : 'text-slate-900'
                        }`}
                    >
                        {isDeposit ? '+' : isExpense ? '-' : ''}
                        {formatCurrency(amount)}
                    </span>
                );
            },
        },
        {
            title: 'TRẠNG THÁI',
            dataIndex: 'status',
            key: 'status',
            width: 120,
            render: (status: string) => renderStatusBadge(status),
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
                    <Tooltip title="Chỉnh sửa giao dịch">
                        <Button
                            type="text"
                            icon={<Pencil className="w-4 h-4 stroke-[2]" />}
                            onClick={() => {
                                if (record.status === 'completed') return;
                                setSelectedTx(record);
                                setModalMode('edit');
                                setIsModalOpen(true);
                            }}
                            disabled={record.status === 'completed'}
                            title={record.status === 'completed' ? 'Giao dịch đã hoàn thành không thể chỉnh sửa' : undefined}
                            className="!p-1.5 !w-8 !h-8 text-slate-400 hover:!text-emerald-600 hover:!bg-emerald-50 !rounded-lg transition-colors cursor-pointer"
                        />
                    </Tooltip>

                    {isGroupOwner ? (
                        <Tooltip title="Xóa giao dịch (chỉ Trưởng nhóm)">
                            <Button
                                type="text"
                                danger
                                disabled={record.status === 'completed'}
                                icon={<Trash2 className="w-4 h-4 stroke-[2]" />}
                                onClick={() => handleDelete(record)}
                                className="!p-1.5 !w-8 !h-8 text-slate-400 hover:!text-rose-600 hover:!bg-rose-50 !rounded-lg transition-colors cursor-pointer"
                            />
                        </Tooltip>
                    ) : (
                        <Tooltip title="Chỉ trưởng nhóm mới có quyền xóa giao dịch nhóm">
                            <Button
                                type="text"
                                disabled
                                icon={<Trash2 className="w-4 h-4 stroke-[2]" />}
                                className="!p-1.5 !w-8 !h-8 text-slate-300 cursor-not-allowed opacity-40 !rounded-lg"
                            />
                        </Tooltip>
                    )}
                </div>
            ),
        },
    ];

    const rawList = Array.isArray(txData?.data)
        ? txData.data
        : txData?.data?.items || txData?.items || txData?.data?.data || [];
    const totalCount = txData?.data?.total || txData?.total || rawList.length || 0;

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
                                Quy tắc thu chi nhóm
                            </h3>
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 border border-emerald-200/80">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
                                Phân quyền thành viên
                            </span>
                        </div>
                        <p className="text-xs md:text-sm text-slate-600 mt-1 leading-relaxed">
                            Mọi thành viên đều có thể tạo và ghi nhận thu chi nhóm. Riêng thao tác <strong>xóa</strong> yêu cầu quyền <strong>Trưởng nhóm</strong>. Mã giao dịch được sinh tự động để đối soát kế toán chuẩn xác.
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
                        placeholder="Tìm kiếm theo mã, tên giao dịch..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        allowClear
                        className="flex-1 min-w-[220px] max-w-sm !h-10"
                    />

                    {/* Type Filter */}
                    <Select
                        value={typeFilter}
                        onChange={(val) => {
                            setTypeFilter(val);
                            setPage(1);
                        }}
                        className="w-36"
                        options={[
                            { value: '', label: 'Tất cả loại' },
                            { value: 'expense', label: 'Chi tiêu' },
                            { value: 'income', label: 'Thu nhập' },
                            { value: 'transfer', label: 'Chuyển khoản' },
                            { value: 'refund', label: 'Hoàn tiền' },
                            { value: 'group_deposit', label: 'Nạp quỹ nhóm' },
                            { value: 'goal_deposit', label: 'Nạp mục tiêu' },
                            { value: 'adjustment', label: 'Điều chỉnh' },
                        ]}
                    />

                    {/* Category Filter */}
                    <Select
                        value={categoryFilter}
                        onChange={(val) => {
                            setCategoryFilter(val);
                            setPage(1);
                        }}
                        className="w-40"
                        options={[
                            { value: '', label: 'Tất cả danh mục' },
                            ...categoriesList.map((c: any) => ({
                                value: c.id,
                                label: c.name,
                            }))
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
                            { value: 'completed', label: 'Hoàn thành' },
                            { value: 'pending', label: 'Chờ xử lý' },
                            { value: 'cancelled', label: 'Đã hủy' },
                            { value: 'reversed', label: 'Hoàn tác' },
                        ]}
                    />
                </div>

                <div className="flex items-center gap-2.5 justify-end">
                    <Button
                        onClick={() => {
                            setStatusFilter('');
                            setTypeFilter('');
                            setCategoryFilter('');
                            setSearch('');
                        }}
                        icon={<SlidersHorizontal className="w-4 h-4" />}
                        className="!p-2.5 !w-10 !h-10 border-slate-200 text-slate-500 hover:text-slate-800 hover:bg-slate-50 transition-colors cursor-pointer flex items-center justify-center"
                        title="Đặt lại bộ lọc"
                    />

                    {onOpenDeposit && (
                        <Button
                            type="default"
                            icon={<ArrowDownLeft className="w-4 h-4 text-emerald-600" />}
                            onClick={onOpenDeposit}
                            className="font-semibold !h-10 px-3.5 text-slate-700 border-slate-200 hover:!border-emerald-500 hover:!text-emerald-600"
                        >
                            Nạp quỹ nhóm
                        </Button>
                    )}

                    <Button
                        type="primary"
                        icon={<Plus className="w-4 h-4 stroke-[2.5]" />}
                        onClick={() => {
                            setSelectedTx(null);
                            setModalMode('create');
                            setIsModalOpen(true);
                        }}
                        className="!bg-primary-container hover:!bg-primary-hover !text-on-primary-container font-semibold px-4 !h-10 text-sm flex items-center gap-2 shadow-xs active:scale-[.98] transition-all whitespace-nowrap cursor-pointer border-none"
                    >
                        <span>Thêm giao dịch</span>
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
                        loading={isLoading}
                        pagination={false}
                        className="custom-transaction-table"
                    />
                

                {/* Custom Footer / Pagination */}
                <div className="p-4 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs sm:text-sm text-slate-500">
                    <div>
                        Hiển thị <strong className="text-slate-800 font-semibold">{fromCount} - {toCount}</strong> trong tổng số <strong className="text-slate-800 font-semibold">{totalCount}</strong> giao dịch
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
            <TransactionModal
                visible={isModalOpen}
                mode={modalMode}
                ownerType="group"
                groupId={groupId}
                initialData={selectedTx}
                onClose={() => {
                    setIsModalOpen(false);
                    setSelectedTx(null);
                }}
            />

            {/* Documentation / Guide Modal */}
            <Modal
                title={
                    <div className="flex items-center gap-2 text-slate-900 font-bold">
                        <Lightbulb className="w-5 h-5 text-emerald-600" />
                        <span>Hướng dẫn & Quy tắc giao dịch nhóm</span>
                    </div>
                }
                open={isGuideOpen}
                onCancel={() => setIsGuideOpen(false)}
                footer={null}
                centered
            >
                <div className="space-y-3 pt-2 text-sm text-slate-600 leading-relaxed">
                    <div className="p-3 bg-emerald-50/70 border border-emerald-100 rounded-xl">
                        <h4 className="font-semibold text-emerald-900 mb-1">1. Ghi nhận giao dịch</h4>
                        <p className="text-xs text-emerald-800">
                            Mọi thành viên trong nhóm đều có quyền tạo giao dịch thu chi, nạp quỹ hoặc chuyển khoản thuộc phạm vi nhóm.
                        </p>
                    </div>
                    <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
                        <h4 className="font-semibold text-slate-900 mb-1">2. Mã giao dịch đối soát</h4>
                        <p className="text-xs text-slate-600">
                            Mỗi giao dịch phát sinh được hệ thống cấp một mã định danh duy nhất (TX...) để đối soát lịch sử kế toán.
                        </p>
                    </div>
                    <div className="p-3 bg-rose-50/70 border border-rose-100 rounded-xl">
                        <h4 className="font-semibold text-rose-900 mb-1">3. Thao tác xóa</h4>
                        <p className="text-xs text-rose-800">
                            Chỉ <strong>Trưởng nhóm (Owner)</strong> mới có quyền xóa các giao dịch để tránh sai lệch quỹ nhóm.
                        </p>
                    </div>
                </div>
            </Modal>
        </div>
    );
}


