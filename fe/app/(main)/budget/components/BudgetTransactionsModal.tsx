"use client";

import React, { useState, useEffect, useMemo } from 'react';
import {
    Modal,
    Table,
    Button,
    Input,
    Select,
    DatePicker,
    Tag,
    Progress,
    Tooltip,
    Badge,
    Empty,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
    SearchOutlined,
    UndoOutlined,
    WalletOutlined,
    CalendarOutlined,
    PlusOutlined,
    WarningOutlined,
    CheckCircleOutlined,
    CloseCircleOutlined,
    TagOutlined,
    FileTextOutlined,
} from '@ant-design/icons';
import { useQuery } from '@tanstack/react-query';
import dayjs from 'dayjs';
import { PiggyBank, ArrowDownRight, ArrowUpRight, TrendingUp, AlertTriangle } from 'lucide-react';

import { apiService } from '@/lib/api';
import { useAuth } from '@/components/provider/AuthProvider';
import { useIsMobile } from '@/hooks/use-mobile';

const { RangePicker } = DatePicker;

interface BudgetTransactionsModalProps {
    visible: boolean;
    budget: any;
    onClose: () => void;
    onAddTransaction?: (budget: any) => void;
}

export default function BudgetTransactionsModal({
    visible,
    budget,
    onClose,
    onAddTransaction,
}: BudgetTransactionsModalProps) {
    const isMobile = useIsMobile();
    const { token } = useAuth();

    // Filters
    const [search, setSearch] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');
    const [typeFilter, setTypeFilter] = useState<string>('');
    const [categoryFilter, setCategoryFilter] = useState<string>('');
    const [dateRange, setDateRange] = useState<[dayjs.Dayjs | null, dayjs.Dayjs | null] | null>(null);
    const [page, setPage] = useState(1);
    const [limit, setLimit] = useState(10);

    // Debounce search
    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearch(search);
            setPage(1);
        }, 350);
        return () => clearTimeout(timer);
    }, [search]);

    // Reset filters when modal opens with a new budget
    useEffect(() => {
        if (visible && budget) {
            setSearch('');
            setDebouncedSearch('');
            setTypeFilter('');
            setCategoryFilter('');
            setDateRange(null);
            setPage(1);
        }
    }, [visible, budget?.id]);

    const startDateStr = dateRange && dateRange[0] ? dateRange[0].format('YYYY-MM-DD') : undefined;
    const endDateStr = dateRange && dateRange[1] ? dateRange[1].format('YYYY-MM-DD') : undefined;

    // Query budget transactions
    const { data: responseData, isLoading, isFetching } = useQuery({
        queryKey: [
            'budgetTransactions',
            budget?.id,
            page,
            limit,
            debouncedSearch,
            typeFilter,
            categoryFilter,
            startDateStr,
            endDateStr,
            token,
        ],
        queryFn: () =>
            apiService.getBudgetTransactions(token!, budget.id, {
                page,
                limit,
                search: debouncedSearch || undefined,
                type: typeFilter || undefined,
                category_id: categoryFilter || undefined,
                start_date: startDateStr,
                end_date: endDateStr,
            }),
        enabled: !!token && !!budget?.id && visible,
        placeholderData: (prev) => prev,
    });

    const summaryData = responseData?.data || responseData;
    const budgetInfo = summaryData?.budget || budget;
    const transactionItems = summaryData?.items || [];
    const totalTransactions = summaryData?.total || 0;
    const totalSpent = Number(summaryData?.total_spent || 0);
    const amountLimit = Number(summaryData?.amount_limit || budgetInfo?.amount_limit || 0);
    const remainingAmount = Number(summaryData?.remaining_amount ?? (amountLimit - totalSpent));
    const spentPercentage = summaryData?.spent_percentage !== undefined
        ? Number(summaryData.spent_percentage)
        : (amountLimit > 0 ? (totalSpent / amountLimit) * 100 : 0);

    const isExceeded = summaryData?.is_exceeded ?? (totalSpent > amountLimit);
    const isAlert = summaryData?.is_alert ?? (budgetInfo?.alert_enabled && spentPercentage >= (budgetInfo?.alert_threshold || 80));

    const formatCurrency = (val: number) => {
        return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(val);
    };

    const handleReset = () => {
        setSearch('');
        setDebouncedSearch('');
        setTypeFilter('');
        setCategoryFilter('');
        setDateRange(null);
        setPage(1);
    };

    // Columns for table
    const columns: ColumnsType<any> = useMemo(
        () => [
            {
                title: 'STT',
                key: 'stt',
                width: 55,
                align: 'center',
                render: (_, __, index) => (page - 1) * limit + index + 1,
            },
            {
                title: 'Mã GD',
                dataIndex: 'code',
                key: 'code',
                width: 130,
                render: (code: string) => (
                    <span className="font-mono text-xs font-semibold bg-surface-container px-2 py-0.5 rounded text-on-surface">
                        {code}
                    </span>
                ),
            },
            {
                title: 'Tên giao dịch',
                key: 'name',
                render: (_, record) => (
                    <div className="flex flex-col">
                        <span className="font-semibold text-foreground text-sm">{record.name}</span>
                        {record.description && (
                            <span className="text-xs text-muted-foreground line-clamp-1">
                                {record.description}
                            </span>
                        )}
                    </div>
                ),
            },
            {
                title: 'Danh mục',
                key: 'category',
                width: 160,
                render: (_, record) => {
                    const cat = record.category;
                    if (!cat) return <span className="text-muted-foreground text-xs">—</span>;
                    return (
                        <Tag color="geekblue" className="text-xs font-medium">
                            {cat.name}
                        </Tag>
                    );
                },
            },
            {
                title: 'Loại',
                key: 'type',
                width: 110,
                align: 'center',
                render: (_, record) => {
                    if (record.type === 'expense') {
                        return (
                            <Tag color="error" className="flex items-center gap-1 w-fit mx-auto text-xs">
                                <ArrowDownRight className="w-3 h-3" /> Chi tiêu
                            </Tag>
                        );
                    }
                    if (record.type === 'income') {
                        return (
                            <Tag color="success" className="flex items-center gap-1 w-fit mx-auto text-xs">
                                <ArrowUpRight className="w-3 h-3" /> Thu nhập
                            </Tag>
                        );
                    }
                    return <Tag color="default">{record.type}</Tag>;
                },
            },
            {
                title: 'Số tiền',
                key: 'amount',
                align: 'right',
                width: 150,
                render: (_, record) => {
                    const isExpense = record.type === 'expense';
                    return (
                        <span
                            className={`font-mono font-bold text-sm ${
                                isExpense ? 'text-destructive' : 'text-emerald-600'
                            }`}
                        >
                            {isExpense ? '-' : '+'} {formatCurrency(record.amount)}
                        </span>
                    );
                },
            },
            {
                title: 'Thời gian',
                key: 'created_at',
                width: 130,
                align: 'center',
                render: (_, record) => (
                    <span className="font-mono text-xs text-muted-foreground">
                        {record.created_at ? dayjs(record.created_at).format('DD/MM/YYYY') : '—'}
                    </span>
                ),
            },
            {
                title: 'Trạng thái',
                key: 'status',
                width: 110,
                align: 'center',
                render: (_, record) => {
                    return record.status === 'active' ? (
                        <Tag color="success">Hoạt động</Tag>
                    ) : (
                        <Tag color="default">Khóa</Tag>
                    );
                },
            },
        ],
        [page, limit]
    );

    if (!budget) return null;

    const progressStatus = isExceeded ? 'exception' : (isAlert ? 'normal' : 'success');
    const progressStrokeColor = isExceeded ? '#BA1A1A' : (isAlert ? '#FFB74D' : '#8BC34A');

    return (
        <Modal
            open={visible}
            onCancel={onClose}
            width={1000}
            footer={null}
            centered
            className="budget-transactions-modal"
            styles={{
                body: {
                    maxHeight: isMobile ? 'calc(100dvh - 180px)' : '800px',
                    overflowY: 'auto',
                }
            }}
            title={
                <div className="flex items-center gap-3 pb-3 border-b border-border">
                    <div className="w-10 h-10 rounded-xl bg-primary-container/25 flex items-center justify-center text-primary text-xl">
                        {budgetInfo.icon ? budgetInfo.icon : <PiggyBank className="w-5 h-5 text-primary" />}
                    </div>
                    <div>
                        <div className="flex items-center gap-2">
                            <h2 className="text-lg font-bold text-foreground m-0">{budgetInfo.name}</h2>
                            <span className="font-mono text-xs font-semibold bg-surface-container px-2 py-0.5 rounded text-on-surface">
                                {budgetInfo.code}
                            </span>
                            <Tag color={budgetInfo.owner_type === 'group' ? 'purple' : 'blue'} className="text-xs">
                                {budgetInfo.owner_type === 'group' ? 'Quỹ nhóm' : 'Quỹ cá nhân'}
                            </Tag>
                        </div>
                        <p className="text-xs text-muted-foreground m-0 mt-0.5">
                            Chu kỳ: <strong className="text-foreground">{budgetInfo.period_type}</strong> · Hiệu lực:{' '}
                            <span className="font-mono">
                                {budgetInfo.start_date ? dayjs(budgetInfo.start_date).format('DD/MM/YYYY') : '—'} -{' '}
                                {budgetInfo.end_date ? dayjs(budgetInfo.end_date).format('DD/MM/YYYY') : '—'}
                            </span>
                        </p>
                    </div>
                </div>
            }
        >
            <div className="flex flex-col gap-5 pt-3">
                {/* KPI Summary Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                    {/* Hạn mức */}
                    <div className="p-4 rounded-xl bg-surface-container-low border border-border flex flex-col justify-between">
                        <div className="flex items-center justify-between text-xs text-muted-foreground">
                            <span className="font-medium uppercase tracking-wide">Hạn mức ngân sách</span>
                            <PiggyBank className="w-4 h-4 text-primary" />
                        </div>
                        <div className="mt-2">
                            <div className="font-mono text-xl font-bold text-foreground">
                                {formatCurrency(amountLimit)}
                            </div>
                            <div className="text-[11px] text-muted-foreground mt-0.5">
                                Phạm vi: {budgetInfo.scope_type === 'all' ? 'Toàn bộ chi tiêu' : `${budgetInfo.categories?.length || 0} danh mục`}
                            </div>
                        </div>
                    </div>

                    {/* Đã chi tiêu */}
                    <div className={`p-4 rounded-xl border flex flex-col justify-between ${
                        isExceeded
                            ? 'bg-red-50/60 border-destructive/30'
                            : isAlert
                            ? 'bg-amber-50/60 border-amber-300'
                            : 'bg-surface-container-low border-border'
                    }`}>
                        <div className="flex items-center justify-between text-xs text-muted-foreground">
                            <span className="font-medium uppercase tracking-wide">Đã chi tiêu thực tế</span>
                            {isExceeded ? (
                                <AlertTriangle className="w-4 h-4 text-destructive" />
                            ) : isAlert ? (
                                <WarningOutlined className="w-4 h-4 text-amber-500" />
                            ) : (
                                <TrendingUp className="w-4 h-4 text-primary" />
                            )}
                        </div>
                        <div className="mt-2">
                            <div className={`font-mono text-xl font-bold ${
                                isExceeded ? 'text-destructive' : (isAlert ? 'text-amber-600' : 'text-foreground')
                            }`}>
                                {formatCurrency(totalSpent)}
                            </div>
                            <div className="text-[11px] text-muted-foreground mt-0.5">
                                {totalTransactions} giao dịch được ghi nhận
                            </div>
                        </div>
                    </div>

                    {/* Còn lại */}
                    <div className={`p-4 rounded-xl border flex flex-col justify-between ${
                        remainingAmount < 0
                            ? 'bg-red-50/60 border-destructive/30'
                            : 'bg-surface-container-low border-border'
                    }`}>
                        <div className="flex items-center justify-between text-xs text-muted-foreground">
                            <span className="font-medium uppercase tracking-wide">Số tiền còn lại</span>
                            <WalletOutlined className="text-primary" />
                        </div>
                        <div className="mt-2">
                            <div className={`font-mono text-xl font-bold ${
                                remainingAmount < 0 ? 'text-destructive' : 'text-emerald-700'
                            }`}>
                                {formatCurrency(remainingAmount)}
                            </div>
                            <div className="text-[11px] text-muted-foreground mt-0.5">
                                {isExceeded ? (
                                    <span className="text-destructive font-semibold">⚠️ Vượt hạn mức {formatCurrency(Math.abs(remainingAmount))}</span>
                                ) : (
                                    <span>Khả dụng cho chu kỳ này</span>
                                )}
                            </div>
                        </div>
                    </div>
                </div>

                {/* Progress Bar & Status Banner */}
                <div className="p-4 rounded-xl bg-card border border-border">
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 mb-2">
                        <div className="flex items-center gap-2">
                            <span className="text-xs font-semibold text-foreground uppercase tracking-wide">
                                Tiến độ sử dụng ngân sách:
                            </span>
                            <span className="font-mono text-sm font-bold text-foreground">
                                {spentPercentage.toFixed(1)}%
                            </span>
                        </div>
                        <div>
                            {isExceeded ? (
                                <Tag color="error" className="font-semibold">
                                    <CloseCircleOutlined /> Đã vượt ngân sách ({spentPercentage.toFixed(1)}%)
                                </Tag>
                            ) : isAlert ? (
                                <Tag color="warning" className="font-semibold">
                                    <WarningOutlined /> Cảnh báo chi tiêu (≥ {budgetInfo.alert_threshold || 80}%)
                                </Tag>
                            ) : (
                                <Tag color="success" className="font-semibold">
                                    <CheckCircleOutlined /> Trong mức an toàn
                                </Tag>
                            )}
                        </div>
                    </div>
                    <Progress
                        percent={Math.min(Math.round(spentPercentage), 100)}
                        status={progressStatus as any}
                        strokeColor={progressStrokeColor}
                        showInfo={false}
                        size={['100%', 10]}
                        className="m-0"
                    />
                </div>

                {/* Filter Toolbar */}
                <div className="p-3.5 rounded-xl bg-surface-container-low border border-border flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2.5 flex-1">
                        <Input
                            placeholder="Tìm kiếm giao dịch..."
                            prefix={<SearchOutlined className="text-muted-foreground mr-1" />}
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            allowClear
                            size="middle"
                            className="bg-input rounded-lg"
                        />

                        <Select
                            placeholder="Loại giao dịch"
                            value={typeFilter || undefined}
                            onChange={(val) => {
                                setTypeFilter(val || '');
                                setPage(1);
                            }}
                            allowClear
                            size="middle"
                            options={[
                                { value: '', label: 'Tất cả loại GD' },
                                { value: 'expense', label: 'Chi tiêu' },
                                { value: 'income', label: 'Thu nhập' },
                            ]}
                            className="w-full"
                        />

                        {budgetInfo.categories && budgetInfo.categories.length > 0 && (
                            <Select
                                placeholder="Danh mục"
                                value={categoryFilter || undefined}
                                onChange={(val) => {
                                    setCategoryFilter(val || '');
                                    setPage(1);
                                }}
                                allowClear
                                size="middle"
                                options={[
                                    { value: '', label: 'Tất cả danh mục' },
                                    ...budgetInfo.categories.map((c: any) => ({
                                        value: c.id,
                                        label: c.name,
                                    })),
                                ]}
                                className="w-full"
                            />
                        )}

                        <RangePicker
                            placeholder={['Từ ngày', 'Đến ngày']}
                            value={dateRange}
                            onChange={(dates) => {
                                setDateRange(dates as any);
                                setPage(1);
                            }}
                            size="middle"
                            className="bg-input rounded-lg w-full"
                        />
                    </div>

                    <div className="flex items-center gap-2 justify-end">
                        <Button
                            onClick={handleReset}
                            icon={<UndoOutlined />}
                            size="middle"
                            className="rounded-lg"
                        >
                            Làm mới
                        </Button>
                        {onAddTransaction && (
                            <Button
                                type="primary"
                                icon={<PlusOutlined />}
                                size="middle"
                                onClick={() => {
                                    onClose();
                                    onAddTransaction(budgetInfo);
                                }}
                                className="bg-primary-container text-on-primary-container font-semibold rounded-lg border-0 hover:opacity-90 active:scale-[.98]"
                            >
                                Thêm GD
                            </Button>
                        )}
                    </div>
                </div>

                {/* Transactions Table */}
                <div className="rounded-xl border border-border overflow-hidden bg-card">
                    <Table
                        columns={columns}
                        dataSource={transactionItems}
                        loading={isLoading || isFetching}
                        rowKey="id"
                        size="small"
                        bordered
                        locale={{
                            emptyText: (
                                <Empty
                                    image={Empty.PRESENTED_IMAGE_SIMPLE}
                                    description="Không có giao dịch nào được ghi nhận trong quỹ này cho phạm vi và thời gian đã chọn."
                                />
                            ),
                        }}
                        scroll={{ x: 'max-content', y: 360 }}
                        pagination={{
                            current: page,
                            pageSize: limit,
                            total: totalTransactions,
                            onChange: (p, s) => {
                                setPage(p);
                                setLimit(s);
                            },
                            showSizeChanger: true,
                            pageSizeOptions: ['5', '10', '20', '50'],
                            showTotal: (total, range) =>
                                `Hiển thị ${range[0]}-${range[1]} / tổng số ${total} giao dịch`,
                        }}
                    />
                </div>

                {/* Footer Action */}
                <div className="flex justify-end pt-1">
                    <Button onClick={onClose} size="middle" className="rounded-xl px-5">
                        Đóng
                    </Button>
                </div>
            </div>
        </Modal>
    );
}
