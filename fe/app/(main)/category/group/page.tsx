"use client";

import React, { useState, useMemo } from 'react';
import { Table, Button, Input, Select, Tag, Tooltip, App, Modal } from 'antd';
import { PlusOutlined, SearchOutlined, EditOutlined, DeleteOutlined, TeamOutlined } from '@ant-design/icons';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';

import CategoryModal from '../../(group)/group/[id]/components/CategoryModal';
import dayjs from 'dayjs';
import { apiService } from '@/lib/api';
import { useAuth } from '@/components/provider/AuthProvider';

export default function GroupCategoriesPage() {
    const { token, user } = useAuth();
    const { message } = App.useApp();
    const queryClient = useQueryClient();

    // Filter states
    const [selectedGroupId, setSelectedGroupId] = useState<string>('');
    const [search, setSearch] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');
    const [typeFilter, setTypeFilter] = useState<string>('');
    const [statusFilter, setStatusFilter] = useState<string>('');
    const [page, setPage] = useState(1);
    const [limit, setLimit] = useState(10);

    // Modal states
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [modalMode, setModalMode] = useState<'create' | 'edit' | 'view'>('create');
    const [selectedCategory, setSelectedCategory] = useState<any>(null);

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
        queryKey: ['myGroups'],
        queryFn: () => apiService.getAllGroups(token!, 1, 100),
        enabled: !!token,
    });

    const groupsList = groupsData?.items || groupsData?.data?.items || (Array.isArray(groupsData?.data) ? groupsData.data : (Array.isArray(groupsData) ? groupsData : []));

    // Query categories for groups
    const { data: categoriesData, isLoading } = useQuery({
        queryKey: ['groupCategoriesList', selectedGroupId, page, limit, debouncedSearch, typeFilter, statusFilter],
        queryFn: () =>
            apiService.getAllCategories(token!, {
                owner_type: 'group',
                group_id: selectedGroupId || undefined,
                page,
                limit,
                search: debouncedSearch || undefined,
                type: typeFilter || undefined,
                status: statusFilter || undefined,
            }),
        enabled: !!token,
    });

    // Delete mutation
    const deleteMutation = useMutation({
        mutationFn: (id: string) => apiService.deleteCategory(token!, id),
        onSuccess: () => {
            message.success('Đã xóa danh mục nhóm');
            queryClient.invalidateQueries({ queryKey: ['groupCategoriesList'] });
        },
        onError: (err: any) => {
            message.error(err?.message || 'Có lỗi xảy ra khi xóa danh mục');
        }
    });

    const handleDelete = (category: any) => {
        Modal.confirm({
            title: 'Xóa danh mục nhóm',
            content: `Bạn có chắc chắn muốn xóa danh mục "${category.name}" (${category.code})?`,
            okText: 'Xóa',
            cancelText: 'Hủy',
            okButtonProps: { danger: true },
            onOk: () => deleteMutation.mutate(category.id),
        });
    };

    const columns = [
        {
            title: 'STT',
            key: 'stt',
            render: (_: any, __: any, index: number) => (page - 1) * limit + index + 1,
            width: 60,
            align: 'center' as const,
        },
        {
            title: 'Mã danh mục',
            dataIndex: 'code',
            key: 'code',
            render: (code: string) => (
                <span className="font-mono text-xs font-semibold bg-surface-container px-2 py-1 rounded text-on-surface">
                    {code}
                </span>
            ),
        },
        {
            title: 'Tên danh mục',
            dataIndex: 'name',
            key: 'name',
            render: (name: string) => <span className="font-semibold text-foreground">{name}</span>,
        },
        {
            title: 'Loại',
            dataIndex: 'type',
            key: 'type',
            render: (type: string) => {
                if (type === 'expense') {
                    return <Tag color="error">Chi tiêu</Tag>;
                } else if (type === 'income') {
                    return <Tag color="success">Thu nhập</Tag>;
                }
                return <Tag color="default">{type || 'Khác'}</Tag>;
            },
        },
        {
            title: 'Trạng thái',
            dataIndex: 'status',
            key: 'status',
            render: (status: string) => {
                const color = status === 'active' ? 'green' : 'default';
                const label = status === 'active' ? 'Hoạt động' : 'Tạm ngưng';
                return <Tag color={color}>{label}</Tag>;
            },
        },
        {
            title: 'Mô tả',
            dataIndex: 'description',
            key: 'description',
            render: (desc: string) => <span className="text-muted-foreground text-sm">{desc || '—'}</span>,
        },
        {
            title: 'Ngày tạo',
            dataIndex: 'created_at',
            key: 'created_at',
            render: (date: string) => (date ? dayjs(date).format('DD/MM/YYYY HH:mm') : '—'),
        },
        {
            title: 'Thao tác',
            key: 'action',
            width: 120,
            align: 'center' as const,
            render: (_: any, record: any) => (
                <div className="flex items-center justify-center gap-2">
                    <Tooltip title="Chỉnh sửa danh mục (thành viên được phép)">
                        <Button
                            type="text"
                            icon={<EditOutlined />}
                            onClick={() => {
                                setSelectedCategory(record);
                                setModalMode('edit');
                                setIsModalOpen(true);
                            }}
                            className="text-primary hover:text-primary-container"
                        />
                    </Tooltip>
                    <Tooltip title="Xóa danh mục (chỉ trưởng nhóm)">
                        <Button
                            type="text"
                            danger
                            icon={<DeleteOutlined />}
                            onClick={() => handleDelete(record)}
                        />
                    </Tooltip>
                </div>
            ),
        },
    ];

    const categoriesList = categoriesData?.data?.items || (Array.isArray(categoriesData?.data) ? categoriesData.data : categoriesData?.items || categoriesData?.data?.data || []);
    const totalCount = categoriesData?.data?.total || categoriesData?.total || categoriesData?.data?.total_count || categoriesList.length || 0;

    return (
        <div className="space-y-6 w-full animate-in fade-in zoom-in-95 duration-300">
            {/* Page Header */}
            <div className="bg-card p-4 rounded-xl shadow-sm border border-border flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-surface-container flex items-center justify-center text-primary-container">
                        <TeamOutlined className="text-xl" />
                    </div>
                    <div>
                        <h1 className="font-semibold text-foreground text-xl">Danh mục nhóm</h1>
                        <p className="text-xs text-muted-foreground">Quản lý danh mục thu chi thuộc các nhóm của bạn</p>
                    </div>
                </div>

                <button
                    type="button"
                    onClick={() => {
                        setSelectedCategory(null);
                        setModalMode('create');
                        setIsModalOpen(true);
                    }}
                    className="flex items-center gap-2 bg-primary-container text-on-primary-container px-4 py-2.5 rounded-xl text-sm font-semibold hover:opacity-90 active:scale-[.98] transition-all shadow-sm"
                >
                    <PlusOutlined className="w-4 h-4" />
                    Thêm danh mục nhóm
                </button>
            </div>

            {/* Hint Notice */}
            <div className="bg-surface-container-low border border-outline-variant/40 rounded-xl p-3 text-xs text-on-surface-variant">
                💡 <strong>Quy tắc danh mục nhóm:</strong> Mọi thành viên trong nhóm đều có quyền tạo và cập nhật danh mục. Chỉ <strong>trưởng nhóm</strong> mới có quyền xóa danh mục. Mã danh mục không thể sửa sau khi tạo.
            </div>

            {/* Filter Card */}
            <div className="bg-card p-4 rounded-xl shadow-sm border border-border flex flex-wrap items-center gap-3">
                <Select
                    placeholder="Chọn nhóm"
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
                    placeholder="Tìm kiếm danh mục..."
                    prefix={<SearchOutlined className="text-muted-foreground" />}
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    allowClear
                    className="w-full sm:w-60 rounded-lg"
                />

                <Select
                    placeholder="Loại danh mục"
                    value={typeFilter || undefined}
                    onChange={(val) => {
                        setTypeFilter(val || '');
                        setPage(1);
                    }}
                    allowClear
                    className="w-36"
                    options={[
                        { label: 'Tất cả loại', value: '' },
                        { label: 'Chi tiêu', value: 'expense' },
                        { label: 'Thu nhập', value: 'income' },
                        { label: 'Khác', value: 'other' },
                    ]}
                />

                <Select
                    placeholder="Trạng thái"
                    value={statusFilter || undefined}
                    onChange={(val) => {
                        setStatusFilter(val || '');
                        setPage(1);
                    }}
                    allowClear
                    className="w-36"
                    options={[
                        { label: 'Tất cả trạng thái', value: '' },
                        { label: 'Hoạt động', value: 'active' },
                        { label: 'Tạm ngưng', value: 'inactive' },
                    ]}
                />
            </div>

            {/* Table Card */}
            <div className="bg-card p-4 rounded-xl shadow-sm border border-border">
                <div className="overflow-x-auto">
                    <Table
                        columns={columns}
                        dataSource={categoriesList}
                        rowKey="id"
                        loading={isLoading}
                        pagination={{
                            current: page,
                            pageSize: limit,
                            total: totalCount,
                            showSizeChanger: true,
                            onChange: (p, l) => {
                                setPage(p);
                                setLimit(l);
                            },
                            showTotal: (total) => `Tổng số ${total} danh mục`,
                        }}
                        className="rounded-xl overflow-hidden"
                    />
                </div>
            </div>

            {/* Modal */}
            <CategoryModal
                visible={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                mode={modalMode}
                initialData={selectedCategory}
                defaultOwnerType="group"
                groupId={selectedGroupId || (groupsList[0]?.id)}
                onSuccess={() => queryClient.invalidateQueries({ queryKey: ['groupCategoriesList'] })}
            />
        </div>
    );
}
