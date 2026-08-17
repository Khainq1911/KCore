"use client";

import React, { useState, useEffect, useMemo } from 'react';
import { SearchOutlined, PlusOutlined, UndoOutlined, MoreOutlined, EditOutlined, EyeOutlined, DeleteOutlined } from '@ant-design/icons';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiService } from '@/lib/api';
import { useAuth } from '@/components/provider/AuthProvider';
import { Button, Input, Table, Switch, Dropdown, Modal, Select, Tag, App } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import type { MenuProps } from 'antd';
import UserModal from './components/UserModal';

export default function UserPage() {
    const { token } = useAuth();
    const { message } = App.useApp();

    // Search states
    const [searchName, setSearchName] = useState('');
    const [searchEmail, setSearchEmail] = useState('');
    const [searchPhone, setSearchPhone] = useState('');
    const [searchStatus, setSearchStatus] = useState<string>('');

    // Debounced search states
    const [debouncedName, setDebouncedName] = useState('');
    const [debouncedEmail, setDebouncedEmail] = useState('');
    const [debouncedPhone, setDebouncedPhone] = useState('');
    const [debouncedStatus, setDebouncedStatus] = useState('');

    // Pagination states
    const [page, setPage] = useState(1);
    const [limit, setLimit] = useState(10);

    // Modal states
    const queryClient = useQueryClient();
    const [isModalVisible, setIsModalVisible] = useState(false);
    const [modalMode, setModalMode] = useState<'create' | 'edit' | 'view'>('create');
    const [selectedUser, setSelectedUser] = useState<any>(null);

    const deleteMutation = useMutation({
        mutationFn: (id: string) => apiService.deleteUser(token!, id),
        onSuccess: () => {
            message.success('Xóa người dùng thành công');
            queryClient.invalidateQueries({ queryKey: ['allUsers'] });
        },
        onError: (error: any) => {
            message.error(error.message || 'Có lỗi xảy ra khi xóa người dùng');
        }
    });

    const handleDelete = (user: any) => {
        Modal.confirm({
            title: 'Xác nhận xóa người dùng',
            content: `Bạn có chắc chắn muốn xóa người dùng "${user.name}" không?`,
            okText: 'Xóa',
            okType: 'danger',
            cancelText: 'Hủy',
            onOk: () => deleteMutation.mutate(user.id)
        });
    };

    const getActionMenu = (record: any): MenuProps['items'] => [
        {
            key: 'view',
            icon: <EyeOutlined />,
            label: 'Xem chi tiết',
            onClick: () => {
                setSelectedUser(record);
                setModalMode('view');
                setIsModalVisible(true);
            }
        },
        {
            key: 'edit',
            icon: <EditOutlined />,
            label: 'Chỉnh sửa',
            onClick: () => {
                setSelectedUser(record);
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
            key: 'name',
            title: 'Họ và tên',
            dataIndex: 'name',
            render: (text) => <span className="font-medium">{text}</span>
        },
        {
            key: 'email',
            dataIndex: 'email',
            title: 'Email',
        },
        {
            key: 'phone',
            dataIndex: 'phone',
            title: 'Số điện thoại',
        },
        {
            key: 'status',
            title: 'Trạng thái',
            align: 'center',
            render: (_, user) => <Switch checked={user.status === 'active'} disabled />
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
            setDebouncedEmail(searchEmail);
            setDebouncedPhone(searchPhone);
            setDebouncedStatus(searchStatus);
            setPage(1); // Reset page on new search
        }, 500);
        return () => clearTimeout(timer);
    }, [searchName, searchEmail, searchPhone, searchStatus]);

    const { data: usersData, isLoading, refetch, isFetching } = useQuery({
        queryKey: ['allUsers', page, limit, debouncedName, debouncedEmail, debouncedPhone, debouncedStatus, token],
        queryFn: () => apiService.getAllUsers(token!, page, limit, debouncedName, debouncedEmail, debouncedPhone, debouncedStatus),
        enabled: !!token,
        placeholderData: (previousData) => previousData, // keep previous data while fetching
    });
    console.log(usersData)
    const items = usersData?.data?.items || [];
    const totalCount = usersData?.data?.total_count || 0;

    const handleReset = () => {
        setSearchName('');
        setSearchEmail('');
        setSearchPhone('');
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
                            Họ và tên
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
                            Email
                        </label>
                        <Input
                            placeholder="Tìm kiếm theo email..."
                            type="text"
                            value={searchEmail}
                            onChange={e => setSearchEmail(e.target.value)}
                            prefix={<SearchOutlined className="text-muted-foreground w-4 h-4 mr-2" />}
                            className="bg-input"
                        />
                    </div>
                    <div className="flex flex-col gap-1">
                        <label className="font-mono text-xs font-medium text-muted-foreground uppercase tracking-wide">
                            Số điện thoại
                        </label>
                        <Input
                            placeholder="Tìm kiếm theo SĐT..."
                            type="text"
                            value={searchPhone}
                            onChange={e => setSearchPhone(e.target.value)}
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
                            setSelectedUser(null);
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

            {/* User Table */}
            <div className="w-full p-4 bg-card rounded shadow-sm border border-border max-h-[60vh]">
                <h2 className="font-semibold mb-4 text-foreground">Danh sách dữ liệu</h2>
                <Table
                    columns={columns}
                    dataSource={items}
                    loading={isLoading}
                    rowKey="id"
                    bordered
                    size='middle'
                    locale={{ emptyText: "Không tìm thấy người dùng nào." }}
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

            {/* User Modal */}
            <UserModal
                visible={isModalVisible}
                mode={modalMode}
                initialData={selectedUser}
                onClose={() => setIsModalVisible(false)}
            />
        </div>
    );
}