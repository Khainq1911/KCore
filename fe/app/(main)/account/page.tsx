"use client";

import React, { useState, useEffect, useMemo } from 'react';
import {
    SearchOutlined,
    PlusOutlined,
    UndoOutlined,
    MoreOutlined,
    EditOutlined,
    EyeOutlined,
    DeleteOutlined,
    AppstoreOutlined,
    BarsOutlined,
    BankOutlined,
} from '@ant-design/icons';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiService } from '@/lib/api';
import { useAuth } from '@/components/provider/AuthProvider';
import SearchFilterCard from '@/components/common/SearchFilterCard';
import { Button, Input, Table, Switch, Dropdown, Modal, Select, Tag, App, Avatar, Segmented, Card, Empty, Pagination,Image } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import type { MenuProps } from 'antd';
import AccountModal, { ACCOUNT_TYPES } from './components/AccountModal';
import dayjs from 'dayjs';
import { Wallet } from 'lucide-react';
import Pay2SLink from './components/Pay2SLink';

export default function AccountPage() {
    const { token } = useAuth();
    const { message } = App.useApp();
    const queryClient = useQueryClient();

    // Filter states
    const [search, setSearch] = useState('');
    const [institutionFilter, setInstitutionFilter] = useState<string>('');
    const [typeFilter, setTypeFilter] = useState<string>('');
    const [statusFilter, setStatusFilter] = useState<string>('');

    // Debounced search states
    const [debouncedSearch, setDebouncedSearch] = useState('');
    const [debouncedInstitution, setDebouncedInstitution] = useState('');
    const [debouncedType, setDebouncedType] = useState('');
    const [debouncedStatus, setDebouncedStatus] = useState('');

    // View mode: 'table' | 'grid'
    const [viewMode, setViewMode] = useState<'table' | 'grid'>('table');

    // Pagination states
    const [page, setPage] = useState(1);
    const [limit, setLimit] = useState(10);

    // Modal states
    const [isModalVisible, setIsModalVisible] = useState(false);
    const [modalMode, setModalMode] = useState<'create' | 'edit' | 'view'>('create');
    const [selectedAccount, setSelectedAccount] = useState<any>(null);
    const [pay2sAccount, setPay2sAccount] = useState<{ id: string; account_name: string } | null>(null);

    // Debounce search
    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearch(search);
            setDebouncedInstitution(institutionFilter);
            setDebouncedType(typeFilter);
            setDebouncedStatus(statusFilter);
            setPage(1);
        }, 500);
        return () => clearTimeout(timer);
    }, [search, institutionFilter, typeFilter, statusFilter]);

    // Query institutions for filter
    const { data: instData } = useQuery({
        queryKey: ['institutions-filter', token],
        queryFn: () => apiService.getAllInstitutions(token!, { limit: 100 }),
        enabled: !!token,
    });
    const institutions = instData?.data?.items || [];

    // Query accounts
    const { data: accData, isLoading, isFetching } = useQuery({
        queryKey: ['accounts', page, limit, debouncedSearch, debouncedInstitution, debouncedType, debouncedStatus, token],
        queryFn: () =>
            apiService.getAllAccounts(token!, {
                page,
                limit,
                search: debouncedSearch || undefined,
                institution_id: debouncedInstitution || undefined,
                account_type: debouncedType || undefined,
                is_active: debouncedStatus !== '' ? debouncedStatus === 'active' : undefined,
            }),
        enabled: !!token,
        placeholderData: (previousData) => previousData,
    });

    // Delete mutation
    const deleteMutation = useMutation({
        mutationFn: (id: string) => apiService.deleteAccount(token!, id),
        onSuccess: () => {
            message.success('Xóa tài khoản thành công');
            queryClient.invalidateQueries({ queryKey: ['accounts'] });
        },
        onError: (err: any) => {
            message.error(err?.message || 'Có lỗi xảy ra khi xóa tài khoản');
        },
    });

    const handleDelete = (item: any) => {
        Modal.confirm({
            title: 'Xác nhận xóa tài khoản',
            content: `Bạn có chắc chắn muốn xóa tài khoản "${item.account_name}" (${formatCurrency(item.current_balance)})?`,
            okText: 'Xóa',
            okType: 'danger',
            cancelText: 'Hủy',
            onOk: () => deleteMutation.mutate(item.id),
        });
    };

    const formatCurrency = (val: number) => {
        return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(val);
    };

    const getAccountTypeLabel = (type: string) => {
        const found = ACCOUNT_TYPES.find((t) => t.value === type);
        return found ? found.label : type;
    };

    const getActionMenu = (record: any): MenuProps['items'] => [
        {
            key: 'pay2s',
            icon: <BankOutlined />,
            label: 'Liên kết ngân hàng qua Pay2S',
            disabled: !record.is_active,
            onClick: () => setPay2sAccount(record),
        },
        {
            key: 'view',
            icon: <EyeOutlined />,
            label: 'Xem chi tiết',
            onClick: () => {
                setSelectedAccount(record);
                setModalMode('view');
                setIsModalVisible(true);
            },
        },
        {
            key: 'edit',
            icon: <EditOutlined />,
            label: 'Chỉnh sửa',
            onClick: () => {
                setSelectedAccount(record);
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
                key: 'name',
                title: 'Tên tài khoản',
                render: (_, record) => (
                    <div className="flex items-center gap-2.5">
                        <div className='h-8'>
                            <Image
                                preview={false}
                                src={record.institution?.logo_url}
                                alt={record.account_name}
                                className="!h-8 !w-8 object-contain rounded-full border border-border/70 bg-surface-container p-1 flex items-center justify-center"
                            />
                        </div>
                        <div>
                            <span className="font-medium text-foreground">{record.account_name}</span>
                            {record.institution && (
                                <div className="text-xs text-muted-foreground">{record.institution.short_name || record.institution.name}</div>
                            )}
                        </div>
                    </div>
                ),
            },
            {
                key: 'account_type',
                dataIndex: 'account_type',
                title: 'Loại tài khoản',
                width: 170,
                render: (type) => <Tag color="blue">{getAccountTypeLabel(type)}</Tag>,
            },
            {
                key: 'account_number_mask',
                dataIndex: 'account_number_mask',
                title: 'Số tài khoản',
                width: 140,
                render: (mask) => <span className="font-mono text-xs">{mask || '—'}</span>,
            },
            {
                key: 'current_balance',
                dataIndex: 'current_balance',
                title: 'Số dư hiện tại',
                width: 160,
                align: 'right',
                render: (balance) => (
                    <span className="font-mono font-bold text-sm text-primary">
                        {formatCurrency(balance || 0)}
                    </span>
                ),
            },
            {
                key: 'status',
                title: 'Trạng thái',
                align: 'center',
                width: 110,
                render: (_, record) => <Switch checked={record.is_active} disabled />,
            },
            {
                key: 'created_at',
                dataIndex: 'created_at',
                title: 'Ngày tạo',
                width: 120,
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

    const items = accData?.data?.items || [];
    const totalCount = accData?.data?.total || 0;

    const handleReset = () => {
        setSearch('');
        setInstitutionFilter('');
        setTypeFilter('');
        setStatusFilter('');
        setPage(1);
    };

    return (
        <div className="flex flex-col gap-6 w-full animate-in fade-in zoom-in-95 duration-300">
            {/* Filters & Search */}
            <SearchFilterCard>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 mb-4 mt-2">
                    <div className="flex flex-col gap-1">
                        <label className="font-mono text-xs font-medium text-muted-foreground uppercase tracking-wide">
                            Tên hoặc số tài khoản
                        </label>
                        <Input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            prefix={<SearchOutlined className="text-muted-foreground w-4 h-4 mr-2" />}
                            className="bg-input"
                        />
                    </div>
                    <div className="flex flex-col gap-1">
                        <label className="font-mono text-xs font-medium text-muted-foreground uppercase tracking-wide">
                            Ngân hàng / Tổ chức
                        </label>
                        <Select
                            value={institutionFilter}
                            onChange={(value) => setInstitutionFilter(value)}
                            showSearch
                            optionFilterProp="label"
                            options={[
                                { value: '', label: 'Tất cả' },
                                ...institutions.map((i: any) => ({
                                    value: i.id,
                                    label: i.short_name ? `${i.short_name} - ${i.name}` : i.name,
                                })),
                            ]}
                            className="w-full"
                        />
                    </div>
                    <div className="flex flex-col gap-1">
                        <label className="font-mono text-xs font-medium text-muted-foreground uppercase tracking-wide">
                            Loại tài khoản
                        </label>
                        <Select
                            value={typeFilter}
                            onChange={(value) => setTypeFilter(value)}
                            options={[
                                { value: '', label: 'Tất cả' },
                                ...ACCOUNT_TYPES.map((t) => ({
                                    value: t.value,
                                    label: t.label,
                                })),
                            ]}
                            className="w-full"
                        />
                    </div>
                    <div className="flex flex-col gap-1">
                        <label className="font-mono text-xs font-medium text-muted-foreground uppercase tracking-wide">
                            Trạng thái
                        </label>
                        <Select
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
                            setSelectedAccount(null);
                            setModalMode('create');
                            setIsModalVisible(true);
                        }}
                        type="primary"
                        icon={<PlusOutlined className="w-4 h-4" />}
                    >
                        Thêm mới
                    </Button>
                </div>
            </SearchFilterCard>


            {/* Account Table / Grid */}
            <div className="w-full p-4 bg-card rounded shadow-sm border border-border">
                <div className="flex items-center justify-between mb-4">
                    <h2 className="font-semibold text-foreground m-0">Danh sách dữ liệu</h2>
                    <Segmented
                        value={viewMode}
                        onChange={(val) => setViewMode(val as 'table' | 'grid')}
                        options={[
                            { value: 'table', icon: <BarsOutlined /> },
                            { value: 'grid', icon: <AppstoreOutlined /> },
                        ]}
                    />
                </div>

                {viewMode === 'table' ? (
                    <Table
                        columns={columns}
                        dataSource={items}
                        loading={isLoading || isFetching}
                        rowKey="id"
                        bordered
                        size="middle"
                        locale={{ emptyText: 'Không tìm thấy tài khoản nào.' }}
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
                ) : (
                    <div className="space-y-4">
                        {isLoading || isFetching ? (
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                                {[1, 2, 3, 4].map((i) => (
                                    <Card key={i} loading className="rounded-xl border-border" />
                                ))}
                            </div>
                        ) : items.length === 0 ? (
                            <div className="py-12 text-center">
                                <Empty description="Không tìm thấy tài khoản nào." />
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                                {items.map((item: any) => (
                                    <Card
                                        key={item.id}
                                        className="rounded-xl border-border shadow-sm hover:shadow-md transition-all duration-200 bg-card overflow-hidden flex flex-col justify-between"
                                        styles={{ body: { padding: '16px' } }}
                                    >
                                        <div>
                                            <div className="flex items-start justify-between gap-2 mb-2">
                                                <div className="flex items-center gap-2">
                                                    <div className='h-8'>
                                                        <Image
                                                            preview={false}
                                                            src={item.institution?.logo_url}
                                                            alt={item.name}
                                                            className="!h-8 !w-8 object-contain rounded-full border border-border/70 bg-surface-container p-1 flex items-center justify-center"
                                                        />
                                                    </div>
                                                    <div>
                                                        <h3 className="font-semibold text-foreground text-sm m-0 line-clamp-1">
                                                            {item.account_name}
                                                        </h3>
                                                        <span className="font-mono text-[11px] text-muted-foreground">
                                                            {item.account_number_mask || 'Tài khoản chính'}
                                                        </span>
                                                    </div>
                                                </div>
                                                <Dropdown menu={{ items: getActionMenu(item) }} trigger={['click']} placement="bottomRight">
                                                    <Button type="text" size="small" icon={<MoreOutlined />} className="text-muted-foreground" />
                                                </Dropdown>
                                            </div>

                                            {/* Balance */}
                                            <div className="my-3 p-2.5 bg-surface-container-low rounded-lg border border-border/60">
                                                <div className="text-[11px] text-muted-foreground font-medium uppercase">
                                                    Số dư khả dụng
                                                </div>
                                                <div className="font-mono text-lg font-bold text-primary mt-0.5">
                                                    {formatCurrency(item.current_balance || 0)}
                                                </div>
                                            </div>

                                            <div className="flex items-center justify-between text-xs text-muted-foreground">
                                                <span>Loại:</span>
                                                <Tag color="blue" className="!m-0 text-[10px]">
                                                    {getAccountTypeLabel(item.account_type)}
                                                </Tag>
                                            </div>
                                        </div>

                                        <div className="pt-2.5 mt-3 border-t border-border/60 flex items-center justify-between text-xs">
                                            <span className="text-muted-foreground truncate max-w-[150px]">
                                                {item.institution?.short_name || item.institution?.name || 'Độc lập'}
                                            </span>
                                            {item.is_active ? (
                                                <Tag color="success" className="!m-0 text-[10px]">Hoạt động</Tag>
                                            ) : (
                                                <Tag color="default" className="!m-0 text-[10px]">Khóa</Tag>
                                            )}
                                        </div>
                                    </Card>
                                ))}
                            </div>
                        )}

                        {totalCount > 0 && (
                            <div className="flex justify-end pt-2">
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
                        )}
                    </div>
                )}
            </div>

            {/* Account Modal */}
            <Pay2SLink account={pay2sAccount} onClose={() => setPay2sAccount(null)} />
            <AccountModal
                visible={isModalVisible}
                mode={modalMode}
                initialData={selectedAccount}
                onClose={() => setIsModalVisible(false)}
            />
        </div>
    );
}
