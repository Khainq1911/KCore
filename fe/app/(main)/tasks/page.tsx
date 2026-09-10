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
    CheckOutlined,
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
    Progress,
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
import {
    CheckSquare,
    Bell,
    CheckCircle2,
    CircleAlert,
    CircleDashed,
    Clock3,
    AlertTriangle,
    Calendar,
    ArrowUpRight,
} from 'lucide-react';

import { apiService } from '@/lib/api';
import { useAuth } from '@/components/provider/AuthProvider';
import SearchFilterCard from '@/components/common/SearchFilterCard';
import TaskModal, { Job, JobPriority, JobStatus } from './components/TaskModal';

dayjs.extend(duration);
dayjs.extend(relativeTime);

const statusMap: Record<JobStatus, { label: string; bg: string; text: string; border: string; icon: React.ComponentType<{ className?: string }> }> = {
    pending: { label: 'Chờ xử lý', bg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-200', icon: CircleDashed },
    in_progress: { label: 'Đang làm', bg: 'bg-sky-50', text: 'text-sky-700', border: 'border-sky-200', icon: Clock3 },
    completed: { label: 'Hoàn thành', bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200', icon: CheckCircle2 },
    cancelled: { label: 'Đã hủy', bg: 'bg-slate-100', text: 'text-slate-600', border: 'border-slate-200', icon: CircleAlert },
};

const priorityMap: Record<JobPriority, { label: string; bg: string; text: string; border: string }> = {
    low: { label: 'Thấp', bg: 'bg-slate-100', text: 'text-slate-700', border: 'border-slate-200' },
    medium: { label: 'Trung bình', bg: 'bg-sky-50', text: 'text-sky-700', border: 'border-sky-200' },
    high: { label: 'Cao', bg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-200' },
    urgent: { label: 'Khẩn cấp', bg: 'bg-rose-50', text: 'text-rose-700', border: 'border-rose-200' },
};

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
    const [viewMode, setViewMode] = useState<'table' | 'grid'>('table');

    // Pagination
    const [page, setPage] = useState(1);
    const [limit, setLimit] = useState(10);

    // Modal state
    const [modalVisible, setModalVisible] = useState(false);
    const [modalMode, setModalMode] = useState<'create' | 'edit' | 'view'>('create');
    const [selectedJob, setSelectedJob] = useState<Job | null>(null);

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

    // Summary queries (all jobs for metric stats)
    const { data: allJobsData } = useQuery({
        queryKey: ['jobs', 'stats', token],
        queryFn: () => apiService.getAllJobs(token!, { page: 1, limit: 200 }),
        enabled: !!token,
    });
        const allJobs: Job[] = allJobsData?.data?.items || allJobsData?.items || [];

    const stats = useMemo(() => {
        const total = allJobs.length;
        const inProgress = allJobs.filter((j) => j.status === 'in_progress').length;
        const pending = allJobs.filter((j) => j.status === 'pending').length;
        const completed = allJobs.filter((j) => j.status === 'completed').length;
        const overdue = allJobs.filter(
            (j) => j.status !== 'completed' && j.status !== 'cancelled' && dayjs(j.end_time).isBefore(dayjs())
        ).length;
        const completionRate = total > 0 ? Math.round((completed / total) * 100) : 0;
        return { total, inProgress, pending, completed, overdue, completionRate };
    }, [allJobs]);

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
                        {record.description && (
                            <p className="text-xs text-on-surface-variant line-clamp-1 m-0">
                                {record.description}
                            </p>
                        )}
                    </div>
                );
            },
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

                <div className="flex justify-end gap-2">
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
            
             {/* Summary Metric Cards (Stitch Emerald Theme) */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
                {/* Total */}
                <div
                    onClick={() => { setStatusFilter(''); setPage(1); }}
                    className={`bg-card border rounded-2xl p-4 sm:p-5 transition-all cursor-pointer hover:shadow-md hover:border-primary/50 ${
                        statusFilter === '' ? 'border-primary ring-1 ring-primary/30' : 'border-border'
                    }`}
                >
                    <div className="flex items-center justify-between mb-2">
                        <span className="text-xs text-muted-foreground font-medium">Tổng công việc</span>
                        <div className="w-7 h-7 rounded-lg bg-surface-container flex items-center justify-center text-foreground">
                            <CheckSquare className="w-4 h-4" />
                        </div>
                    </div>
                    <div className="text-2xl sm:text-3xl font-bold font-mono text-foreground tracking-tight">
                        {stats.total}
                    </div>
                    <div className="flex items-center justify-between mt-2 pt-2 border-t border-border">
                        <span className="text-[11px] text-muted-foreground">Tỷ lệ hoàn thành</span>
                        <span className="text-[11px] font-mono font-bold text-primary">{stats.completionRate}%</span>
                    </div>
                </div>

                {/* In Progress */}
                <div
                    onClick={() => { setStatusFilter(statusFilter === 'in_progress' ? '' : 'in_progress'); setPage(1); }}
                    className={`bg-card border rounded-2xl p-4 sm:p-5 transition-all cursor-pointer hover:shadow-md hover:border-sky-400 ${
                        statusFilter === 'in_progress' ? 'border-sky-500 ring-1 ring-sky-300' : 'border-border'
                    }`}
                >
                    <div className="flex items-center justify-between mb-2">
                        <span className="text-xs text-muted-foreground font-medium">Đang thực hiện</span>
                        <div className="w-7 h-7 rounded-lg bg-sky-50 flex items-center justify-center text-sky-600">
                            <Clock3 className="w-4 h-4" />
                        </div>
                    </div>
                    <div className="text-2xl sm:text-3xl font-bold font-mono text-sky-600 tracking-tight">
                        {stats.inProgress}
                    </div>
                    <div className="flex items-center gap-1 mt-2 pt-2 border-t border-border text-[11px] text-sky-600">
                        <ArrowUpRight className="w-3.5 h-3.5" />
                        <span>Đang xử lý đúng hạn</span>
                    </div>
                </div>

                {/* Pending */}
                <div
                    onClick={() => { setStatusFilter(statusFilter === 'pending' ? '' : 'pending'); setPage(1); }}
                    className={`bg-card border rounded-2xl p-4 sm:p-5 transition-all cursor-pointer hover:shadow-md hover:border-amber-400 ${
                        statusFilter === 'pending' ? 'border-amber-500 ring-1 ring-amber-300' : 'border-border'
                    }`}
                >
                    <div className="flex items-center justify-between mb-2">
                        <span className="text-xs text-muted-foreground font-medium">Chờ xử lý</span>
                        <div className="w-7 h-7 rounded-lg bg-amber-50 flex items-center justify-center text-amber-600">
                            <CircleDashed className="w-4 h-4" />
                        </div>
                    </div>
                    <div className="text-2xl sm:text-3xl font-bold font-mono text-amber-600 tracking-tight">
                        {stats.pending}
                    </div>
                    <div className="flex items-center justify-between mt-2 pt-2 border-t border-border text-[11px] text-amber-600">
                        <span>Cần bắt đầu sớm</span>
                        {stats.overdue > 0 && (
                            <span className="text-rose-600 font-bold">{stats.overdue} quá hạn</span>
                        )}
                    </div>
                </div>

                {/* Completed */}
                <div
                    onClick={() => { setStatusFilter(statusFilter === 'completed' ? '' : 'completed'); setPage(1); }}
                    className={`bg-card border rounded-2xl p-4 sm:p-5 transition-all cursor-pointer hover:shadow-md hover:border-emerald-500 ${
                        statusFilter === 'completed' ? 'border-primary ring-1 ring-primary/40' : 'border-border'
                    }`}
                >
                    <div className="flex items-center justify-between mb-2">
                        <span className="text-xs text-muted-foreground font-medium">Đã hoàn thành</span>
                        <div className="w-7 h-7 rounded-lg bg-emerald-50 flex items-center justify-center text-primary">
                            <CheckCircle2 className="w-4 h-4" />
                        </div>
                    </div>
                    <div className="text-2xl sm:text-3xl font-bold font-mono text-primary tracking-tight">
                        {stats.completed}
                    </div>
                    <div className="mt-2 pt-2 border-t border-border">
                        <Progress
                            percent={stats.completionRate}
                            strokeColor="#16A34A"
                            trailColor="#F1F5F9"
                            size="small"
                            showInfo={false}
                        />
                    </div>
                </div>
            </div>

            {/* Task Table / Grid Container */}
            <div className="w-full p-4 bg-card rounded-2xl shadow-sm border border-border">
                <div className="flex items-center justify-between mb-4">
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
                    /* Grid / Card View */
                    <div className="py-2">
                        {isLoading ? (
                            <div className="py-16 text-center text-muted-foreground">Đang tải danh sách công việc...</div>
                        ) : jobs.length === 0 ? (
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
                        ) : (
                            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                                {jobs.map((job) => {
                                    const s = statusMap[job.status] || statusMap.pending;
                                    const p = priorityMap[job.priority] || priorityMap.medium;
                                    const Icon = s.icon;
                                    const isOverdue =
                                        job.status !== 'completed' &&
                                        job.status !== 'cancelled' &&
                                        dayjs(job.end_time).isBefore(dayjs());
                                    const durationStr = formatDuration(job.start_time, job.end_time);

                                    return (
                                        <div
                                            key={job.id}
                                            className="p-4 rounded-xl bg-card border border-border hover:border-primary/50 hover:shadow-md transition-all flex flex-col justify-between group"
                                        >
                                            <div>
                                                {/* Card Header */}
                                                <div className="flex items-center justify-between gap-2 mb-2.5">
                                                    <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded bg-surface-container text-foreground border border-border">
                                                        {job.code}
                                                    </span>
                                                    <div className="flex items-center gap-1.5">
                                                        <span className={`text-[11px] font-semibold px-2 py-0.5 rounded border ${p.bg} ${p.text} ${p.border}`}>
                                                            {p.label}
                                                        </span>
                                                        <Dropdown menu={{ items: getActionMenu(job) }} trigger={['click']}>
                                                            <Button
                                                                type="text"
                                                                size="small"
                                                                icon={<MoreOutlined />}
                                                                className="text-muted-foreground hover:text-foreground"
                                                            />
                                                        </Dropdown>
                                                    </div>
                                                </div>

                                                {/* Title */}
                                                <h3
                                                    onClick={() => handleView(job)}
                                                    className="font-bold text-sm text-foreground hover:text-primary cursor-pointer transition-colors leading-snug line-clamp-2"
                                                >
                                                    {job.name}
                                                </h3>

                                                {job.description && (
                                                    <p className="text-xs text-muted-foreground mt-1.5 line-clamp-2 leading-relaxed">
                                                        {job.description}
                                                    </p>
                                                )}

                                                {/* Time & Alert */}
                                                <div className="mt-3.5 pt-3 border-t border-border space-y-1.5 text-xs">
                                                    <div className="flex items-center gap-1.5 text-foreground font-mono">
                                                        <Calendar className="w-3.5 h-3.5 text-primary shrink-0" />
                                                        <span>{dayjs(job.start_time).format('DD/MM HH:mm')}</span>
                                                        <span className="text-muted-foreground">→</span>
                                                        <span>{dayjs(job.end_time).format('DD/MM HH:mm')}</span>
                                                    </div>

                                                    <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                                                        <span>Thời lượng: <b className="text-foreground font-mono">{durationStr}</b></span>
                                                        {job.alert_enable && (
                                                            <span className="inline-flex items-center gap-1 text-sky-700 bg-sky-50 px-1.5 py-0.5 rounded border border-sky-200">
                                                                <Bell className="w-3 h-3" /> Nhắc trước {job.alert_before_minutes ?? 15}p
                                                            </span>
                                                        )}
                                                    </div>

                                                    {isOverdue && (
                                                        <div className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-700 bg-rose-50 px-2 py-0.5 rounded border border-rose-200 w-full mt-1">
                                                            <AlertTriangle className="w-3.5 h-3.5 text-rose-600" /> Quá hạn thực hiện
                                                        </div>
                                                    )}
                                                </div>
                                            </div>

                                            {/* Card Footer Actions */}
                                            <div className="mt-4 pt-3 border-t border-border flex items-center justify-between">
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
                                                                updateStatusMutation.mutate({
                                                                    id: job.id,
                                                                    status: key as JobStatus,
                                                                }),
                                                        })),
                                                    }}
                                                >
                                                    <button
                                                        type="button"
                                                        className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full border cursor-pointer hover:opacity-80 active:scale-[.98] transition-all ${s.bg} ${s.text} ${s.border}`}
                                                    >
                                                        <Icon className="w-3.5 h-3.5" />
                                                        <span>{s.label}</span>
                                                    </button>
                                                </Dropdown>

                                                <div className="flex items-center gap-1">
                                                    <Button
                                                        type="text"
                                                        size="small"
                                                        icon={<EditOutlined className="text-sm" />}
                                                        onClick={() => handleEdit(job)}
                                                        className="hover:bg-surface-container"
                                                    />
                                                    <Button
                                                        type="text"
                                                        size="small"
                                                        danger
                                                        icon={<DeleteOutlined className="text-sm" />}
                                                        onClick={() => handleDelete(job)}
                                                        className="hover:bg-rose-50"
                                                    />
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>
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
        </div>
    );
}
