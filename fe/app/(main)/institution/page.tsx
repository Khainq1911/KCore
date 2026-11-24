"use client";
import RecordCard from '@/components/common/RecordCard';
import ListViewSwitch, { useListView } from '@/components/common/ListViewSwitch';

import React, { useState, useEffect, useMemo } from 'react';
import {
    SearchOutlined,
    PlusOutlined,
    UndoOutlined,
    MoreOutlined,
    EditOutlined,
    EyeOutlined,
    DeleteOutlined,
} from '@ant-design/icons';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiService } from '@/lib/api';
import { useAuth } from '@/components/provider/AuthProvider';
import SearchFilterCard from '@/components/common/SearchFilterCard';
import { Button, Input, Table, Switch, Dropdown, Modal, Select, Tag, App, Avatar, Card, Empty, Pagination, Image } from 'antd';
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
    const [viewMode, setViewMode] = useListView();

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
                render: (_, record: any) => (
                    <div className='h-8'>
                        <Image
                            preview={false}
                            src={record.logo_url}
                            alt={record.name}
                            className="!h-8 !w-8 object-contain rounded-full border border-border/70 bg-surface-container p-1 flex items-center justify-center"
                        />
                    </div>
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
                <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                    <h2 className="font-semibold text-foreground m-0">Danh sách dữ liệu</h2>
                    <ListViewSwitch value={viewMode} onChange={setViewMode} />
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
                        scroll={{ x: 'max-content' }}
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
                            <div className="grid grid-cols-1 lg:grid-cols-2 items-start gap-3">
                                {[1, 2, 3, 4].map((i) => (
                                    <Card key={i} loading className="rounded-xl border-border" />
                                ))}
                            </div>
                        ) : items.length === 0 ? (
                            <div className="py-12 text-center">
                                <Empty description="Không tìm thấy tổ chức tài chính nào." />
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 lg:grid-cols-2 items-start gap-3">
                                {items.map((item: any) => (
                                    <RecordCard key={item.id}
  icon={item.logo_url ? <Image preview={false} src={item.logo_url} alt="" width={28} height={28} /> : <Building2 size={22} />}
  title={item.name} subtitle={[item.short_name, item.country || 'VN'].filter(Boolean).join(' · ')}
  status={<Tag color={item.is_active ? 'success' : 'default'}>{item.is_active ? 'Hoạt động' : 'Khóa'}</Tag>} code={item.bank_code || '—'} date={item.created_at ? dayjs(item.created_at).format('DD/MM/YYYY') : '—'} actions={<Dropdown menu={{ items: getActionMenu(item) }} trigger={['click']} placement="bottomRight"><Button type="text" size="small" aria-label="Thao tác" icon={<MoreOutlined />} /></Dropdown>} />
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
