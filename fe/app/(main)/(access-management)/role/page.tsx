"use client";

import React, { useState, useEffect, useMemo } from 'react';
import { SearchOutlined, PlusOutlined, UndoOutlined, MoreOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiService } from '@/lib/api';
import { useAuth } from '@/components/provider/AuthProvider';
import { Button, Input, Table, Switch, Dropdown, Modal, message, Select } from 'antd';
import type { MenuProps } from 'antd';
import RoleModal from './components/RoleModal';
import { ColumnsType } from 'antd/es/table';

export default function RolePage() {
    const { token } = useAuth();
    const queryClient = useQueryClient();

    // Search states
    const [searchName, setSearchName] = useState('');
    const [searchStatus, setSearchStatus] = useState<string>('');

    // Debounced search states
    const [debouncedName, setDebouncedName] = useState('');
    const [debouncedStatus, setDebouncedStatus] = useState('');

    // Pagination states
    const [page, setPage] = useState(1);
    const [limit, setLimit] = useState(10);

    // Modal states
    const [isModalVisible, setIsModalVisible] = useState(false);
    const [modalMode, setModalMode] = useState<'create' | 'edit'>('create');
    const [selectedRole, setSelectedRole] = useState<any>(null);

    const deleteMutation = useMutation({
        mutationFn: (id: string) => apiService.deleteRole(token!, id),
        onSuccess: () => {
            message.success('Xóa vai trò thành công');
            queryClient.invalidateQueries({ queryKey: ['allRoles'] });
        },
        onError: (error: any) => {
            message.error(error.message || 'Có lỗi xảy ra khi xóa vai trò');
        }
    });

    const handleDelete = (role: any) => {
        Modal.confirm({
            title: 'Xác nhận xóa',
            content: `Bạn có chắc chắn muốn xóa vai trò "${role.name}" không?`,
            okText: 'Xóa',
            okType: 'danger',
            cancelText: 'Hủy',
            onOk: () => deleteMutation.mutate(role.id)
        });
    };

    const getActionMenu = (record: any): MenuProps['items'] => [
        {
            key: 'edit',
            icon: <EditOutlined />,
            label: 'Chỉnh sửa',
            onClick: () => {
                setSelectedRole(record);
                setModalMode('edit');
                setIsModalVisible(true);
            }
        },
        {
            type: 'divider'
        },
        {
            key: 'delete',
            icon: <DeleteOutlined />,
            label: 'Xóa',
            danger: true,
            onClick: () => handleDelete(record)
        }
    ];

    const columns: ColumnsType<any> = useMemo(() => [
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
            title: 'Mã vai trò',
            render: (text) => <span className="font-mono text-primary font-medium">{text}</span>
        },
        {
            key: 'name',
            title: 'Tên vai trò',
            dataIndex: 'name',
            render: (text) => <span className="font-medium">{text}</span>
        },
        {
            key: 'status',
            title: 'Trạng thái',
            align: 'center',
            render: (_, role) => <Switch checked={role.status === 'active'} disabled />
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
            )
        }
    ], [page, limit]);

    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedName(searchName);
            setDebouncedStatus(searchStatus);
            setPage(1); // Reset page on new search
        }, 500);
        return () => clearTimeout(timer);
    }, [searchName, searchStatus]);

    const { data: rolesData, isLoading, refetch, isFetching } = useQuery({
        queryKey: ['allRoles', page, limit, debouncedName, debouncedStatus, token],
        queryFn: () => apiService.getAllRoles(token!, page, limit, debouncedName, debouncedStatus),
        enabled: !!token,
        placeholderData: (previousData) => previousData,
    });

    const items = rolesData?.data?.items || rolesData?.items || [];
    const totalCount = rolesData?.data?.total_count || rolesData?.total_count || 0;

    const handleReset = () => {
        setSearchName('');
        setSearchStatus('');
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
                            Tên vai trò
                        </label>
                        <Input
                            placeholder="Tìm kiếm theo tên..."
                            type="text"
                            value={searchName}
                            onChange={e => setSearchName(e.target.value)}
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
                        onClick={handleReset}
                        icon={<UndoOutlined className="w-4 h-4" />}
                    >
                        Làm mới
                    </Button>
                    <Button
                        onClick={() => {
                            setSelectedRole(null);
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

            {/* Role Table */}
            <div className="w-full p-4 bg-card rounded shadow-sm border border-border h-[60vh]">
                <h2 className="font-semibold mb-4 text-foreground">Danh sách dữ liệu</h2>
                <Table
                    columns={columns}
                    dataSource={items}
                    loading={isLoading || isFetching}
                    rowKey="id"
                    bordered
                    size='middle'
                    locale={{ emptyText: "Không tìm thấy vai trò nào." }}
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

            {/* Role Modal */}
            <RoleModal
                visible={isModalVisible}
                mode={modalMode}
                initialData={selectedRole}
                onClose={() => setIsModalVisible(false)}
            />
        </div>
    );
}