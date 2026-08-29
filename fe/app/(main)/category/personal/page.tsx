"use client";

import React, { useState, useEffect, useMemo } from 'react';
import { SearchOutlined, PlusOutlined, UndoOutlined, MoreOutlined, EditOutlined, EyeOutlined, DeleteOutlined } from '@ant-design/icons';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Button, Input, Table, Switch, Dropdown, Modal, Select, Tag, App } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import type { MenuProps } from 'antd';
import CategoryModal from './components/CategoryModal';
import dayjs from 'dayjs';
import { apiService } from '@/lib/api';
import { useAuth } from '@/components/provider/AuthProvider';

export default function PersonalCategoriesPage() {
    const { token } = useAuth();
    const { message } = App.useApp();
    const queryClient = useQueryClient();

    // Filter states
    const [search, setSearch] = useState('');
    const [typeFilter, setTypeFilter] = useState<string>('');
    const [statusFilter, setStatusFilter] = useState<string>('');

    // Debounced search states
    const [debouncedSearch, setDebouncedSearch] = useState('');
    const [debouncedType, setDebouncedType] = useState('');
    const [debouncedStatus, setDebouncedStatus] = useState('');

    // Pagination states
    const [page, setPage] = useState(1);
    const [limit, setLimit] = useState(10);

    // Modal states
    const [isModalVisible, setIsModalVisible] = useState(false);
    const [modalMode, setModalMode] = useState<'create' | 'edit' | 'view'>('create');
    const [selectedCategory, setSelectedCategory] = useState<any>(null);

    // Debounce search
    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearch(search);
            setDebouncedType(typeFilter);
            setDebouncedStatus(statusFilter);
            setPage(1);
        }, 500);
        return () => clearTimeout(timer);
    }, [search, typeFilter, statusFilter]);

    // Query personal categories
    const { data: categoriesData, isLoading, isFetching } = useQuery({
        queryKey: ['personalCategories', page, limit, debouncedSearch, debouncedType, debouncedStatus, token],
        queryFn: () =>
            apiService.getAllCategories(token!, {
                owner_type: 'user',
                page,
                limit,
                search: debouncedSearch || undefined,
                type: debouncedType || undefined,
                status: debouncedStatus || undefined,
            }),
        enabled: !!token,
        placeholderData: (previousData) => previousData,
    });

    // Delete mutation
    const deleteMutation = useMutation({
        mutationFn: (id: string) => apiService.deleteCategory(token!, id),
        onSuccess: () => {
            message.success('Xóa danh mục cá nhân thành công');
            queryClient.invalidateQueries({ queryKey: ['personalCategories'] });
        },
        onError: (err: any) => {
            message.error(err?.message || 'Có lỗi xảy ra khi xóa danh mục');
        },
    });

    const handleDelete = (category: any) => {
        Modal.confirm({
            title: 'Xác nhận xóa danh mục',
            content: `Bạn có chắc chắn muốn xóa danh mục "${category.name}" (${category.code})?`,
            okText: 'Xóa',
            okType: 'danger',
            cancelText: 'Hủy',
            onOk: () => deleteMutation.mutate(category.id),
        });
    };

    const getActionMenu = (record: any): MenuProps['items'] => [
        {
            key: 'view',
            icon: <EyeOutlined />,
            label: 'Xem chi tiết',
            onClick: () => {
                setSelectedCategory(record);
                setModalMode('view');
                setIsModalVisible(true);
            },
        },
        {
            key: 'edit',
            icon: <EditOutlined />,
            label: 'Chỉnh sửa',
            onClick: () => {
                setSelectedCategory(record);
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
            label: 'Xóa',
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
                title: 'Mã danh mục',
                render: (text) => <span className="font-mono text-sm">{text}</span>,
            },
            {
                key: 'name',
                dataIndex: 'name',
                title: 'Tên danh mục',
                render: (text) => <span className="font-medium text-foreground">{text}</span>,
            },
            {
                key: 'type',
                dataIndex: 'type',
                title: 'Loại',
                align: 'center',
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
                key: 'description',
                dataIndex: 'description',
                title: 'Mô tả',
                render: (text) => <span>{text || '—'}</span>,
            },
            {
                key: 'status',
                title: 'Trạng thái',
                align: 'center',
                render: (_, record) => <Switch checked={record.status === 'active'} disabled />,
            },
            {
                key: 'created_at',
                dataIndex: 'created_at',
                title: 'Ngày tạo',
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

    const items = Array.isArray(categoriesData?.data)
        ? categoriesData.data
        : categoriesData?.data?.data || categoriesData?.data?.items || [];
    const totalCount = categoriesData?.data?.total || categoriesData?.data?.total_count || items.length || 0;

    const handleReset = () => {
        setSearch('');
        setTypeFilter('');
        setStatusFilter('');
        setPage(1);
    };

    return (
        <div className="flex flex-col gap-6 w-full animate-in fade-in zoom-in-95 duration-300">
            {/* Filters & Search */}
            <div className="bg-card p-4 rounded shadow-sm border border-border">
                <h2 className="font-semibold mb-4 text-foreground">Thông tin tìm kiếm</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 mb-4">
                    <div className="flex flex-col gap-1">
                        <label className="font-mono text-xs font-medium text-muted-foreground uppercase tracking-wide">
                            Tên hoặc mã danh mục
                        </label>
                        <Input
                            placeholder="Tìm kiếm danh mục..."
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            prefix={<SearchOutlined className="text-muted-foreground w-4 h-4 mr-2" />}
                            className="bg-input"
                        />
                    </div>
                    <div className="flex flex-col gap-1">
                        <label className="font-mono text-xs font-medium text-muted-foreground uppercase tracking-wide">
                            Loại danh mục
                        </label>
                        <Select
                            placeholder="Chọn loại danh mục"
                            value={typeFilter}
                            onChange={(value) => setTypeFilter(value)}
                            options={[
                                { value: '', label: 'Tất cả' },
                                { value: 'expense', label: 'Chi tiêu' },
                                { value: 'income', label: 'Thu nhập' },
                                { value: 'other', label: 'Khác' },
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
                            setSelectedCategory(null);
                            setModalMode('create');
                            setIsModalVisible(true);
                        }}
                        type="primary"
                        icon={<PlusOutlined className="w-4 h-4" />}
                    >
                        Thêm mới
                    </Button>
                </div>
            </div>

            {/* Category Table */}
            <div className="w-full p-4 bg-card rounded shadow-sm border border-border max-h-[60vh]">
                <h2 className="font-semibold mb-4 text-foreground">Danh sách dữ liệu</h2>
                <Table
                    columns={columns}
                    dataSource={items}
                    loading={isLoading || isFetching}
                    rowKey="id"
                    bordered
                    size="middle"
                    locale={{ emptyText: 'Không tìm thấy danh mục nào.' }}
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
            </div>

            {/* Category Modal */}
            <CategoryModal
                visible={isModalVisible}
                mode={modalMode}
                initialData={selectedCategory}
                onClose={() => setIsModalVisible(false)}
            />
        </div>
    );
}
