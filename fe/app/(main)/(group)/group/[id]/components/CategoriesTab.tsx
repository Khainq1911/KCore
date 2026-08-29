"use client";

import React, { useState, useMemo } from 'react';
import { Table, Button, Input, Select, Tag, Tooltip, App, Modal } from 'antd';
import { PlusOutlined, SearchOutlined, EditOutlined, DeleteOutlined, FolderOutlined, TagsOutlined } from '@ant-design/icons';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiService } from '@/lib/api';
import { useAuth } from '@/components/provider/AuthProvider';
import CategoryModal from './CategoryModal';
import dayjs from 'dayjs';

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
        queryKey: ['groupCategories', groupId, page, limit, debouncedSearch, typeFilter, statusFilter],
        queryFn: () =>
            apiService.getAllCategories(token!, {
                group_id: groupId,
                page,
                limit,
                search: debouncedSearch || undefined,
                type: typeFilter || undefined,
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

                    {isGroupOwner ? (
                        <Tooltip title="Xóa danh mục (chỉ trưởng nhóm)">
                            <Button
                                type="text"
                                danger
                                icon={<DeleteOutlined />}
                                onClick={() => handleDelete(record)}
                            />
                        </Tooltip>
                    ) : (
                        <Tooltip title="Chỉ trưởng nhóm mới có quyền xóa danh mục nhóm">
                            <Button
                                type="text"
                                disabled
                                icon={<DeleteOutlined />}
                                className="opacity-40"
                            />
                        </Tooltip>
                    )}
                </div>
            ),
        },
    ];

    const categoriesList = categoriesData?.data?.items || (Array.isArray(categoriesData?.data) ? categoriesData.data : categoriesData?.items || categoriesData?.data?.data || []);
    const totalCount = categoriesData?.data?.total || categoriesData?.total || categoriesData?.data?.total_count || categoriesList.length || 0;

    return (
        <div className="space-y-4">
            {/* Header / Filter Toolbar */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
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

                <button
                    type="button"
                    onClick={() => {
                        setSelectedCategory(null);
                        setModalMode('create');
                        setIsModalOpen(true);
                    }}
                    className="flex items-center gap-2 bg-primary-container text-on-primary-container px-4 py-2 rounded-xl text-sm font-semibold hover:opacity-90 active:scale-[.98] transition-all whitespace-nowrap shadow-sm"
                >
                    <PlusOutlined className="w-4 h-4" />
                    Thêm danh mục
                </button>
            </div>

            {/* Hint Notice */}
            <div className="bg-surface-container-low border border-outline-variant/40 rounded-xl p-3 text-xs text-on-surface-variant flex items-center justify-between">
                <span>
                    💡 <strong>Quy tắc danh mục nhóm:</strong> Mọi thành viên trong nhóm đều có quyền tạo và chỉnh sửa danh mục. Chỉ <strong>trưởng nhóm</strong> mới có quyền xóa danh mục. Mã danh mục không thể thay đổi sau khi tạo.
                </span>
            </div>

            {/* Table */}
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
                    className="rounded-xl overflow-hidden border border-border"
                />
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
        </div>
    );
}
