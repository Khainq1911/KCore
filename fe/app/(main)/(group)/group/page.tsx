"use client";
import RecordCard from '@/components/common/RecordCard';
import ListViewSwitch, { useListView } from '@/components/common/ListViewSwitch';

import React, { useState, useEffect, useMemo } from 'react';
import { SearchOutlined, PlusOutlined, UndoOutlined, MoreOutlined, EditOutlined, EyeOutlined, DeleteOutlined, } from '@ant-design/icons';
import { useRouter } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiService } from '@/lib/api';
import { useAuth } from '@/components/provider/AuthProvider';
import SearchFilterCard from '@/components/common/SearchFilterCard';
import { Button, Input, Table, Switch, Dropdown, Modal, Select, App, Pagination, Tag } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import type { MenuProps } from 'antd';
import GroupModal from './components/GroupModal';
import GroupDepositModal from './components/GroupDepositModal';
import { ArrowDownLeft, Wallet } from 'lucide-react';
import dayjs from 'dayjs';

export default function GroupPage() {
    const { token } = useAuth();
    const { message } = App.useApp();
    const router = useRouter();

    // View state
    const [viewMode, setViewMode] = useListView();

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
    const queryClient = useQueryClient();
    const [isModalVisible, setIsModalVisible] = useState(false);
    const [modalMode, setModalMode] = useState<'create' | 'edit' | 'view'>('create');
    const [selectedGroup, setSelectedGroup] = useState<any>(null);

    // Deposit Modal states
    const [isDepositModalVisible, setIsDepositModalVisible] = useState(false);
    const [depositGroupData, setDepositGroupData] = useState<any>(null);

    const formatCurrency = (val: number) => {
        return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(val || 0);
    };

    const deleteMutation = useMutation({
        mutationFn: (id: string) => apiService.deleteGroup(token!, id),
        onSuccess: () => {
            message.success('Xóa nhóm thành công');
            queryClient.invalidateQueries({ queryKey: ['allGroups'] });
        },
        onError: (error: any) => {
            message.error(error.message || 'Có lỗi xảy ra khi xóa nhóm');
        }
    });

    const handleDelete = (group: any) => {
        Modal.confirm({
            title: 'Xác nhận xóa nhóm',
            content: `Bạn có chắc chắn muốn xóa nhóm "${group.name}" không?`,
            okText: 'Xóa',
            okType: 'danger',
            cancelText: 'Hủy',
            onOk: () => deleteMutation.mutate(group.id)
        });
    };

    const getActionMenu = (record: any): MenuProps['items'] => [
        {
            key: 'deposit',
            icon: <ArrowDownLeft className="w-4 h-4 text-primary" />,
            label: 'Nạp quỹ nhóm',
            onClick: () => {
                setDepositGroupData(record);
                setIsDepositModalVisible(true);
            }
        },
        {
            key: 'view',
            icon: <EyeOutlined />,
            label: 'Xem chi tiết',
            onClick: () => {
                router.push(`/group/${record.id}`);
            }
        },
        {
            key: 'edit',
            icon: <EditOutlined />,
            label: 'Chỉnh sửa',
            onClick: () => {
                setSelectedGroup(record);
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
            title: 'Tên nhóm',
            dataIndex: 'name',
            render: (text) => <span className="font-medium text-foreground">{text}</span>
        },
        {
            key: 'code',
            dataIndex: 'code',
            title: 'Mã nhóm',
            render: (text) => <span className="font-mono text-sm">{text}</span>
        },
        {
            key: 'balance',
            title: 'Số dư quỹ',
            dataIndex: 'balance',
            align: 'right',
            render: (balance) => <span className="font-mono font-semibold text-primary">{formatCurrency(balance)}</span>
        },
        {
            key: 'description',
            dataIndex: 'description',
            title: 'Mô tả',
        },
        {
            key: 'role',
            title: 'Vai trò',
            dataIndex: 'role',
            align: 'center',
            render: (role) => {
                const displayRole = role ? String(role).toUpperCase() : 'MEMBER';
                const roleBg = role === 'owner' ? 'bg-blue-100 text-blue-700' : 'bg-purple-100 text-purple-700';
                return <span className={`px-2 py-0.5 rounded text-[10px] font-bold tracking-wider ${roleBg}`}>{displayRole}</span>;
            }
        },
        {
            key: 'total_members',
            title: 'Thành viên',
            dataIndex: 'total_members',
            align: 'center',
            render: (total) => <span>{total || 0}</span>
        },
        {
            key: 'status',
            title: 'Trạng thái',
            align: 'center',
            render: (_, group) => <Switch checked={group.status === 'active'} disabled />
        },
        {
            key: 'created_at',
            title: 'Ngày tạo',
            render: (_, group) => <span>{dayjs(group.created_at).format('DD/MM/YYYY')}</span>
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
            setPage(1);
        }, 500);
        return () => clearTimeout(timer);
    }, [searchName, searchStatus]);

    const { data: groupsData, isLoading } = useQuery({
        queryKey: ['allGroups', page, limit, debouncedName, debouncedStatus, token],
        queryFn: () => apiService.getAllGroups(token!, page, limit, debouncedName, debouncedStatus),
        enabled: !!token,
        placeholderData: (previousData) => previousData,
    });

    const items = groupsData?.items || groupsData?.data?.items || (Array.isArray(groupsData?.data) ? groupsData.data : (Array.isArray(groupsData) ? groupsData : []));
    const totalCount = groupsData?.total || groupsData?.data?.total || items.length || 0;

    const handleReset = () => {
        setSearchName('');
        setSearchStatus('');
        setPage(1);
    };

    return (
        <div className="flex flex-col gap-6 w-full animate-in fade-in zoom-in-95 duration-300">
            {/* Filters & Search */}
            <SearchFilterCard>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 mb-4 mt-2">
                    <div className="flex flex-col gap-1">
                        <label className="font-mono text-xs font-medium text-muted-foreground uppercase tracking-wide">
                            Tên nhóm
                        </label>
                        <Input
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
                            setSelectedGroup(null);
                            setModalMode('create');
                            setIsModalVisible(true);
                        }}
                        type="primary"
                        icon={<PlusOutlined className="w-4 h-4" />}
                        className="bg-primary-container text-on-primary-container border-none"
                    >
                        Thêm mới
                    </Button>
                </div>
            </SearchFilterCard>

            {/* List Data */}
            <div className="w-full p-4 bg-card rounded shadow-sm border border-border">
                <div className="flex flex-wrap justify-between items-center gap-3 mb-4">
                    <h2 className="font-semibold text-foreground">Danh sách dữ liệu</h2>
                    <ListViewSwitch value={viewMode} onChange={setViewMode} />
                </div>

                {isLoading ? (
                    <div className="flex justify-center py-8 text-muted-foreground">Đang tải dữ liệu...</div>
                ) : items.length === 0 ? (
                    <div className="flex justify-center py-8 text-muted-foreground">Không tìm thấy nhóm nào.</div>
                ) : viewMode === 'table' ? (
                    <Table
                        columns={columns}
                        dataSource={items}
                        rowKey="id"
                        bordered
                        size='middle'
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
                ) : (
                    <div className="grid grid-cols-1 lg:grid-cols-2 items-start gap-3">
                        {items.map((group: any) => {

                            return (
                                <RecordCard key={group.id} icon={group.name?.charAt(0).toUpperCase() || '?'}
                                    title={<button className="text-left" onClick={() => router.push('/group/' + group.id)}>{group.name}</button>}
                                    subtitle={(group.role || 'member').toUpperCase() + ' · ' + (group.total_members || 0) + ' thành viên'}
                                    value={formatCurrency(Number(group.balance) || 0)}
                                    status={<Tag color={group.status === 'active' ? 'success' : 'default'}>{group.status === 'active' ? 'Hoạt động' : 'Khóa'}</Tag>}
                                    code={group.code} date={group.created_at ? dayjs(group.created_at).format('DD/MM/YYYY') : '—'}
                                    actions={<Dropdown menu={{ items: getActionMenu(group) }} trigger={['click']} placement="bottomRight"><Button type="text" size="small" aria-label="Thao tác nhóm" icon={<MoreOutlined />} /></Dropdown>} />
                            );
                        })}
                        {/* Pagination for Card View */}
                        <div className="col-span-full flex justify-end mt-4 bg-card p-2 rounded">
                            <Pagination
                                current={page}
                                pageSize={limit}
                                total={totalCount}
                                onChange={(p, size) => {
                                    setPage(p);
                                    setLimit(size);
                                }}
                                showSizeChanger
                                pageSizeOptions={['10', '20', '50', '100']}
                                showTotal={(total, range) => `Hiển thị ${range[0]}-${range[1]} / tổng số ${total} bản ghi`}
                            />
                        </div>
                    </div>
                )}
            </div>

            {/* Group Modal */}
            <GroupModal
                visible={isModalVisible}
                mode={modalMode}
                initialData={selectedGroup}
                onClose={() => setIsModalVisible(false)}
            />

            {/* Group Deposit Modal */}
            {depositGroupData && (
                <GroupDepositModal
                    visible={isDepositModalVisible}
                    group={depositGroupData}
                    onClose={() => {
                        setIsDepositModalVisible(false);
                        setDepositGroupData(null);
                    }}
                />
            )}
        </div>
    );
}
