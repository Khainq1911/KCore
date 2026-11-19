"use client";

import React, { useState, useEffect } from 'react';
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
    CheckOutlined,
    DownloadOutlined,
    UploadOutlined,
} from '@ant-design/icons';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
    Button,
    Input,
    Table,
    Dropdown,
    Modal,
    Select,
    App,
    Segmented,
    Empty,
    Pagination,
    Tooltip,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import type { MenuProps } from 'antd';
import dayjs from 'dayjs';
import duration from 'dayjs/plugin/duration';
import relativeTime from 'dayjs/plugin/relativeTime';
import { Bell, AlertTriangle, Calendar } from 'lucide-react';

import { apiService } from '@/lib/api';
import { useAuth } from '@/components/provider/AuthProvider';
import SearchFilterCard from '@/components/common/SearchFilterCard';
import TaskModal, { Job, JobPriority, JobStatus } from './components/TaskModal';
import ImportJobsModal from './components/ImportJobsModal';
import TasksKanban from './components/TasksKanban';
import { priorityMap, statusMap } from './components/taskConfig';

dayjs.extend(duration);
dayjs.extend(relativeTime);

function formatDuration(start: string, end: string) {
    if (!start || !end) return '';
    const diffMins = dayjs(end).diff(dayjs(start), 'minute');
    if (diffMins < 0) return '';
    const hours = Math.floor(diffMins / 60);
    const mins = diffMins % 60;
    if (hours > 0 && mins > 0) return `${hours}h ${mins}m`;
    if (hours > 0) return `${hours} giờ`;
    return `${mins} phút`;
}

