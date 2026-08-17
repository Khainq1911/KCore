"use client";

import React, { useState, useEffect, useMemo } from 'react';
import { SearchOutlined, SyncOutlined, UndoOutlined } from '@ant-design/icons';
import { useQuery, useMutation } from '@tanstack/react-query';
import { apiService } from '@/lib/api';
import { useAuth } from '@/components/provider/AuthProvider';
import { Button, Input, Table, Switch, Tag, Select, App } from 'antd';
import type { ColumnsType } from 'antd/es/table';

export default function PermissionPage() {
    const { token } = useAuth();
    const { message } = App.useApp();
    const [searchTerm, setSearchTerm] = useState('');
    const [searchStatus, setSearchStatus] = useState<string>('');
    const [debouncedSearch, setDebouncedSearch] = useState('');
    const [debouncedStatus, setDebouncedStatus] = useState('');
    const [page, setPage] = useState(1);
    const [limit, setLimit] = useState(10);

    const columns: ColumnsType<any> = useMemo(() => [
        {
            title: 'STT',
            key: 'index',
            width: 70,
            align: 'center',
            render: (_, __, index) => (page - 1) * limit + index + 1,
        },
        {
            key: 'name',
            title: 'Tên quyền',
            render: (_, perm) => <span>{perm.name || perm.code}</span>
        },
        {
            key: 'code',
            dataIndex: 'code',
            title: 'Mã quyền',
        },
        {
            key: 'path',
            dataIndex: 'path',
            title: 'Đường dẫn',
        },
        {
            key: 'method',
            dataIndex: 'method',
            title: 'Phương thức',
            render: (method: string) => {
                let color = 'default';
                if (method === 'GET') color = 'green';
                else if (method === 'POST') color = 'blue';
                else if (method === 'PUT' || method === 'PATCH') color = 'orange';
                else if (method === 'DELETE') color = 'red';
                return <Tag color={color}>{method}</Tag>;
            }
        },
        {
            key: 'category',
            title: 'Danh mục',
            render: () => <Tag color="cyan">API</Tag>
        },
        {
            key: 'status',
            title: 'Trạng thái',
            align: 'center',
            render: (_, perm) => <Switch checked={perm.status === 'active'} disabled />
        }
    ], [page, limit]);

    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearch(searchTerm);
            setDebouncedStatus(searchStatus);
            setPage(1); // Reset page on new search
        }, 500);
        return () => clearTimeout(timer);
    }, [searchTerm, searchStatus]);

    const { data: permissionsData, isLoading, refetch, isFetching } = useQuery({
        queryKey: ['allPermissions', page, limit, debouncedSearch, debouncedStatus, token],
        queryFn: () => apiService.getAllPermissions(token!, page, limit, debouncedSearch, debouncedStatus),
        enabled: !!token,
        placeholderData: (previousData) => previousData, // keep previous data while fetching
    });

    const syncMutation = useMutation({
        mutationFn: () => apiService.syncPermissions(token!),
        onSuccess: () => {
            message.success('Đồng bộ quyền thành công!');
            refetch();
        },
        onError: (error: any) => {
            message.error(error.message || 'Đồng bộ quyền thất bại');
        }
    });

    const items = permissionsData?.data?.items || permissionsData?.items || [];
    const totalCount = permissionsData?.data?.total_count || permissionsData?.total_count || 0;
    const totalPages = permissionsData?.data?.total_pages || permissionsData?.total_pages || 1;

    return (
        <div className="flex flex-col gap-6 w-full animate-in fade-in zoom-in-95 duration-300">
            {/* Filters & Search */}
            <div className="bg-card p-4 rounded shadow-sm border border-border">
                <h2 className="font-semibold mb-4 text-foreground">Thông tin tìm kiếm</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 mb-4">
                    <div className="flex flex-col gap-1">
                        <label className="font-mono text-xs font-medium text-muted-foreground uppercase tracking-wide">
                            Tên quyền
                        </label>
                        <Input
                            placeholder="Tìm kiếm quyền..."
                            type="text"
                            value={searchTerm}
                            onChange={e => setSearchTerm(e.target.value)}
                            prefix={<SearchOutlined className="text-muted-foreground w-4 h-4 mr-2" />}
                            className="bg-input"
                        />
                    </div>
                    <div className="flex flex-col gap-1">
                        <label className="font-mono text-xs font-medium text-muted-foreground uppercase tracking-wide">
                            Trạng thái
                        </label>
                        <Select
                            placeholder="Chọn trạng thái"
                            value={searchStatus}
                            onChange={value => setSearchStatus(value)}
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
                    <Button
                        onClick={() => {
                            setSearchTerm('');
                            setSearchStatus('');
                            setPage(1);
                        }}
                        icon={<UndoOutlined className="w-4 h-4" />}
                    >
                        Làm mới
                    </Button>
                    <Button
                        onClick={() => syncMutation.mutate()}
                        loading={syncMutation.isPending}
                        disabled={isFetching || syncMutation.isPending}
                        type="primary"
                        icon={<SyncOutlined className={`w-4 h-4 ${(isFetching || syncMutation.isPending) ? 'animate-spin' : ''}`} />}
                    >
                        Đồng bộ quyền
                    </Button>
                </div>

            </div>

            {/* Permission Table */}
            <div className="w-full p-4 bg-card rounded shadow-sm border border-border max-h-[60vh]">
                <h2 className="font-semibold mb-4 text-foreground">Danh sách dữ liệu</h2>
                <Table
                    columns={columns}
                    dataSource={items}
                    loading={isLoading}
                    rowKey="id"
                    bordered
                    size='middle'
                    locale={{ emptyText: "Không tìm thấy quyền nào." }}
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
                        showTotal: (total, range) => `Hiển thị ${range[0]}-${range[1]} / tổng số ${total} bản ghi`
                    }}
                />
            </div>
        </div>
    );
}