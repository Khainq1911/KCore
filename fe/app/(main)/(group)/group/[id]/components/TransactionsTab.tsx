"use client";

import React, { useState, useMemo } from 'react';
import { Table, Button, Input, Select, Tag, Tooltip, App, Modal } from 'antd';
import { PlusOutlined, SearchOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiService } from '@/lib/api';
import { useAuth } from '@/components/provider/AuthProvider';
import TransactionModal from '@/app/(main)/transaction/components/TransactionModal';
import dayjs from 'dayjs';

interface TransactionsTabProps {
    groupId: string;
}

export default function TransactionsTab({ groupId }: TransactionsTabProps) {
    const { token, user } = useAuth();
    const { message } = App.useApp();
    const queryClient = useQueryClient();

    // Filter states
    const [search, setSearch] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');
    const [typeFilter, setTypeFilter] = useState<string>('');
    const [categoryFilter, setCategoryFilter] = useState<string>('');
    const [statusFilter, setStatusFilter] = useState<string>('');
    const [page, setPage] = useState(1);
    const [limit, setLimit] = useState(10);

    // Modal states
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [modalMode, setModalMode] = useState<'create' | 'edit' | 'view'>('create');
    const [selectedTx, setSelectedTx] = useState<any>(null);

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

    // Fetch categories for this group
    const { data: categoriesData } = useQuery({
        queryKey: ['groupCategoriesForTxTab', groupId, token],
        queryFn: () =>
            apiService.getAllCategories(token!, {
                owner_type: 'group',
                group_id: groupId,
                limit: 100,
            }),
        enabled: !!token && !!groupId,
    });
    const categoriesList = categoriesData?.items || categoriesData?.data?.items || (Array.isArray(categoriesData?.data) ? categoriesData.data : []);

    // Fetch transactions for this group
    const { data: txData, isLoading } = useQuery({
        queryKey: ['groupTransactions', groupId, page, limit, debouncedSearch, typeFilter, categoryFilter, statusFilter, token],
        queryFn: () =>
            apiService.getAllTransactions(token!, {
                owner_type: 'group',
                group_id: groupId,
                page,
                limit,
                search: debouncedSearch || undefined,
                type: typeFilter || undefined,
                category_id: categoryFilter || undefined,
                status: statusFilter || undefined,
            }),
        enabled: !!token && !!groupId,
    });

    // Delete mutation
    const deleteMutation = useMutation({
        mutationFn: (id: string) => apiService.deleteTransaction(token!, id),
        onSuccess: () => {
            message.success('Đã xóa giao dịch');
            queryClient.invalidateQueries({ queryKey: ['groupTransactions', groupId] });
        },
        onError: (err: any) => {
            message.error(err?.message || 'Có lỗi xảy ra khi xóa giao dịch');
        },
    });

    const handleDelete = (record: any) => {
        Modal.confirm({
            title: 'Xóa giao dịch',
            content: `Bạn có chắc chắn muốn xóa giao dịch "${record.name}" (${record.code})?`,
            okText: 'Xóa',
            cancelText: 'Hủy',
            okButtonProps: { danger: true },
            onOk: () => deleteMutation.mutate(record.id),
        });
    };

    const formatCurrency = (val: number) => {
        return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(val);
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
            title: 'Mã giao dịch',
            dataIndex: 'code',
            key: 'code',
            render: (code: string) => (
                <span className="font-mono text-xs font-semibold bg-surface-container px-2 py-1 rounded text-on-surface">
                    {code}
                </span>
            ),
        },
        {
            title: 'Tên giao dịch',
            dataIndex: 'name',
            key: 'name',
            render: (name: string) => <span className="font-semibold text-foreground">{name}</span>,
        },
        {
            title: 'Loại',
            dataIndex: 'type',
            key: 'type',
            render: (type: string) => {
                switch (type) {
                    case 'income':
                        return <Tag color="success">Thu nhập</Tag>;
                    case 'expense':
                        return <Tag color="error">Chi tiêu</Tag>;
                    case 'transfer':
                        return <Tag color="processing">Chuyển khoản</Tag>;
                    default:
                        return <Tag>{type}</Tag>;
                }
            },
        },
        {
            title: 'Danh mục',
            dataIndex: 'category',
            key: 'category',
            render: (cat: any) => <span>{cat?.name || '—'}</span>,
        },
        {
            title: 'Số tiền',
            dataIndex: 'amount',
            key: 'amount',
            align: 'right' as const,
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
                    <Tooltip title="Chỉnh sửa giao dịch">
                        <Button
                            type="text"
                            icon={<EditOutlined />}
                            onClick={() => {
                                setSelectedTx(record);
                                setModalMode('edit');
                                setIsModalOpen(true);
                            }}
                            className="text-primary hover:text-primary-container"
                        />
                    </Tooltip>

                    {isGroupOwner ? (
                        <Tooltip title="Xóa giao dịch (chỉ trưởng nhóm)">
                            <Button
                                type="text"
                                danger
                                icon={<DeleteOutlined />}
                                onClick={() => handleDelete(record)}
                            />
                        </Tooltip>
                    ) : (
                        <Tooltip title="Chỉ trưởng nhóm mới có quyền xóa giao dịch nhóm">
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

    const rawList = Array.isArray(txData?.data)
        ? txData.data
        : txData?.data?.items || txData?.items || txData?.data?.data || [];
    const totalCount = txData?.data?.total || txData?.total || rawList.length || 0;

    return (
        <div className="flex flex-col gap-4">
            {/* Header controls */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-surface-container-low p-4 rounded border border-border">
                <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
                    <Input
                        placeholder="Tìm kiếm giao dịch..."
                        prefix={<SearchOutlined className="text-muted-foreground" />}
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        allowClear
                        className="w-full sm:w-64"
                    />

                    <Select
                        placeholder="Loại giao dịch"
                        value={typeFilter || undefined}
                        onChange={(val) => {
                            setTypeFilter(val || '');
                            setPage(1);
                        }}
                        allowClear
                        className="w-full sm:w-36"
                        options={[
                            { value: 'expense', label: 'Chi tiêu' },
                            { value: 'income', label: 'Thu nhập' },
                            { value: 'transfer', label: 'Chuyển khoản' },
                        ]}
                    />

                    <Select
                        placeholder="Danh mục"
                        value={categoryFilter || undefined}
                        onChange={(val) => {
                            setCategoryFilter(val || '');
                            setPage(1);
                        }}
                        allowClear
                        className="w-full sm:w-36"
                        options={categoriesList.map((c: any) => ({
                            value: c.id,
                            label: c.name,
                        }))}
                    />

                    <Select
                        placeholder="Trạng thái"
                        value={statusFilter || undefined}
                        onChange={(val) => {
                            setStatusFilter(val || '');
                            setPage(1);
                        }}
                        allowClear
                        className="w-full sm:w-32"
                        options={[
                            { value: 'active', label: 'Hoạt động' },
                            { value: 'inactive', label: 'Tạm ngưng' },
                        ]}
                    />
                </div>

                <Button
                    type="primary"
                    icon={<PlusOutlined />}
                    onClick={() => {
                        setSelectedTx(null);
                        setModalMode('create');
                        setIsModalOpen(true);
                    }}
                >
                    Thêm giao dịch
                </Button>
            </div>

            {/* Table list */}
            <Table
                columns={columns}
                dataSource={rawList}
                rowKey="id"
                loading={isLoading}
                pagination={{
                    current: page,
                    pageSize: limit,
                    total: totalCount,
                    showSizeChanger: true,
                    pageSizeOptions: ['10', '20', '50'],
                    onChange: (p, l) => {
                        setPage(p);
                        setLimit(l);
                    },
                    showTotal: (total, range) => `Hiển thị ${range[0]}-${range[1]} / tổng số ${total} giao dịch`,
                }}
                className="border border-border rounded overflow-hidden"
            />

            {/* Modal */}
            <TransactionModal
                visible={isModalOpen}
                mode={modalMode}
                ownerType="group"
                groupId={groupId}
                initialData={selectedTx}
                onClose={() => {
                    setIsModalOpen(false);
                    setSelectedTx(null);
                }}
            />
        </div>
    );
}
