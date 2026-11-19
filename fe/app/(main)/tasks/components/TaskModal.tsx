"use client";

import React, { useEffect } from 'react';
import { Modal, Form, Input, Select, DatePicker, Switch, InputNumber, Button, App } from 'antd';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import dayjs from 'dayjs';
import {
    CheckSquare,
    Clock,
    Bell,
    CheckCircle2,
    CircleAlert,
    CircleDashed,
    Clock3,
    Calendar,
} from 'lucide-react';
import { apiService } from '@/lib/api';
import { useAuth } from '@/components/provider/AuthProvider';
import { useIsMobile } from '@/hooks/use-mobile';

export type JobStatus = 'pending' | 'in_progress' | 'completed' | 'cancelled';
export type JobPriority = 'low' | 'medium' | 'high' | 'urgent';

export interface Job {
    id: string;
    name: string;
    code: string;
    description?: string;
    status: JobStatus;
    priority: JobPriority;
    start_time: string;
    end_time: string;
    alert_enable: boolean;
    alert_before_minutes?: number;
    created_at?: string;
    updated_at?: string;
}

interface TaskModalProps {
    visible: boolean;
    mode: 'create' | 'edit' | 'view';
    initialData?: Job | null;
    onClose: () => void;
}

interface TaskFormValues {
    code: string;
    name: string;
    priority: JobPriority;
    status: JobStatus;
    start_time: dayjs.Dayjs | null;
    end_time: dayjs.Dayjs | null;
    alert_enable: boolean;
    alert_before_minutes?: number;
    description?: string;
}

const statusOptions = [
    { value: 'pending', label: 'Chờ xử lý' },
    { value: 'in_progress', label: 'Đang làm' },
    { value: 'completed', label: 'Hoàn thành' },
    { value: 'cancelled', label: 'Đã hủy' },
];

const priorityOptions = [
    { value: 'low', label: 'Thấp' },
    { value: 'medium', label: 'Trung bình' },
    { value: 'high', label: 'Cao' },
    { value: 'urgent', label: 'Khẩn cấp' },
];

const statusIcons: Record<JobStatus, React.ComponentType<{ className?: string }>> = {
    pending: CircleDashed,
    in_progress: Clock3,
    completed: CheckCircle2,
    cancelled: CircleAlert,
};