export default function TasksPage() {
    const { token } = useAuth();
    const { message } = App.useApp();
    const queryClient = useQueryClient();

    // Filters & Search
    const [search, setSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState<string>('');
    const [priorityFilter, setPriorityFilter] = useState<string>('');
    const [debouncedSearch, setDebouncedSearch] = useState('');

    // View mode: 'table' | 'grid'
    const [viewMode, setViewMode] = useState<'table' | 'grid'>('grid');

    // Pagination
    const [page, setPage] = useState(1);
    const [limit, setLimit] = useState(10);

    // Modal state
    const [modalVisible, setModalVisible] = useState(false);
    const [modalMode, setModalMode] = useState<'create' | 'edit' | 'view'>('create');
    const [selectedJob, setSelectedJob] = useState<Job | null>(null);
    const [importModalVisible, setImportModalVisible] = useState(false);
    const handleDownloadTemplate = async () => {
        try {
            const blob = await apiService.downloadJobTemplate(token!);
            const url = window.URL.createObjectURL(blob);
            const link = document.createElement('a'); link.href = url; link.download = 'job-import-template.xlsx'; link.click();
            window.URL.revokeObjectURL(url);
        } catch (error) { message.error(error instanceof Error ? error.message : 'Không thể tải template'); }
    };

    // Debounce search
    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearch(search);
            setPage(1);
        }, 400);
        return () => clearTimeout(timer);
    }, [search]);

    // Query jobs list
    const { data, isLoading, isFetching } = useQuery({
        queryKey: ['jobs', 'list', page, limit, debouncedSearch, statusFilter, priorityFilter, token],
        queryFn: () =>
            apiService.getAllJobs(token!, {
                page,
                limit,
                search: debouncedSearch || undefined,
                status: statusFilter || undefined,
                priority: priorityFilter || undefined,
            }),
        enabled: !!token,
        placeholderData: (prev) => prev,
    });

    const jobs: Job[] = data?.data?.items || data?.items || [];
    const totalItems: number = data?.data?.total || data?.total || jobs.length;

    // Delete mutation
    const deleteMutation = useMutation({
        mutationFn: (id: string) => apiService.deleteJob(token!, id),
        onSuccess: () => {
            message.success('Xóa công việc thành công');
            queryClient.invalidateQueries({ queryKey: ['jobs'] });
        },
        onError: (err: Error) => {
            message.error(err?.message || 'Có lỗi xảy ra khi xóa công việc');
        },
    });

    // Quick status update mutation
    const updateStatusMutation = useMutation({
        mutationFn: ({ id, status }: { id: string; status: JobStatus }) =>
            apiService.updateJob(token!, id, { status }),
        onSuccess: () => {
            message.success('Đã cập nhật trạng thái');
            queryClient.invalidateQueries({ queryKey: ['jobs'] });
        },
        onError: (err: Error) => {
            message.error(err?.message || 'Không thể cập nhật trạng thái');
        },
    });

    const handleDelete = (job: Job) => {
        Modal.confirm({
            title: 'Xác nhận xóa công việc',
            content: `Bạn có chắc chắn muốn xóa công việc "${job.name}" (${job.code})? Hành động này không thể hoàn tác.`,
            okText: 'Xóa',
            okType: 'danger',
            cancelText: 'Hủy',
            okButtonProps: {
                className: 'bg-destructive hover:bg-rose-700 text-white border-none',
            },
            onOk: () => deleteMutation.mutate(job.id),
        });
    };

    const handleCreate = () => {
        setSelectedJob(null);
        setModalMode('create');
        setModalVisible(true);
    };

    const handleEdit = (job: Job) => {
        setSelectedJob(job);
        setModalMode('edit');
        setModalVisible(true);
    };

    const handleView = (job: Job) => {
        setSelectedJob(job);
        setModalMode('view');
        setModalVisible(true);
    };

    const handleResetFilters = () => {
        setSearch('');
        setStatusFilter('');
        setPriorityFilter('');
        setPage(1);
    };


    const getActionMenu = (job: Job): MenuProps['items'] => [
        {
            key: 'view',
            icon: <EyeOutlined />,
            label: 'Xem chi tiết',
            onClick: () => handleView(job),
        },
        {
            key: 'edit',
            icon: <EditOutlined />,
            label: 'Chỉnh sửa',
            onClick: () => handleEdit(job),
        },
        {
            type: 'divider',
        },
        {
            key: 'toggle-complete',
            icon: <CheckOutlined />,
            label: job.status === 'completed' ? 'Đổi về Đang làm' : 'Đánh dấu Hoàn thành',
            onClick: () =>
                updateStatusMutation.mutate({
                    id: job.id,
                    status: job.status === 'completed' ? 'in_progress' : 'completed',
                }),
        },
        {
            type: 'divider',
        },
        {
            key: 'delete',
            icon: <DeleteOutlined />,
            danger: true,
            label: 'Xóa công việc',
            onClick: () => handleDelete(job),
        },
    ];

    const columns: ColumnsType<Job> = [
        {
            title: <span className="font-mono text-xs uppercase text-on-surface-variant">Mã</span>,
            dataIndex: 'code',
            key: 'code',
            width: 140,
            render: (code: string) => (
                <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded bg-surface-container text-on-surface border border-outline-variant/60">
                    {code}
                </span>
            ),
        },
        {
            title: <span className="font-mono text-xs uppercase text-on-surface-variant">Tên công việc</span>,
            dataIndex: 'name',
            key: 'name',
            render: (name: string, record: Job) => {
                const isOverdue =
                    record.status !== 'completed' &&
                    record.status !== 'cancelled' &&
                    dayjs(record.end_time).isBefore(dayjs());
                return (
                    <div className="space-y-1 max-w-md">
                        <div className="flex items-center gap-2 flex-wrap">
                            <span
                                onClick={() => handleView(record)}
                                className="font-semibold text-sm text-on-surface hover:text-primary cursor-pointer transition-colors"
                            >
                                {name}
                            </span>
                            {record.alert_enable && (
                                <Tooltip title={`Nhắc trước ${record.alert_before_minutes ?? 15} phút`}>
                                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-sky-700 bg-sky-50 px-1.5 py-0.5 rounded border border-sky-200">
                                        <Bell className="w-3 h-3" />
                                    </span>
                                </Tooltip>
                            )}
                            {isOverdue && (
                                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-rose-700 bg-rose-50 px-1.5 py-0.5 rounded border border-rose-200">
                                    <AlertTriangle className="w-3 h-3 text-rose-600" /> Quá hạn
                                </span>
                            )}
                        </div>
                    </div>
                );
            },
        },
        {
            title: <span className="font-mono text-xs uppercase text-on-surface-variant">Mô tả</span>,
            dataIndex: 'description',
            key: 'description',
            render: (description: string) => (
                <span className="text-xs text-on-surface-variant">{description || '—'}</span>
            ),
        },
        {
            title: <span className="font-mono text-xs uppercase text-on-surface-variant">Thời gian thực hiện</span>,
            key: 'time',
            width: 220,
            render: (_, record: Job) => {
                const durationStr = formatDuration(record.start_time, record.end_time);
                return (
                    <div className="space-y-0.5">
                        <div className="flex items-center gap-1.5 text-xs text-on-surface font-mono font-medium">
                            <Calendar className="w-3.5 h-3.5 text-primary shrink-0" />
                            <span>{dayjs(record.start_time).format('DD/MM HH:mm')}</span>
                            <span className="text-on-surface-variant">→</span>
                            <span>{dayjs(record.end_time).format('DD/MM HH:mm')}</span>
                        </div>
                        {durationStr && (
                            <div className="text-[11px] text-on-surface-variant pl-5">
                                Thời lượng: <span className="font-medium text-on-surface">{durationStr}</span>
                            </div>
                        )}
                    </div>
                );
            },
        },
        {
            title: <span className="font-mono text-xs uppercase text-on-surface-variant">Ưu tiên</span>,
            dataIndex: 'priority',
            key: 'priority',
            width: 120,
            render: (priority: JobPriority) => {
                const p = priorityMap[priority] || priorityMap.medium;
                return (
                    <span className={`inline-block text-xs font-semibold px-2.5 py-0.5 rounded border ${p.bg} ${p.text} ${p.border}`}>
                        {p.label}
                    </span>
                );
            },
        },
        {
            title: <span className="font-mono text-xs uppercase text-on-surface-variant">Trạng thái</span>,
            dataIndex: 'status',
            key: 'status',
            width: 150,
            render: (status: JobStatus, record: Job) => {
                const s = statusMap[status] || statusMap.pending;
                const Icon = s.icon;
                return (
                    <Dropdown
                        trigger={['click']}
                        menu={{
                            items: Object.entries(statusMap).map(([key, item]) => ({
                                key,
                                label: (
                                    <div className="flex items-center gap-2 py-0.5">
                                        <item.icon className="w-3.5 h-3.5" />
                                        <span>{item.label}</span>
                                    </div>
                                ),
                                onClick: () =>
                                    updateStatusMutation.mutate({ id: record.id, status: key as JobStatus }),
                            })),
                        }}
                    >
                        <button
                            type="button"
                            className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full border cursor-pointer transition-all hover:opacity-80 active:scale-[.98] ${s.bg} ${s.text} ${s.border}`}
                        >
                            <Icon className="w-3.5 h-3.5" />
                            <span>{s.label}</span>
                        </button>
                    </Dropdown>
                );
            },
        },
        {
            title: <span className="font-mono text-xs uppercase text-on-surface-variant">Thao tác</span>,
            key: 'actions',
            width: 80,
            align: 'center',
            render: (_, record: Job) => (
                <Dropdown menu={{ items: getActionMenu(record) }} trigger={['click']} placement="bottomRight">
                    <Button
                        type="text"
                        icon={<MoreOutlined className="text-base" />}
                        className="w-8 h-8 rounded-lg hover:bg-surface-container transition-colors"
                    />
                </Dropdown>
            ),
        },
    ];

    return (
        <div className="flex flex-col gap-6 w-full animate-in fade-in zoom-in-95 duration-300">
            {/* Filters & Search Card */}
            <SearchFilterCard>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-4 mt-2">
                    <div className="flex flex-col gap-1">
                        <label className="font-mono text-xs font-medium text-muted-foreground uppercase tracking-wide">
                            Tên hoặc mã công việc
                        </label>
                        <Input
                            placeholder="Tìm theo tên, mã công việc, mô tả..."
                            prefix={<SearchOutlined className="text-muted-foreground w-4 h-4 mr-2" />}
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            allowClear
                            className="bg-input"
                        />
                    </div>

                    <div className="flex flex-col gap-1">
                        <label className="font-mono text-xs font-medium text-muted-foreground uppercase tracking-wide">
                            Trạng thái
                        </label>
                        <Select
                            placeholder="Tất cả"
                            allowClear
                            value={statusFilter || undefined}
                            onChange={(value) => {
                                setStatusFilter(value || '');
                                setPage(1);
                            }}
                            className="w-full"
                            options={[
                                { value: '', label: 'Tất cả' },
                                ...Object.entries(statusMap).map(([val, info]) => ({
                                    value: val,
                                    label: info.label,
                                })),
                            ]}
                        />
                    </div>

                    <div className="flex flex-col gap-1">
                        <label className="font-mono text-xs font-medium text-muted-foreground uppercase tracking-wide">
                            Mức độ ưu tiên
                        </label>
                        <Select
                            placeholder="Tất cả"
                            allowClear
                            value={priorityFilter || undefined}
                            onChange={(value) => {
                                setPriorityFilter(value || '');
                                setPage(1);
                            }}
                            className="w-full"
                            options={[
                                { value: '', label: 'Tất cả' },
                                ...Object.entries(priorityMap).map(([val, info]) => ({
                                    value: val,
                                    label: info.label,
                                })),
                            ]}
                        />
                    </div>
                </div>

                <div className="grid grid-cols-1 gap-2 min-[360px]:grid-cols-2 sm:flex sm:flex-wrap sm:justify-end">
                    <Button onClick={handleDownloadTemplate} icon={<DownloadOutlined />}>Tải template</Button>
                    <Button onClick={() => setImportModalVisible(true)} icon={<UploadOutlined />}>Import Excel</Button>
                    <Button onClick={handleResetFilters} icon={<UndoOutlined className="w-4 h-4" />}>
                        Làm mới
                    </Button>
                    <Button
                        onClick={handleCreate}
                        type="primary"
                        icon={<PlusOutlined className="w-4 h-4" />}
                    >
                        Thêm mới
                    </Button>
                </div>
            </SearchFilterCard>
            
            {/* Task Table / Grid Container */}
            <div className="w-full rounded-2xl border border-border bg-card p-3 shadow-sm sm:p-4">
                <div className="mb-4 flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
                    <h2 className="font-semibold text-foreground m-0">Danh sách công việc</h2>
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
                    <div className="overflow-x-auto">
                        <Table
                            columns={columns}
                            dataSource={jobs}
                            rowKey="id"
                            loading={isLoading || isFetching}
                            pagination={false}
                            locale={{
                                emptyText: (
                                    <div className="py-12 text-center">
                                        <Empty description="Không tìm thấy công việc nào phù hợp" />
                                        <Button
                                            type="primary"
                                            icon={<PlusOutlined />}
                                            onClick={handleCreate}
                                            className="mt-3 bg-primary-container text-on-primary-container rounded-lg"
                                        >
                                            Thêm mới công việc
                                        </Button>
                                    </div>
                                ),
                            }}
                        />
                    </div>
                ) : (
                    <TasksKanban
                        jobs={jobs}
                        isLoading={isLoading}
                        onView={handleView}
                        getActionMenu={getActionMenu}
                        onStatusChange={(id, status) => updateStatusMutation.mutate({ id, status })}
                    />
                )}

                {/* Pagination */}
                {totalItems > 0 && (
                    <div className="p-4 border-t border-border flex flex-col sm:flex-row items-center justify-between gap-3">
                        <span className="text-xs text-muted-foreground font-medium">
                            Hiển thị <b className="text-foreground">{jobs.length}</b> / <b className="text-foreground">{totalItems}</b> công việc
                        </span>
                        <Pagination
                            current={page}
                            pageSize={limit}
                            total={totalItems}
                            onChange={(newPage, newLimit) => {
                                setPage(newPage);
                                setLimit(newLimit);
                            }}
                            showSizeChanger
                            pageSizeOptions={['10', '20', '50']}
                            size="small"
                        />
                    </div>
                )}
            </div>

            {/* Task Modal (Create / Edit / View) */}
            <TaskModal
                visible={modalVisible}
                mode={modalMode}
                initialData={selectedJob}
                onClose={() => setModalVisible(false)}
            />

            <ImportJobsModal
                open={importModalVisible}
                token={token!}
                onClose={() => setImportModalVisible(false)}
                onSuccess={() => queryClient.invalidateQueries({ queryKey: ['jobs'] })}
            />
        </div>
    );
}
