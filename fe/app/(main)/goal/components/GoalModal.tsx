"use client";

import React, { useEffect, useState } from 'react';
import { Modal, Form, Input, InputNumber, DatePicker, Select, Button, Row, Col, Space, App } from 'antd';
import { Target, Calendar, FileText, Tag, Sparkles, DollarSign } from 'lucide-react';
import dayjs from 'dayjs';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiService } from '@/lib/api';
import { useAuth } from '@/components/provider/AuthProvider';
import { useIsMobile } from '@/hooks/use-mobile';

interface GoalModalProps {
    visible: boolean;
    mode: 'create' | 'edit' | 'view';
    initialData?: any;
    onClose: () => void;
}

const PRESET_ICONS = ['🎯', '🚗', '🏠', '✈️', '💻', '📱', '💍', '🎓', '🏥', '🏖️', '💰', '🛡️'];
const PRESET_COLORS = ['#8BC34A', '#2196F3', '#FF9800', '#E91E63', '#9C27B0', '#00BCD4', '#4CAF50', '#FF5722'];

export default function GoalModal({ visible, mode, initialData, onClose }: GoalModalProps) {
    const isMobile = useIsMobile();
    const [form] = Form.useForm();
    const { token } = useAuth();
    const { message } = App.useApp();
    const queryClient = useQueryClient();
    const [selectedIcon, setSelectedIcon] = useState('🎯');
    const [selectedColor, setSelectedColor] = useState('#8BC34A');

    const isView = mode === 'view';
    const isEdit = mode === 'edit';
    const isCreate = mode === 'create';

    useEffect(() => {
        if (visible) {
            if (initialData && (isEdit || isView)) {
                setSelectedIcon(initialData.icon || '🎯');
                setSelectedColor(initialData.color || '#8BC34A');
                form.setFieldsValue({
                    code: initialData.code,
                    name: initialData.name,
                    icon: initialData.icon || '🎯',
                    color: initialData.color || '#8BC34A',
                    target_amount: initialData.target_amount,
                    currency: initialData.currency || 'VND',
                    status: initialData.status || 'active',
                    dates: [
                        initialData.start_date ? dayjs(initialData.start_date) : null,
                        initialData.end_date ? dayjs(initialData.end_date) : null,
                    ],
                    description: initialData.description,
                    owner_type: initialData.owner_type || 'user',
                });
            } else {
                setSelectedIcon('🎯');
                setSelectedColor('#8BC34A');
                form.resetFields();
                form.setFieldsValue({
                    code: `GOAL_${Date.now().toString().slice(-6)}`,
                    currency: 'VND',
                    owner_type: 'user',
                    status: 'active',
                    icon: '🎯',
                    color: '#8BC34A',
                    dates: [dayjs(), dayjs().add(6, 'month')],
                });
            }
        }
    }, [visible, initialData, mode, form, isEdit, isView]);

    const mutation = useMutation({
        mutationFn: async (values: any) => {
            const [startDate, endDate] = values.dates || [];
            const payload: any = {
                code: values.code,
                name: values.name,
                icon: selectedIcon || values.icon,
                color: selectedColor || values.color,
                description: values.description || '',
                target_amount: values.target_amount,
                currency: values.currency || 'VND',
                start_date: startDate ? startDate.format('YYYY-MM-DD') : dayjs().format('YYYY-MM-DD'),
                end_date: endDate ? endDate.format('YYYY-MM-DD') : dayjs().add(1, 'year').format('YYYY-MM-DD'),
                owner_type: values.owner_type || 'user',
            };

            if (isCreate) {
                return apiService.createGoal(token!, payload);
            } else {
                payload.status = values.status;
                return apiService.updateGoal(token!, initialData.id, payload);
            }
        },
        onSuccess: () => {
            message.success(isCreate ? 'Tạo mục tiêu thành công!' : 'Cập nhật mục tiêu thành công!');
            queryClient.invalidateQueries({ queryKey: ['goals'] });
            onClose();
        },
        onError: (err: any) => {
            message.error(err?.message || 'Có lỗi xảy ra, vui lòng thử lại');
        },
    });

    const handleSubmit = async () => {
        try {
            const values = await form.validateFields();
            mutation.mutate(values);
        } catch {
            // form validation failed
        }
    };

    return (
        <Modal
            open={visible}
            title={
                <div className="flex items-center gap-2 text-foreground font-semibold text-lg pb-1">
                    <span className="p-2 rounded-xl bg-primary-container text-on-primary-container flex items-center justify-center text-lg">
                        {selectedIcon || '🎯'}
                    </span>
                    <span>
                        {isCreate ? 'Tạo Mục Tiêu Tài Chính Mới' : isEdit ? 'Chỉnh Sửa Mục Tiêu' : 'Chi Tiết Mục Tiêu'}
                    </span>
                </div>
            }
            onCancel={onClose}
            width={680}
            styles={{
                body: {
                    maxHeight: isMobile ? 'calc(100dvh - 180px)' : '800px',
                    overflowY: 'auto',
                }
            }}
            footer={
                <div className="flex justify-end gap-2 pt-2 border-t border-border">
                    <Button onClick={onClose} className="rounded-lg">
                        {isView ? 'Đóng' : 'Hủy'}
                    </Button>
                    {!isView && (
                        <Button
                            type="primary"
                            loading={mutation.isPending}
                            onClick={handleSubmit}
                            className="!bg-primary-container !text-on-primary-container hover:!opacity-90 font-medium rounded-lg border-none active:scale-[.98]"
                        >
                            {isCreate ? 'Tạo mục tiêu' : 'Lưu thay đổi'}
                        </Button>
                    )}
                </div>
            }
        >
            <Form form={form} layout="vertical" disabled={isView} className="pt-3">
                <Row gutter={16}>
                    <Col span={14}>
                        <Form.Item
                            name="name"
                            label={<span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Tên Mục Tiêu</span>}
                            rules={[{ required: true, message: 'Vui lòng nhập tên mục tiêu' }]}
                        >
                            <Input placeholder="Ví dụ: Mua laptop mới, Quỹ du lịch Nhật Bản..." className="rounded-lg py-2" />
                        </Form.Item>
                    </Col>
                    <Col span={10}>
                        <Form.Item
                            name="code"
                            label={<span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Mã Mục Tiêu</span>}
                            rules={[{ required: true, message: 'Vui lòng nhập mã mục tiêu' }]}
                        >
                            <Input placeholder="GOAL_01" className="font-mono rounded-lg py-2 uppercase" disabled={isEdit} />
                        </Form.Item>
                    </Col>
                </Row>

                <Row gutter={16}>
                    <Col span={14}>
                        <Form.Item
                            name="target_amount"
                            label={<span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Số Tiền Mục Tiêu (VND)</span>}
                            rules={[{ required: true, message: 'Vui lòng nhập số tiền mục tiêu' }]}
                        >
                            <InputNumber<number>
                                min={1000}
                                step={100000}
                                formatter={(value) => `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                                parser={(value) => (value ? Number(value.replace(/\$\s?|(,*)/g, '')) : 0)}
                                placeholder="50,000,000"
                                className="w-full font-mono text-base font-semibold rounded-lg py-1"
                            />
                        </Form.Item>
                    </Col>
                    <Col span={10}>
                        <Form.Item
                            name="status"
                            label={<span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Trạng Thái</span>}
                        >
                            <Select
                                className="w-full rounded-lg"
                                options={[
                                    { label: '🟢 Đang thực hiện (Active)', value: 'active' },
                                    { label: '✅ Đã hoàn thành (Completed)', value: 'completed' },
                                    { label: '⏸️ Tạm ngưng (Inactive)', value: 'inactive' },
                                ]}
                            />
                        </Form.Item>
                    </Col>
                </Row>

                {/* Icon & Color selector */}
                {!isView && (
                    <div className="mb-4 p-3 bg-surface-container-low rounded-xl border border-outline-variant/30">
                        <div className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-2">
                            Biểu Tượng & Màu Sắc Nhận Diện
                        </div>
                        <div className="flex flex-wrap items-center gap-2 mb-3">
                            {PRESET_ICONS.map((icon) => (
                                <button
                                    key={icon}
                                    type="button"
                                    onClick={() => {
                                        setSelectedIcon(icon);
                                        form.setFieldValue('icon', icon);
                                    }}
                                    className={`w-9 h-9 text-lg rounded-lg flex items-center justify-center transition-all cursor-pointer ${
                                        selectedIcon === icon
                                            ? 'bg-card shadow-sm border-2 border-primary scale-110'
                                            : 'bg-card/50 hover:bg-card border border-border'
                                    }`}
                                >
                                    {icon}
                                </button>
                            ))}
                        </div>
                        <div className="flex items-center gap-2">
                            {PRESET_COLORS.map((color) => (
                                <button
                                    key={color}
                                    type="button"
                                    onClick={() => {
                                        setSelectedColor(color);
                                        form.setFieldValue('color', color);
                                    }}
                                    className={`w-6 h-6 rounded-full transition-transform cursor-pointer ${
                                        selectedColor === color ? 'ring-2 ring-offset-2 ring-primary scale-110' : 'opacity-80 hover:opacity-100'
                                    }`}
                                    style={{ backgroundColor: color }}
                                />
                            ))}
                        </div>
                    </div>
                )}

                <Row gutter={16}>
                    <Col span={24}>
                        <Form.Item
                            name="dates"
                            label={<span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Thời Gian Thực Hiện (Từ ngày - Đến ngày)</span>}
                            rules={[{ required: true, message: 'Vui lòng chọn khoảng thời gian' }]}
                        >
                            <DatePicker.RangePicker className="w-full rounded-lg py-2" format="YYYY-MM-DD" />
                        </Form.Item>
                    </Col>
                </Row>

                <Form.Item
                    name="description"
                    label={<span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Mô Tả / Kế Hoạch Tiết Kiệm</span>}
                >
                    <Input.TextArea
                        rows={3}
                        placeholder="Ghi chú chi tiết về mục tiêu tài chính, lý do và cách bạn sẽ thực hiện..."
                        className="rounded-lg"
                    />
                </Form.Item>
            </Form>
        </Modal>
    );
}