export default function TaskModal({ visible, mode, initialData, onClose }: TaskModalProps) {
    const isMobile = useIsMobile();
    const [form] = Form.useForm<TaskFormValues>();
    const { token } = useAuth();
    const queryClient = useQueryClient();
    const { message } = App.useApp();

    const alertEnableWatch = Form.useWatch('alert_enable', form);

    useEffect(() => {
        if (visible) {
            if (mode === 'create') {
                form.resetFields();
                const now = dayjs().minute(0).second(0).add(1, 'hour');
                form.setFieldsValue({
                    status: 'pending',
                    priority: 'medium',
                    start_time: now,
                    end_time: now.add(2, 'hour'),
                    alert_enable: false,
                    alert_before_minutes: 15,
                    code: `TASK-${dayjs().format('YYMMDD')}-${Math.floor(100 + Math.random() * 900)}`,
                });
            } else if (initialData) {
                form.setFieldsValue({
                    code: initialData.code,
                    name: initialData.name,
                    description: initialData.description || '',
                    status: initialData.status || 'pending',
                    priority: initialData.priority || 'medium',
                    start_time: initialData.start_time ? dayjs(initialData.start_time) : null,
                    end_time: initialData.end_time ? dayjs(initialData.end_time) : null,
                    alert_enable: !!initialData.alert_enable,
                    alert_before_minutes: initialData.alert_before_minutes ?? 15,
                });
            }
        }
    }, [visible, mode, initialData, form]);

    const createMutation = useMutation({
        mutationFn: (values: TaskFormValues) => {
            const payload: Record<string, unknown> = {
                ...values,
                start_time: values.start_time ? values.start_time.toISOString() : undefined,
                end_time: values.end_time ? values.end_time.toISOString() : undefined,
            };
            return apiService.createJob(token!, payload);
        },
        onSuccess: () => {
            message.success('Tạo mới công việc thành công');
            queryClient.invalidateQueries({ queryKey: ['jobs'] });
            onClose();
        },
        onError: (err: Error) => {
            message.error(err?.message || 'Có lỗi xảy ra khi tạo công việc');
        },
    });

    const updateMutation = useMutation({
        mutationFn: (values: TaskFormValues) => {
            const payload: Record<string, unknown> = {
                name: values.name,
                description: values.description,
                status: values.status,
                priority: values.priority,
                alert_enable: values.alert_enable,
                alert_before_minutes: values.alert_before_minutes,
                start_time: values.start_time ? values.start_time.toISOString() : undefined,
                end_time: values.end_time ? values.end_time.toISOString() : undefined,
            };
            return apiService.updateJob(token!, initialData!.id, payload);
        },
        onSuccess: () => {
            message.success('Cập nhật công việc thành công');
            queryClient.invalidateQueries({ queryKey: ['jobs'] });
            onClose();
        },
        onError: (err: Error) => {
            message.error(err?.message || 'Có lỗi xảy ra khi cập nhật công việc');
        },
    });

    const handleSubmit = () => {
        form.validateFields().then((values) => {
            if (values.start_time && values.end_time && !dayjs(values.end_time).isAfter(dayjs(values.start_time))) {
                message.warning('Thời gian kết thúc phải sau thời gian bắt đầu');
                return;
            }
            if (mode === 'create') {
                createMutation.mutate(values);
            } else if (mode === 'edit') {
                updateMutation.mutate(values);
            }
        });
    };

    const getTitle = () => {
        if (mode === 'create') return 'Thêm mới công việc';
        if (mode === 'edit') return 'Chỉnh sửa công việc';
        return 'Chi tiết công việc';
    };

    const isView = mode === 'view';
    const isLoading = createMutation.isPending || updateMutation.isPending;

    const StatusIcon = initialData ? statusIcons[initialData.status] || CircleDashed : CircleDashed;

    return (
        <Modal
            title={
                <div className="flex items-center gap-2 text-on-surface font-semibold text-base">
                    <div className="w-8 h-8 rounded-lg bg-primary-fixed flex items-center justify-center text-primary">
                        <CheckSquare className="w-4 h-4" />
                    </div>
                    <span>{getTitle()}</span>
                </div>
            }
            open={visible}
            onCancel={onClose}
            width={isMobile ? 'calc(100vw - 24px)' : 640}
            centered
            styles={isMobile ? {
                container: {
                    display: 'flex',
                    flexDirection: 'column',
                    maxHeight: 'calc(100dvh - 32px)',
                    overflow: 'hidden',
                },
                header: { flexShrink: 0, paddingInlineEnd: 24 },
                body: {
                    minHeight: 0,
                    overflowY: 'auto',
                    overscrollBehaviorY: 'contain',
                },
                footer: { flexShrink: 0, paddingTop: 8, paddingBottom: 44 },
            } : undefined}
            destroyOnHidden
            footer={
                isView ? (
                    <div className="flex justify-end">
                        <Button
                            onClick={onClose}
                            className="h-10 px-5 rounded-lg border-outline-variant hover:border-primary hover:text-primary transition-all active:scale-[.98]"
                        >
                            Đóng
                        </Button>
                    </div>
                ) : (
                    <div className="flex justify-end gap-2.5">
                        <Button
                            onClick={onClose}
                            disabled={isLoading}
                            className="h-10 px-4 rounded-lg border-outline-variant hover:border-slate-400 transition-all active:scale-[.98]"
                        >
                            Hủy
                        </Button>
                        <Button
                            type="primary"
                            onClick={handleSubmit}
                            loading={isLoading}
                            className="h-10 px-5 rounded-lg bg-primary-container hover:bg-emerald-700 text-on-primary-container font-medium shadow-none active:scale-[.98] transition-all"
                        >
                            {mode === 'create' ? 'Tạo công việc' : 'Lưu thay đổi'}
                        </Button>
                    </div>
                )
            }
        >
            {isView && initialData ? (
                <div className="space-y-4 py-2">
                    {/* Header info card */}
                    <div className="p-4 rounded-xl bg-surface-container-low border border-outline-variant/60">
                        <div className="flex items-start justify-between gap-3">
                            <div>
                                <span className="inline-block font-mono text-xs font-semibold px-2 py-0.5 rounded bg-surface-container-lowest text-on-surface-variant border border-outline-variant/60 mb-2">
                                    {initialData.code}
                                </span>
                                <h3 className="text-lg font-bold text-on-surface leading-snug">
                                    {initialData.name}
                                </h3>
                            </div>
                            <div className="flex flex-col items-end gap-1.5 shrink-0">
                                <span className={`inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full ${
                                    initialData.status === 'completed'
                                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                        : initialData.status === 'in_progress'
                                        ? 'bg-sky-50 text-sky-700 border border-sky-200'
                                        : initialData.status === 'pending'
                                        ? 'bg-amber-50 text-amber-700 border border-amber-200'
                                        : 'bg-slate-100 text-slate-700 border border-slate-200'
                                }`}>
                                    <StatusIcon className="w-3.5 h-3.5" />
                                    {statusOptions.find((s) => s.value === initialData.status)?.label}
                                </span>
                                <span className={`inline-flex text-[11px] font-semibold px-2 py-0.5 rounded ${
                                    initialData.priority === 'urgent'
                                        ? 'bg-rose-50 text-rose-700 border border-rose-200'
                                        : initialData.priority === 'high'
                                        ? 'bg-amber-50 text-amber-700 border border-amber-200'
                                        : initialData.priority === 'medium'
                                        ? 'bg-sky-50 text-sky-700 border border-sky-200'
                                        : 'bg-slate-100 text-slate-700 border border-slate-200'
                                }`}>
                                    Ưu tiên: {priorityOptions.find((p) => p.value === initialData.priority)?.label}
                                </span>
                            </div>
                        </div>

                        {initialData.description && (
                            <p className="mt-3 text-sm text-on-surface-variant leading-relaxed bg-surface-container-lowest/80 p-3 rounded-lg border border-outline-variant/40">
                                {initialData.description}
                            </p>
                        )}
                    </div>

                    {/* Meta info grid */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                        <div className="p-3.5 rounded-xl bg-surface-container-lowest border border-outline-variant/60 flex items-center gap-3">
                            <div className="w-8 h-8 rounded-lg bg-emerald-50 flex items-center justify-center text-primary shrink-0">
                                <Calendar className="w-4 h-4" />
                            </div>
                            <div>
                                <span className="text-on-surface-variant font-medium block">Thời gian bắt đầu</span>
                                <span className="text-on-surface font-mono font-semibold text-sm">
                                    {dayjs(initialData.start_time).format('DD/MM/YYYY HH:mm')}
                                </span>
                            </div>
                        </div>

                        <div className="p-3.5 rounded-xl bg-surface-container-lowest border border-outline-variant/60 flex items-center gap-3">
                            <div className="w-8 h-8 rounded-lg bg-amber-50 flex items-center justify-center text-amber-600 shrink-0">
                                <Clock className="w-4 h-4" />
                            </div>
                            <div>
                                <span className="text-on-surface-variant font-medium block">Thời gian kết thúc</span>
                                <span className="text-on-surface font-mono font-semibold text-sm">
                                    {dayjs(initialData.end_time).format('DD/MM/YYYY HH:mm')}
                                </span>
                            </div>
                        </div>

                        <div className="p-3.5 rounded-xl bg-surface-container-lowest border border-outline-variant/60 flex items-center gap-3 sm:col-span-2">
                            <div className="w-8 h-8 rounded-lg bg-sky-50 flex items-center justify-center text-sky-600 shrink-0">
                                <Bell className="w-4 h-4" />
                            </div>
                            <div>
                                <span className="text-on-surface-variant font-medium block">Cảnh báo nhắc nhở</span>
                                <span className="text-on-surface font-semibold text-xs">
                                    {initialData.alert_enable
                                        ? `Bật thông báo trước ${initialData.alert_before_minutes ?? 15} phút`
                                        : 'Không bật nhắc nhở'}
                                </span>
                            </div>
                        </div>
                    </div>
                </div>
            ) : (
                <Form
                    form={form}
                    layout="vertical"
                    disabled={isView}
                    className="pt-3"
                    requiredMark={false}
                >
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1">
                        <Form.Item
                            name="code"
                            label={
                                <span className="font-mono text-xs font-medium text-on-surface-variant uppercase tracking-wide">
                                    MÃ CÔNG VIỆC <span className="text-red-500">*</span>
                                </span>
                            }
                            rules={[{ required: true, message: 'Vui lòng nhập mã công việc' }]}
                        >
                            <Input
                                placeholder="VD: TASK-001"
                                disabled={mode === 'edit'}
                                className="font-mono rounded-lg h-10 border-outline-variant/80 focus:border-primary"
                            />
                        </Form.Item>

                        <Form.Item
                            name="name"
                            label={
                                <span className="font-mono text-xs font-medium text-on-surface-variant uppercase tracking-wide">
                                    TÊN CÔNG VIỆC <span className="text-red-500">*</span>
                                </span>
                            }
                            rules={[{ required: true, message: 'Vui lòng nhập tên công việc' }]}
                        >
                            <Input
                                placeholder="Nhập tên công việc..."
                                className="rounded-lg h-10 border-outline-variant/80 focus:border-primary"
                            />
                        </Form.Item>

                        <Form.Item
                            name="priority"
                            label={
                                <span className="font-mono text-xs font-medium text-on-surface-variant uppercase tracking-wide">
                                    MỨC ĐỘ ƯU TIÊN
                                </span>
                            }
                        >
                            <Select
                                options={priorityOptions}
                                className="h-10 w-full"
                            />
                        </Form.Item>

                        <Form.Item
                            name="status"
                            label={
                                <span className="font-mono text-xs font-medium text-on-surface-variant uppercase tracking-wide">
                                    TRẠNG THÁI
                                </span>
                            }
                        >
                            <Select
                                options={statusOptions}
                                className="h-10 w-full"
                            />
                        </Form.Item>

                        <Form.Item
                            name="start_time"
                            label={
                                <span className="font-mono text-xs font-medium text-on-surface-variant uppercase tracking-wide">
                                    THỜI GIAN BẮT ĐẦU <span className="text-red-500">*</span>
                                </span>
                            }
                            rules={[{ required: true, message: 'Vui lòng chọn thời gian bắt đầu' }]}
                        >
                            <DatePicker
                                showTime={{ format: 'HH:mm' }}
                                format="YYYY-MM-DD HH:mm"
                                placeholder="Chọn ngày giờ bắt đầu"
                                className="w-full h-10 rounded-lg border-outline-variant/80 focus:border-primary"
                            />
                        </Form.Item>

                        <Form.Item
                            name="end_time"
                            label={
                                <span className="font-mono text-xs font-medium text-on-surface-variant uppercase tracking-wide">
                                    THỜI GIAN KẾT THÚC <span className="text-red-500">*</span>
                                </span>
                            }
                            rules={[{ required: true, message: 'Vui lòng chọn thời gian kết thúc' }]}
                        >
                            <DatePicker
                                showTime={{ format: 'HH:mm' }}
                                format="YYYY-MM-DD HH:mm"
                                placeholder="Chọn ngày giờ kết thúc"
                                className="w-full h-10 rounded-lg border-outline-variant/80 focus:border-primary"
                            />
                        </Form.Item>

                        <div className="sm:col-span-2 p-3.5 rounded-xl bg-surface-container-highest border border-outline-variant/60 mb-4 space-y-3">
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                    <Bell className="w-4 h-4 text-primary" />
                                    <span className="text-xs font-medium text-on-surface">Nhắc nhở thông báo</span>
                                </div>
                                <Form.Item name="alert_enable" valuePropName="checked" noStyle>
                                    <Switch />
                                </Form.Item>
                            </div>

                            {alertEnableWatch && (
                                <div className="pt-2 border-t border-outline-variant/40 flex items-center justify-between gap-3">
                                    <span className="text-xs text-on-surface-variant">Nhắc trước thời điểm bắt đầu:</span>
                                    <Form.Item
                                        name="alert_before_minutes"
                                        noStyle
                                        rules={[{ required: true, message: 'Nhập số phút' }]}
                                    >
                                        <InputNumber
                                            min={0}
                                            max={1440}
                                            addonAfter="phút"
                                            className="w-36"
                                        />
                                    </Form.Item>
                                </div>
                            )}
                        </div>

                        <Form.Item
                            name="description"
                            label={
                                <span className="font-mono text-xs font-medium text-on-surface-variant uppercase tracking-wide">
                                    MÔ TẢ CHI TIẾT
                                </span>
                            }
                            className="sm:col-span-2"
                        >
                            <Input.TextArea
                                placeholder="Nhập mô tả hoặc ghi chú công việc..."
                                rows={3}
                                className="rounded-lg border-outline-variant/80 focus:border-primary"
                            />
                        </Form.Item>
                    </div>
                </Form>
            )}
        </Modal>
    );
}
