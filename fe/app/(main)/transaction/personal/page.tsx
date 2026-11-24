"use client";
import RecordCard from '@/components/common/RecordCard';
import ListTable from '@/components/common/ListTable';

import React, { useState, useEffect, useMemo } from 'react';
import { WalletOutlined, SearchOutlined, PlusOutlined, UndoOutlined, MoreOutlined, EditOutlined, EyeOutlined, DeleteOutlined } from '@ant-design/icons';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Button, Input, Switch, Dropdown, Modal, Select, Tag, App } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import type { MenuProps } from 'antd';
import TransactionModal from '../components/TransactionModal';
import dayjs from 'dayjs';
import { apiService } from '@/lib/api';
import { useAuth } from '@/components/provider/AuthProvider';
import SearchFilterCard from '@/components/common/SearchFilterCard';

export default function PersonalTransactionsPage() {
    const { token } = useAuth();
    const { message } = App.useApp();
    const queryClient = useQueryClient();

    // Filter states
    const [search, setSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState<string>('');
    const [typeFilter, setTypeFilter] = useState<string>('');
    const [categoryFilter, setCategoryFilter] = useState<string>('');

    // Debounced search states
    const [debouncedSearch, setDebouncedSearch] = useState('');
    const [debouncedStatus, setDebouncedStatus] = useState('');

    // Pagination states
    const [page, setPage] = useState(1);
    const [limit, setLimit] = useState(10);

    // Modal states
    const [isModalVisible, setIsModalVisible] = useState(false);
    const [modalMode, setModalMode] = useState<'create' | 'edit' | 'view'>('create');
    const [selectedTransaction, setSelectedTransaction] = useState<any>(null);

    // Debounce search
    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearch(search);
            setDebouncedStatus(statusFilter);
            setPage(1);
        }, 500);
        return () => clearTimeout(timer);
    }, [search, statusFilter]);

    // Fetch user categories for filter
    const { data: categoriesData } = useQuery({
        queryKey: ['personalCategoriesForFilter', token],
        queryFn: () => apiService.getAllCategories(token!, { owner_type: 'user', limit: 100 }),
        enabled: !!token,
    });
    const categoriesList = categoriesData?.items || categoriesData?.data?.items || (Array.isArray(categoriesData?.data) ? categoriesData.data : []);

    // Query personal transactions
    const { data: txData, isLoading, isFetching } = useQuery({
        queryKey: ['personalTransactions', page, limit, debouncedSearch, debouncedStatus, typeFilter, categoryFilter, token],
        queryFn: () =>
            apiService.getAllTransactions(token!, {
                owner_type: 'user',
                page,
                limit,
                search: debouncedSearch || undefined,
                status: debouncedStatus || undefined,
                type: typeFilter || undefined,
                category_id: categoryFilter || undefined,
            }),
        enabled: !!token,
        placeholderData: (previousData) => previousData,
    });

    // Delete mutation
    const deleteMutation = useMutation({
        mutationFn: (id: string) => apiService.deleteTransaction(token!, id),
        onSuccess: () => {
            message.success('Xóa giao dịch cá nhân thành công');
            queryClient.invalidateQueries({ queryKey: ['personalTransactions'] });
        },
        onError: (err: any) => {
            message.error(err?.message || 'Có lỗi xảy ra khi xóa giao dịch');
        },
    });

    const handleDelete = (transaction: any) => {
        if (transaction.status === 'completed') {
            message.warning('Giao dịch đã hoàn thành không thể xóa');
            return;
        }
        Modal.confirm({
            title: 'Xác nhận xóa giao dịch',
            content: `Bạn có chắc chắn muốn xóa giao dịch "${transaction.name}" (${transaction.code})?`,
            okText: 'Xóa',
            okType: 'danger',
            cancelText: 'Hủy',
            onOk: () => deleteMutation.mutate(transaction.id),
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
                setSelectedTransaction(record);
                setModalMode('view');
                setIsModalVisible(true);
            },
        },
        {
            key: 'edit',
            icon: <EditOutlined />,
            label: 'Chỉnh sửa',
            disabled: record.status === 'completed',
            title: record.status === 'completed' ? 'Giao dịch đã hoàn thành không thể chỉnh sửa' : undefined,
            onClick: () => {
                if (record.status === 'completed') return;
                setSelectedTransaction(record);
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
            disabled: record.status === 'completed',
            title: record.status === 'completed' ? 'Giao dịch đã hoàn thành không thể xóa' : undefined,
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
                title: 'Mã giao dịch',
                render: (text) => <span className="font-mono text-sm">{text}</span>,
            },
            {
                key: 'name',
                dataIndex: 'name',
                title: 'Tên giao dịch',
                render: (text) => <span className="font-medium text-foreground">{text}</span>,
            },
            {
                key: 'description',
                dataIndex: 'description',
                title: 'Mô tả',
                render: (text: string) => <span className="text-muted-foreground">{text || '—'}</span>,
            },
            {
                key: 'type',
                dataIndex: 'type',
                title: 'Loại',
                render: (type: string) => {
                    switch (type) {
                        case 'income':
                            return <Tag color="success">Thu nhập</Tag>;
                        case 'expense':
                            return <Tag color="error">Chi tiêu</Tag>;
                        case 'transfer':
                            return <Tag color="processing">Chuyển khoản</Tag>;
                        case 'refund':
                            return <Tag color="cyan">Hoàn tiền</Tag>;
                        case 'group_deposit':
                            return <Tag color="purple">Nạp quỹ nhóm</Tag>;
                        case 'goal_deposit':
                            return <Tag color="gold">Nạp mục tiêu</Tag>;
                        case 'adjustment':
                            return <Tag color="warning">Điều chỉnh</Tag>;
                        default:
                            return <Tag>{type}</Tag>;
                    }
                },
            },
            {
                key: 'category',
                dataIndex: 'category',
                title: 'Danh mục',
                render: (cat: any) => <span>{cat?.name || '—'}</span>,
            },
            {
                key: 'amount',
                dataIndex: 'amount',
                title: 'Số tiền',
                align: 'right',
                render: (amount: number, record: any) => {
                    const isIncome = record.type === 'income';
                    const isExpense = record.type === 'expense';
                    return (
                        <span
                            className={`font-mono font-semibold ${
                                isIncome ? 'text-green-600' : isExpense ? 'text-red-600' : 'text-blue-600'
                            }`}
                        >
                            {isIncome ? '+' : isExpense ? '-' : ''}
                            {formatCurrency(amount)}
                        </span>
                    );
                },
            },
            {
                key: 'status',
                title: 'Trạng thái',
                align: 'center',
                render: (_, record) => {
                    switch (record.status) {
                        case 'completed':
                            return <Tag color="success">Hoàn thành</Tag>;
                        case 'pending':
                            return <Tag color="warning">Chờ xử lý</Tag>;
                        case 'cancelled':
                            return <Tag color="error">Đã hủy</Tag>;
                        case 'reversed':
                            return <Tag color="default">Hoàn tác</Tag>;
                        default:
                            return <Tag>{record.status}</Tag>;
                    }
                },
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

    const items = Array.isArray(txData?.data)
        ? txData.data
        : txData?.data?.data || txData?.data?.items || txData?.items || [];
    const totalCount = txData?.data?.total || txData?.data?.total_count || txData?.total || items.length || 0;

    const handleReset = () => {
        setSearch('');
        setStatusFilter('');
        setTypeFilter('');
        setCategoryFilter('');
        setPage(1);
    };

    return (
        <div className="flex flex-col gap-6 w-full animate-in fade-in zoom-in-95 duration-300">
            {/* Filters & Search */}
            <SearchFilterCard>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 mb-4 mt-2">
                    <div className="flex flex-col gap-1">
                        <label className="font-mono text-xs font-medium text-muted-foreground uppercase tracking-wide">
                            Tên hoặc mã giao dịch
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
                            Loại giao dịch
                        </label>
                        <Select
                            value={typeFilter}
                            onChange={(value) => setTypeFilter(value)}
                            options={[
                                { value: '', label: 'Tất cả' },
                                { value: 'expense', label: 'Chi tiêu' },
                                { value: 'income', label: 'Thu nhập' },
                                { value: 'transfer', label: 'Chuyển khoản' },
                                { value: 'refund', label: 'Hoàn tiền' },
                                { value: 'group_deposit', label: 'Nạp quỹ nhóm' },
                                { value: 'goal_deposit', label: 'Nạp mục tiêu' },
                                { value: 'adjustment', label: 'Điều chỉnh' },
                            ]}
                            className="w-full"
                        />
                    </div>
                    <div className="flex flex-col gap-1">
                        <label className="font-mono text-xs font-medium text-muted-foreground uppercase tracking-wide">
                            Danh mục
                        </label>
                        <Select
                            value={categoryFilter}
                            onChange={(value) => setCategoryFilter(value)}
                            options={[
                                { value: '', label: 'Tất cả' },
                                ...categoriesList.map((c: any) => ({
                                    value: c.id,
                                    label: c.name,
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
                                { value: 'completed', label: 'Hoàn thành' },
                                { value: 'pending', label: 'Chờ xử lý' },
                                { value: 'cancelled', label: 'Đã hủy' },
                                { value: 'reversed', label: 'Hoàn tác' },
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
                            setSelectedTransaction(null);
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

            {/* Transaction Table */}
            <div className="w-full p-4 bg-card rounded shadow-sm border border-border">
                <ListTable
                    renderCard={(item) => {
                        const typeLabels: Record<string, string> = { income: 'Thu nhập', expense: 'Chi tiêu', transfer: 'Chuyển khoản', refund: 'Hoàn tiền', group_deposit: 'Nạp quỹ nhóm', goal_deposit: 'Nạp mục tiêu', adjustment: 'Điều chỉnh' };
                        const statuses: Record<string, { label: string; color: string }> = {
                            completed: { label: 'Hoàn thành', color: 'success' },
                            pending: { label: 'Chờ xử lý', color: 'warning' },
                            cancelled: { label: 'Đã hủy', color: 'error' },
                            reversed: { label: 'Hoàn tác', color: 'default' },
                        };
                        const status = statuses[item.status];
                        return <RecordCard icon={<WalletOutlined />} title={item.name}
                            tone={item.type === 'expense' ? 'expense' : item.type === 'income' ? 'income' : 'neutral'}
                            subtitle={[typeLabels[item.type] || item.type, item.category?.name].filter(Boolean).join(' · ')}
                            value={(item.type === 'income' ? '+' : item.type === 'expense' ? '−' : '') + formatCurrency(item.amount)}
                            status={<Tag color={status?.color}>{status?.label || item.status}</Tag>}
                            code={item.code} date={item.created_at ? dayjs(item.created_at).format('DD/MM/YYYY') : '—'}
                            actions={<Dropdown menu={{ items: getActionMenu(item) }} trigger={['click']} placement="bottomRight"><Button type="text" size="small" aria-label="Thao tác giao dịch" icon={<MoreOutlined />} /></Dropdown>} />;
                    }}
                    columns={columns}
                    dataSource={items}
                    loading={isLoading || isFetching}
                    rowKey="id"
                    bordered
                    size="middle"
                    locale={{ emptyText: 'Không tìm thấy giao dịch nào.' }}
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

            {/* Transaction Modal */}
            <TransactionModal
                visible={isModalVisible}
                mode={modalMode}
                ownerType="user"
                initialData={selectedTransaction}
                onClose={() => setIsModalVisible(false)}
            />
        </div>
    );
}

