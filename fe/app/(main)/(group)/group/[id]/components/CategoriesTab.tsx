"use client";

import React, { useState, useMemo } from 'react';
import { Table, Button, Input, Select, Tooltip, App, Modal } from 'antd';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiService } from '@/lib/api';
import { useAuth } from '@/components/provider/AuthProvider';
import CategoryModal from './CategoryModal';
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
    HelpCircle,
    Utensils,
    Building2,
    PartyPopper,
    Coins,
    Tag as TagIcon
} from 'lucide-react';

interface CategoriesTabProps {
    groupId: string;
}

export default function CategoriesTab({ groupId }: CategoriesTabProps) {
    const { token, user } = useAuth();
    const { message } = App.useApp();
    const queryClient = useQueryClient();

    // Filter states
    const [search, setSearch] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState<string>('');
    const [typeFilter, setTypeFilter] = useState<string>('');
    const [page, setPage] = useState(1);
    const [limit, setLimit] = useState(10);

    // Modal states
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [modalMode, setModalMode] = useState<'create' | 'edit' | 'view'>('create');
    const [selectedCategory, setSelectedCategory] = useState<any>(null);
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

    // Query categories for this group
    const { data: categoriesData, isLoading } = useQuery({
        queryKey: ['groupCategories', groupId, page, limit, debouncedSearch, statusFilter],
        queryFn: () =>
            apiService.getAllCategories(token!, {
                group_id: groupId,
                page,
                limit,
                search: debouncedSearch || undefined,
                status: statusFilter || undefined,
            }),
        enabled: !!token && !!groupId,
    });

    // Delete mutation
    const deleteMutation = useMutation({
        mutationFn: (id: string) => apiService.deleteCategory(token!, id),
        onSuccess: () => {
            message.success('Đã xóa danh mục');
            queryClient.invalidateQueries({ queryKey: ['groupCategories', groupId] });
        },
        onError: (err: any) => {
            message.error(err?.message || 'Có lỗi xảy ra khi xóa danh mục');
        }
    });

    const handleDelete = (category: any) => {
        Modal.confirm({
            title: 'Xóa danh mục',
            content: `Bạn có chắc chắn muốn xóa danh mục "${category.name}" (${category.code})?`,
            okText: 'Xóa',
            cancelText: 'Hủy',
            okButtonProps: { danger: true },
            onOk: () => deleteMutation.mutate(category.id),
        });
    };

    const rawList: any[] = categoriesData?.data?.items || (Array.isArray(categoriesData?.data) ? categoriesData.data : categoriesData?.items || categoriesData?.data?.data || []);
    
    // Filter by type if chosen
    const filteredList = useMemo(() => {
        if (!typeFilter) return rawList;
        return rawList.filter((item: any) => {
            const isIncome = item.type === 'income' || 
                item.code?.toUpperCase().startsWith('INC') || 
                item.name?.toLowerCase().includes('thu') || 
                item.name?.toLowerCase().includes('đóng quỹ');
            if (typeFilter === 'income') return isIncome;
            if (typeFilter === 'expense') return !isIncome;
            return true;
        });
    }, [rawList, typeFilter]);

    const totalCount = categoriesData?.data?.total || categoriesData?.total || categoriesData?.data?.total_count || rawList.length || 0;

    // Helper: Determine category code badge style
    const renderCodeBadge = (code: string, isIncome: boolean) => {
        if (isIncome || code?.toUpperCase().startsWith('INC')) {
            return (
                <span className="font-mono text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200/70 px-2.5 py-1 rounded-md inline-block">
                    {code}
                </span>
            );
        }
        if (code?.toUpperCase().startsWith('CAT')) {
            return (
                <span className="font-mono text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/70 px-2.5 py-1 rounded-md inline-block">
                    {code}
                </span>
            );
        }
        return (
            <span className="font-mono text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200 px-2.5 py-1 rounded-md inline-block">
                {code}
            </span>
        );
    };

    const columns = [
        {
            title: 'STT',
            key: 'stt',
            width: 60,
            align: 'center' as const,
            render: (_: any, __: any, index: number) => (
                <span className="text-slate-600 font-medium text-xs md:text-sm">
                    {(page - 1) * limit + index + 1}
                </span>
            ),
        },
        {
            title: 'MÃ DANH MỤC',
            dataIndex: 'code',
            key: 'code',
            render: (code: string, record: any) => {
                const isIncome = record.type === 'income' || 
                    record.code?.toUpperCase().startsWith('INC') || 
                    record.name?.toLowerCase().includes('thu') || 
                    record.name?.toLowerCase().includes('đóng quỹ');
                return renderCodeBadge(code, isIncome);
            },
        },
        {
            title: 'TÊN DANH MỤC',
            dataIndex: 'name',
            key: 'name',
            render: (name: string, record: any) => (
                <div className="flex items-center gap-3">
                    <span className="font-bold text-slate-900 text-sm">{name}</span>
                </div>
            ),
        },
        {
            title: 'TRẠNG THÁI',
            dataIndex: 'status',
            key: 'status',
            width: 120,
            render: (status: string) => {
                const isActive = status === 'active';
                return isActive ? (
                    <span className="inline-flex items-center gap-1.5 bg-emerald-50/80 text-emerald-700 border border-emerald-200/80 rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                        Hoạt động
                    </span>
                ) : (
                    <span className="inline-flex items-center gap-1.5 bg-slate-50 text-slate-600 border border-slate-200 rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap">
                        <span className="w-1.5 h-1.5 rounded-full bg-slate-400"></span>
                        Tạm ngưng
                    </span>
                );
            },
        },
        {
            title: 'MÔ TẢ',
            dataIndex: 'description',
            key: 'description',
            render: (desc: string) => (
                <span className="text-slate-600 text-xs md:text-sm line-clamp-2 max-w-xs leading-relaxed">
                    {desc || '—'}
                </span>
            ),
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
                    <Tooltip title="Chỉnh sửa danh mục">
                        <Button
                            type="text"
                            icon={<Pencil className="w-4 h-4 stroke-[2]" />}
                            onClick={() => {
                                setSelectedCategory(record);
                                setModalMode('edit');
                                setIsModalOpen(true);
                            }}
                            className="!p-1.5 !w-8 !h-8 text-slate-400 hover:!text-emerald-600 hover:!bg-emerald-50 !rounded-lg transition-colors cursor-pointer"
                        />
                    </Tooltip>

                    {isGroupOwner ? (
                        <Tooltip title="Xóa danh mục (chỉ Trưởng nhóm)">
                            <Button
                                type="text"
                                danger
                                icon={<Trash2 className="w-4 h-4 stroke-[2]" />}
                                onClick={() => handleDelete(record)}
                                className="!p-1.5 !w-8 !h-8 text-slate-400 hover:!text-rose-600 hover:!bg-rose-50 !rounded-lg transition-colors cursor-pointer"
                            />
                        </Tooltip>
                    ) : (
                        <Tooltip title="Chỉ trưởng nhóm mới có quyền xóa danh mục nhóm">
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
                                Quy tắc danh mục nhóm
                            </h3>
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 border border-emerald-200/80">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
                                Phân quyền thành viên
                            </span>
                        </div>
                        <p className="text-xs md:text-sm text-slate-600 mt-1 leading-relaxed">
                            Mọi thành viên đều có quyền <strong>tạo</strong> và <strong>chỉnh sửa</strong> danh mục. Riêng thao tác <strong>xóa</strong> yêu cầu quyền <strong>Trưởng nhóm</strong>. Lưu ý: Mã danh mục không thể thay đổi sau khi tạo để bảo toàn tính toàn vẹn dữ liệu kế toán.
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

            {/* Filter & Action Toolbar */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-3 sm:p-3.5 shadow-xs flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-3 flex-1">
                    {/* Search input with ⌘K shortcut */}
                    <Input
                        prefix={<Search className="w-4 h-4 text-slate-400 mr-1" />}
                        suffix={
                            <span className="text-[11px] font-mono font-medium text-slate-400 bg-slate-100 px-1.5 py-0.5 rounded pointer-events-none">
                                ⌘K
                            </span>
                        }
                        placeholder="Tìm kiếm theo mã, tên hoặc mô tả..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        allowClear
                        className="flex-1 min-w-[240px] max-w-md !h-10"
                    />

                    {/* Status Select */}
                    <Select
                        value={statusFilter}
                        onChange={(val) => {
                            setStatusFilter(val);
                            setPage(1);
                        }}
                        className="w-44"
                        options={[
                            { label: 'Tất cả trạng thái', value: '' },
                            { label: 'Đang hoạt động', value: 'active' },
                            { label: 'Tạm ngưng', value: 'inactive' },
                        ]}
                    />
                </div>

                <div className="flex items-center gap-2.5 justify-end">
                    <Button
                        onClick={() => {
                            setStatusFilter('');
                            setTypeFilter('');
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
                            setSelectedCategory(null);
                            setModalMode('create');
                            setIsModalOpen(true);
                        }}
                        className="!bg-primary-container hover:!bg-primary-hover !text-on-primary-container font-semibold px-4 !h-10 text-sm flex items-center gap-2 shadow-xs active:scale-[.98] transition-all whitespace-nowrap cursor-pointer border-none"
                    >
                        <span>Thêm danh mục</span>
                    </Button>
                </div>
            </div>

            {/* Table Container */}
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
               
                    <Table
                        columns={columns}
                        dataSource={filteredList}
                        rowKey="id"
                        scroll={{x: 'max-content'}}
                        loading={isLoading}
                        pagination={false}
                        className="custom-category-table"
                    />
                

                {/* Custom Footer / Pagination */}
                <div className="p-4 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs sm:text-sm text-slate-500">
                    <div>
                        Hiển thị <strong className="text-slate-800 font-semibold">{fromCount} - {toCount}</strong> trong tổng số <strong className="text-slate-800 font-semibold">{totalCount}</strong> danh mục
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

            {/* Category Modal */}
            <CategoryModal
                visible={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                mode={modalMode}
                initialData={selectedCategory}
                defaultOwnerType="group"
                groupId={groupId}
            />

            {/* Documentation / Guide Modal */}
            <Modal
                title={
                    <div className="flex items-center gap-2 text-slate-900 font-bold">
                        <Lightbulb className="w-5 h-5 text-emerald-600" />
                        <span>Hướng dẫn & Quy tắc danh mục nhóm</span>
                    </div>
                }
                open={isGuideOpen}
                onCancel={() => setIsGuideOpen(false)}
                footer={null}
                centered
            >
                <div className="space-y-3 pt-2 text-sm text-slate-600 leading-relaxed">
                    <div className="p-3 bg-emerald-50/70 border border-emerald-100 rounded-xl">
                        <h4 className="font-semibold text-emerald-900 mb-1">1. Quyền hạn thành viên</h4>
                        <p className="text-xs text-emerald-800">
                            Mọi thành viên đang hoạt động trong nhóm đều có thể tạo mới và chỉnh sửa thông tin tên, mô tả của danh mục.
                        </p>
                    </div>
                    <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
                        <h4 className="font-semibold text-slate-900 mb-1">2. Mã danh mục cố định</h4>
                        <p className="text-xs text-slate-600">
                            Mã danh mục (Code) là khóa định danh duy nhất cho danh mục trong nhóm và không thể chỉnh sửa sau khi khởi tạo nhằm đảm bảo tính toàn vẹn báo cáo tài chính.
                        </p>
                    </div>
                    <div className="p-3 bg-rose-50/70 border border-rose-100 rounded-xl">
                        <h4 className="font-semibold text-rose-900 mb-1">3. Thao tác xóa</h4>
                        <p className="text-xs text-rose-800">
                            Chỉ <strong>Trưởng nhóm (Owner)</strong> mới có quyền xóa danh mục. Khi xóa danh mục, các giao dịch liên quan sẽ không bị mất mà chuyển về trạng thái không phân loại.
                        </p>
                    </div>
                </div>
            </Modal>
        </div>
    );
}

