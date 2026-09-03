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
} from '@ant-design/icons';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiService } from '@/lib/api';
import { useAuth } from '@/components/provider/AuthProvider';
import SearchFilterCard from '@/components/common/SearchFilterCard';
import { Button, Input, Table, Switch, Dropdown, Modal, Select, Tag, App, Segmented, Card, Empty, Pagination } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import type { MenuProps } from 'antd';
import CardModal, { CARD_TYPES, CARD_NETWORKS } from './components/CardModal';
import dayjs from 'dayjs';

export default function CardPage() {
    const { token } = useAuth();
    const { message } = App.useApp();
    const queryClient = useQueryClient();

    // Filter states
    const [search, setSearch] = useState('');
    const [accountFilter, setAccountFilter] = useState<string>('');
    const [typeFilter, setTypeFilter] = useState<string>('');
    const [networkFilter, setNetworkFilter] = useState<string>('');
    const [statusFilter, setStatusFilter] = useState<string>('');

    // Debounced search states
    const [debouncedSearch, setDebouncedSearch] = useState('');
    const [debouncedAccount, setDebouncedAccount] = useState('');
    const [debouncedType, setDebouncedType] = useState('');
    const [debouncedNetwork, setDebouncedNetwork] = useState('');
    const [debouncedStatus, setDebouncedStatus] = useState('');

    // View mode: 'table' | 'grid'
    const [viewMode, setViewMode] = useState<'table' | 'grid'>('table');

    // Pagination states
    const [page, setPage] = useState(1);
    const [limit, setLimit] = useState(10);

    // Modal states
    const [isModalVisible, setIsModalVisible] = useState(false);
    const [modalMode, setModalMode] = useState<'create' | 'edit' | 'view'>('create');
    const [selectedCard, setSelectedCard] = useState<any>(null);

    // Debounce search
    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearch(search);
            setDebouncedAccount(accountFilter);
            setDebouncedType(typeFilter);
            setDebouncedNetwork(networkFilter);
            setDebouncedStatus(statusFilter);
            setPage(1);
        }, 500);
        return () => clearTimeout(timer);
    }, [search, accountFilter, typeFilter, networkFilter, statusFilter]);

    // Query accounts for filter
    const { data: accData } = useQuery({
        queryKey: ['accounts-filter', token],
        queryFn: () => apiService.getAllAccounts(token!, { limit: 100 }),
        enabled: !!token,
    });
    const accounts = accData?.data?.items || [];

    // Query cards
    const { data: cardData, isLoading, isFetching } = useQuery({
        queryKey: [
            'cards',
            page,
            limit,
            debouncedSearch,
            debouncedAccount,
            debouncedType,
            debouncedNetwork,
            debouncedStatus,
            token,
        ],
        queryFn: () =>
            apiService.getAllCards(token!, {
                page,
                limit,
                search: debouncedSearch || undefined,
                account_id: debouncedAccount || undefined,
                card_type: debouncedType || undefined,
                card_network: debouncedNetwork || undefined,
                is_active: debouncedStatus !== '' ? debouncedStatus === 'active' : undefined,
            }),
        enabled: !!token,
        placeholderData: (previousData) => previousData,
    });

    // Delete mutation
    const deleteMutation = useMutation({
        mutationFn: (id: string) => apiService.deleteCard(token!, id),
        onSuccess: () => {
            message.success('Xóa thẻ thanh toán thành công');
            queryClient.invalidateQueries({ queryKey: ['cards'] });
        },
        onError: (err: any) => {
            message.error(err?.message || 'Có lỗi xảy ra khi xóa thẻ thanh toán');
        },
    });

    const handleDelete = (item: any) => {
        Modal.confirm({
            title: 'Xác nhận xóa thẻ thanh toán',
            content: `Bạn có chắc chắn muốn xóa thẻ "${item.card_name}" (•••• ${item.last_4_digits || 'N/A'})?`,
            okText: 'Xóa',
            okType: 'danger',
            cancelText: 'Hủy',
            onOk: () => deleteMutation.mutate(item.id),
        });
    };

    const formatCurrency = (val: number) => {
        return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(val);
    };

    const getActionMenu = (record: any): MenuProps['items'] => [
        {
            key: 'view',
            icon: <EyeOutlined />,
            label: 'Xem chi tiết',
            onClick: () => {
                setSelectedCard(record);
                setModalMode('view');
                setIsModalVisible(true);
            },
        },
        {
            key: 'edit',
            icon: <EditOutlined />,
            label: 'Chỉnh sửa',
            onClick: () => {
                setSelectedCard(record);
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
                key: 'card_name',
                dataIndex: 'card_name',
                title: 'Tên thẻ',
                render: (name, record) => (
                    <div>
                        <div className="font-medium text-foreground">{name}</div>
                        <div className="text-xs font-mono text-muted-foreground">•••• {record.last_4_digits || '0000'}</div>
                    </div>
                ),
            },
            {
                key: 'network_type',
                title: 'Mạng & Loại thẻ',
                width: 170,
                render: (_, record) => (
                    <div className="flex items-center gap-1.5">
                        <Tag color="geekblue" className="uppercase font-semibold text-[11px]">
                            {record.card_network}
                        </Tag>
                        <Tag color={record.card_type === 'credit' ? 'gold' : 'cyan'} className="uppercase text-[11px]">
                            {record.card_type}
                        </Tag>
                    </div>
                ),
            },
            {
                key: 'account',
                title: 'Tài khoản liên kết',
                render: (_, record) => (
                    <div>
                        <div className="text-sm text-foreground">{record.account?.account_name || '—'}</div>
                        {record.account?.institution && (
                            <div className="text-xs text-muted-foreground">{record.account.institution.short_name || record.account.institution.name}</div>
                        )}
                    </div>
                ),
            },
            {
                key: 'credit_limit',
                dataIndex: 'credit_limit',
                title: 'Hạn mức tín dụng',
                width: 160,
                align: 'right',
                render: (limit, record) =>
                    record.card_type === 'credit' ? (
                        <span className="font-mono font-semibold text-sm text-primary">
                            {formatCurrency(limit || 0)}
                        </span>
                    ) : (
                        <span className="text-muted-foreground">—</span>
                    ),
            },
            {
                key: 'billing_cycle',
                title: 'Sao kê / Hạn trả',
                width: 140,
                align: 'center',
                render: (_, record) =>
                    record.card_type === 'credit' && (record.statement_date || record.payment_due_date) ? (
                        <span className="font-mono text-xs text-muted-foreground">
                            Ngày {record.statement_date || '—'} / {record.payment_due_date || '—'}
                        </span>
                    ) : (
                        <span className="text-muted-foreground">—</span>
                    ),
            },
            {
                key: 'expiry',
                title: 'Hết hạn',
                width: 100,
                align: 'center',
                render: (_, record) => (
                    <span className="font-mono text-xs">
                        {record.expiry_month && record.expiry_year
                            ? `${String(record.expiry_month).padStart(2, '0')}/${String(record.expiry_year).slice(-2)}`
                            : '—'}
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

    const items = cardData?.data?.items || [];
    const totalCount = cardData?.data?.total || 0;

    const handleReset = () => {
        setSearch('');
        setAccountFilter('');
        setTypeFilter('');
        setNetworkFilter('');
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
                            Tên thẻ hoặc 4 số cuối
                        </label>
                        <Input
                            placeholder="Tìm kiếm thẻ..."
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            prefix={<SearchOutlined className="text-muted-foreground w-4 h-4 mr-2" />}
                            className="bg-input"
                        />
                    </div>
                    <div className="flex flex-col gap-1">
                        <label className="font-mono text-xs font-medium text-muted-foreground uppercase tracking-wide">
                            Tài khoản liên kết
                        </label>
                        <Select
                            placeholder="Chọn tài khoản"
                            value={accountFilter}
                            onChange={(value) => setAccountFilter(value)}
                            showSearch
                            optionFilterProp="label"
                            options={[
                                { value: '', label: 'Tất cả' },
                                ...accounts.map((a: any) => ({
                                    value: a.id,
                                    label: a.account_name,
                                })),
                            ]}
                            className="w-full"
                        />
                    </div>
                    <div className="flex flex-col gap-1">
                        <label className="font-mono text-xs font-medium text-muted-foreground uppercase tracking-wide">
                            Loại thẻ
                        </label>
                        <Select
                            placeholder="Chọn loại thẻ"
                            value={typeFilter}
                            onChange={(value) => setTypeFilter(value)}
                            options={[
                                { value: '', label: 'Tất cả' },
                                ...CARD_TYPES.map((t) => ({
                                    value: t.value,
                                    label: t.label,
                                })),
                            ]}
                            className="w-full"
                        />
                    </div>
                    <div className="flex flex-col gap-1">
                        <label className="font-mono text-xs font-medium text-muted-foreground uppercase tracking-wide">
                            Mạng thanh toán
                        </label>
                        <Select
                            placeholder="Chọn mạng thẻ"
                            value={networkFilter}
                            onChange={(value) => setNetworkFilter(value)}
                            options={[
                                { value: '', label: 'Tất cả' },
                                ...CARD_NETWORKS.map((n) => ({
                                    value: n.value,
                                    label: n.label,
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
                            setSelectedCard(null);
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

            {/* Card Table / Grid */}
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
                        locale={{ emptyText: 'Không tìm thấy thẻ thanh toán nào.' }}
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
                                <Empty description="Không tìm thấy thẻ thanh toán nào." />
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
                                                <div>
                                                    <h3 className="font-semibold text-foreground text-sm m-0 line-clamp-1">
                                                        {item.card_name}
                                                    </h3>
                                                    <span className="font-mono text-xs font-bold text-foreground">
                                                        •••• {item.last_4_digits || '0000'}
                                                    </span>
                                                </div>
                                                <Dropdown menu={{ items: getActionMenu(item) }} trigger={['click']} placement="bottomRight">
                                                    <Button type="text" size="small" icon={<MoreOutlined />} className="text-muted-foreground" />
                                                </Dropdown>
                                            </div>

                                            <div className="flex items-center gap-1.5 my-2">
                                                <Tag color="geekblue" className="uppercase font-semibold text-[10px]">
                                                    {item.card_network}
                                                </Tag>
                                                <Tag color={item.card_type === 'credit' ? 'gold' : 'cyan'} className="uppercase text-[10px]">
                                                    {item.card_type}
                                                </Tag>
                                            </div>

                                            {item.card_type === 'credit' && (
                                                <div className="my-2 p-2 bg-surface-container-low rounded-lg border border-border/60">
                                                    <div className="text-[10px] text-muted-foreground uppercase">Hạn mức</div>
                                                    <div className="font-mono text-sm font-bold text-primary">
                                                        {formatCurrency(item.credit_limit || 0)}
                                                    </div>
                                                </div>
                                            )}

                                            <div className="text-xs text-muted-foreground space-y-0.5">
                                                <div>TK: {item.account?.account_name || '—'}</div>
                                                <div>Hạn: {item.expiry_month && item.expiry_year ? `${item.expiry_month}/${item.expiry_year}` : '—'}</div>
                                            </div>
                                        </div>

                                        <div className="pt-2.5 mt-3 border-t border-border/60 flex items-center justify-between text-xs">
                                            <span className="text-muted-foreground truncate max-w-[150px]">
                                                {item.account?.institution?.short_name || 'Ngân hàng'}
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

            {/* Card Modal */}
            <CardModal
                visible={isModalVisible}
                mode={modalMode}
                initialData={selectedCard}
                onClose={() => setIsModalVisible(false)}
            />
        </div>
    );
}
