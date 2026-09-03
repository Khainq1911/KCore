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
import { Button, Input, Table, Switch, Dropdown, Modal, Select, Tag, App, Avatar, Segmented, Card, Empty, Pagination } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import type { MenuProps } from 'antd';
import InstitutionModal from './components/InstitutionModal';
import dayjs from 'dayjs';
import { Building2, ExternalLink, Globe } from 'lucide-react';

export default function InstitutionPage() {
    const { token } = useAuth();
    const { message } = App.useApp();
    const queryClient = useQueryClient();

    // Filter states
    const [search, setSearch] = useState('');
    const [countryFilter, setCountryFilter] = useState<string>('');
    const [statusFilter, setStatusFilter] = useState<string>('');

    // Debounced search states
    const [debouncedSearch, setDebouncedSearch] = useState('');
    const [debouncedCountry, setDebouncedCountry] = useState('');
    const [debouncedStatus, setDebouncedStatus] = useState('');

    // View mode: 'table' | 'grid'
    const [viewMode, setViewMode] = useState<'table' | 'grid'>('table');

    // Pagination states
    const [page, setPage] = useState(1);
    const [limit, setLimit] = useState(10);

    // Modal states
    const [isModalVisible, setIsModalVisible] = useState(false);
    const [modalMode, setModalMode] = useState<'create' | 'edit' | 'view'>('create');
    const [selectedInstitution, setSelectedInstitution] = useState<any>(null);

    // Debounce search
    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearch(search);
            setDebouncedCountry(countryFilter);
            setDebouncedStatus(statusFilter);
            setPage(1);
        }, 500);
        return () => clearTimeout(timer);
    }, [search, countryFilter, statusFilter]);

    // Query institutions
    const { data: instData, isLoading, isFetching } = useQuery({
        queryKey: ['institutions', page, limit, debouncedSearch, debouncedCountry, debouncedStatus, token],
        queryFn: () =>
            apiService.getAllInstitutions(token!, {
                page,
                limit,
                search: debouncedSearch || undefined,
                country: debouncedCountry || undefined,
                is_active: debouncedStatus !== '' ? debouncedStatus === 'active' : undefined,
            }),
        enabled: !!token,
        placeholderData: (previousData) => previousData,
    });

    // Delete mutation
    const deleteMutation = useMutation({
        mutationFn: (id: string) => apiService.deleteInstitution(token!, id),
        onSuccess: () => {
            message.success('Xóa tổ chức tài chính thành công');
            queryClient.invalidateQueries({ queryKey: ['institutions'] });
        },
        onError: (err: any) => {
            message.error(err?.message || 'Có lỗi xảy ra khi xóa tổ chức tài chính');
        },
    });

    const handleDelete = (item: any) => {
        Modal.confirm({
            title: 'Xác nhận xóa tổ chức tài chính',
            content: `Bạn có chắc chắn muốn xóa tổ chức "${item.name}" (${item.short_name || item.bank_code})?`,
            okText: 'Xóa',
            okType: 'danger',
            cancelText: 'Hủy',
            onOk: () => deleteMutation.mutate(item.id),
        });
    };

    const getActionMenu = (record: any): MenuProps['items'] => [
        {
            key: 'view',
            icon: <EyeOutlined />,
            label: 'Xem chi tiết',
            onClick: () => {
                setSelectedInstitution(record);
                setModalMode('view');
                setIsModalVisible(true);
            },
        },
        {
            key: 'edit',
            icon: <EditOutlined />,
            label: 'Chỉnh sửa',
            onClick: () => {
                setSelectedInstitution(record);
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
                key: 'logo',
                title: 'Logo',
                width: 70,
                align: 'center',
                render: (_, record) => (
                    <Avatar
                        src={record.logo_url}
                        size={32}
                        className="bg-surface-container border border-border/70 font-bold text-primary text-xs"
                    >
                        {record.short_name ? record.short_name.slice(0, 2).toUpperCase() : <Building2 className="w-4 h-4" />}
                    </Avatar>
                ),
            },
            {
                key: 'bank_code',
                dataIndex: 'bank_code',
                title: 'Mã ngân hàng',
                width: 130,
                render: (text) => <span className="font-mono text-sm font-semibold">{text || '—'}</span>,
            },
            {
                key: 'name',
                dataIndex: 'name',
                title: 'Tên tổ chức / Ngân hàng',
                render: (text, record) => (
                    <div>
                        <div className="font-medium text-foreground">{text}</div>
                        {record.short_name && <div className="text-xs text-muted-foreground">{record.short_name}</div>}
                    </div>
                ),
            },
            {
                key: 'country',
                dataIndex: 'country',
                title: 'Quốc gia',
                width: 100,
                align: 'center',
                render: (country) => (
                    <span className="font-mono text-xs uppercase bg-surface-container-low px-2 py-0.5 rounded border border-border">
                        {country || 'VN'}
                    </span>
                ),
            },
            {
                key: 'website',
                dataIndex: 'website',
                title: 'Website',
                render: (website) =>
                    website ? (
                        <a
                            href={website}
                            target="_blank"
                            rel="noreferrer"
                            className="text-xs text-primary hover:underline flex items-center gap-1 font-mono truncate max-w-[220px]"
                        >
                            <ExternalLink className="w-3.5 h-3.5 flex-shrink-0" />
                            <span className="truncate">{website.replace(/^https?:\/\//, '')}</span>
                        </a>
                    ) : (
                        <span>—</span>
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

    const items = instData?.data?.items || [];
    const totalCount = instData?.total || 0;

    const handleReset = () => {
        setSearch('');
        setCountryFilter('');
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
                            Tên hoặc mã ngân hàng
                        </label>
                        <Input
                            placeholder="Tìm kiếm ngân hàng..."
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            prefix={<SearchOutlined className="text-muted-foreground w-4 h-4 mr-2" />}
                            className="bg-input"
                        />
                    </div>
                    <div className="flex flex-col gap-1">
                        <label className="font-mono text-xs font-medium text-muted-foreground uppercase tracking-wide">
                            Quốc gia
                        </label>
                        <Select
                            placeholder="Chọn quốc gia"
                            value={countryFilter}
                            onChange={(value) => setCountryFilter(value)}
                            options={[
                                { value: '', label: 'Tất cả' },
                                { value: 'VN', label: 'Việt Nam (VN)' },
                                { value: 'GLOBAL', label: 'Quốc tế' },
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
                            setSelectedInstitution(null);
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

            {/* Institution Table / Grid */}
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
                        locale={{ emptyText: 'Không tìm thấy tổ chức tài chính nào.' }}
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
                                <Empty description="Không tìm thấy tổ chức tài chính nào." />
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
                                                <Avatar
                                                    src={item.logo_url}
                                                    size={40}
                                                    className="bg-white border border-border/70 shadow-sm flex-shrink-0 flex items-center justify-center font-bold text-primary"
                                                >
                                                    {item.short_name ? item.short_name.slice(0, 2).toUpperCase() : <Building2 className="w-5 h-5" />}
                                                </Avatar>
                                                <Dropdown menu={{ items: getActionMenu(item) }} trigger={['click']} placement="bottomRight">
                                                    <Button type="text" size="small" icon={<MoreOutlined />} className="text-muted-foreground" />
                                                </Dropdown>
                                            </div>

                                            <h3 className="font-semibold text-foreground text-sm m-0 line-clamp-1">
                                                {item.name}
                                            </h3>

                                            <div className="flex items-center gap-1.5 mt-1">
                                                {item.short_name && <span className="text-xs text-muted-foreground">{item.short_name}</span>}
                                                {item.bank_code && (
                                                    <span className="bg-surface-container text-primary font-mono text-[10px] px-1.5 py-0.5 rounded font-bold">
                                                        {item.bank_code}
                                                    </span>
                                                )}
                                            </div>
                                        </div>

                                        <div className="pt-2.5 mt-3 border-t border-border/60 flex items-center justify-between text-xs">
                                            <span className="font-mono text-muted-foreground uppercase flex items-center gap-1">
                                                <Globe className="w-3.5 h-3.5" />
                                                {item.country || 'VN'}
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

            {/* Institution Modal */}
            <InstitutionModal
                visible={isModalVisible}
                mode={modalMode}
                initialData={selectedInstitution}
                onClose={() => setIsModalVisible(false)}
            />
        </div>
    );
}
