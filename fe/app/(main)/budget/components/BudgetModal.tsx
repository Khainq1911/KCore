"use client";

import React, { useEffect, useState } from 'react';
import { Modal, Form, Input, Select, InputNumber, Switch, Slider, Button, DatePicker, Radio, App } from 'antd';
import { WalletOutlined } from '@ant-design/icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import dayjs from 'dayjs';
import { useAuth } from '@/components/provider/AuthProvider';
import { useIsMobile } from '@/hooks/use-mobile';
import { apiService } from '@/lib/api';

const { RangePicker } = DatePicker;

interface BudgetModalProps {
    visible: boolean;
    mode: 'create' | 'edit' | 'view';
    ownerType?: 'user' | 'group';
    defaultOwnerType?: 'user' | 'group';
    groupId?: string;
    initialData?: any;
    onClose: () => void;
    onSuccess?: () => void;
    onViewTransactions?: (budget: any) => void;
}

export default function BudgetModal({
    visible,
    mode,
    ownerType,
    defaultOwnerType = 'user',
    groupId,
    initialData,
    onClose,
    onSuccess,
    onViewTransactions,
}: BudgetModalProps) {
    const isMobile = useIsMobile();
    const [form] = Form.useForm();
    const { token } = useAuth();
    const queryClient = useQueryClient();
    const { message } = App.useApp();

    const targetOwnerType = ownerType || defaultOwnerType || 'user';
    const [currentOwnerType, setCurrentOwnerType] = useState<'user' | 'group'>(targetOwnerType);
    const [selectedGroupId, setSelectedGroupId] = useState<string | undefined>(groupId);
    const [scopeType, setScopeType] = useState<'all' | 'categories'>('all');
    const [alertEnabled, setAlertEnabled] = useState<boolean>(true);

    // Sync state when props or initialData change
    useEffect(() => {
        if (groupId) {
            setSelectedGroupId(groupId);
        } else if (initialData?.group_id) {
            setSelectedGroupId(initialData.group_id);
        }
        if (ownerType) {
            setCurrentOwnerType(ownerType);
        } else if (initialData?.owner_type) {
            setCurrentOwnerType(initialData.owner_type);
        } else if (defaultOwnerType) {
            setCurrentOwnerType(defaultOwnerType);
        }
    }, [groupId, ownerType, defaultOwnerType, initialData]);

    // Fetch user groups if ownerType is group and groupId is not fixed
    const { data: groupsData } = useQuery({
        queryKey: ['myGroupsListForBudgetModal'],
        queryFn: () => apiService.getAllGroups(token!, 1, 100),
        enabled: !!token && currentOwnerType === 'group' && !groupId && visible,
    });

    const groupsList = groupsData?.items || groupsData?.data?.items || (Array.isArray(groupsData?.data) ? groupsData.data : (Array.isArray(groupsData) ? groupsData : []));

    // Fetch relevant categories (user or group)
    const effectiveGroupId = groupId || selectedGroupId;
    const { data: categoriesData, isLoading: isCategoriesLoading } = useQuery({
        queryKey: ['categoriesForBudgetModal', currentOwnerType, effectiveGroupId],
        queryFn: () =>
            apiService.getAllCategories(token!, {
                owner_type: currentOwnerType,
                group_id: currentOwnerType === 'group' ? effectiveGroupId : undefined,
                limit: 100,
                status: 'active',
            }),
        enabled: !!token && visible && scopeType === 'categories' && (currentOwnerType === 'user' || (currentOwnerType === 'group' && !!effectiveGroupId)),
    });

    const categoriesList = categoriesData?.items || categoriesData?.data?.items || (Array.isArray(categoriesData?.data) ? categoriesData.data : (Array.isArray(categoriesData) ? categoriesData : []));

    useEffect(() => {
        if (visible) {
            if (mode === 'create') {
                form.resetFields();
                const owner = ownerType || defaultOwnerType || 'user';
                setCurrentOwnerType(owner);
                setSelectedGroupId(groupId);
                setScopeType('all');
                setAlertEnabled(true);

                // Default date range to current month
                const start = dayjs().startOf('month');
                const end = dayjs().endOf('month');

                form.setFieldsValue({
                    owner_type: owner,
                    group_id: groupId,
                    period_type: 'monthly',
                    date_range: [start, end],
                    scope_type: 'all',
                    status: 'active',
                    alert_enabled: true,
                    alert_threshold: 80,
                });
            } else if (initialData) {
                const owner = initialData.owner_type || ownerType || 'user';
                setCurrentOwnerType(owner);
                setSelectedGroupId(initialData.group_id || groupId);
                setScopeType(initialData.scope_type || 'all');
                setAlertEnabled(initialData.alert_enabled ?? false);

                const start = initialData.start_date ? dayjs(initialData.start_date) : dayjs().startOf('month');
                const end = initialData.end_date ? dayjs(initialData.end_date) : dayjs().endOf('month');

                const initialCatIds = initialData.categories?.map((c: any) => c.id || c) || [];

                form.setFieldsValue({
                    code: initialData.code,
                    name: initialData.name,
                    icon: initialData.icon || '',
                    owner_type: owner,
                    group_id: initialData.group_id || groupId,
                    amount_limit: initialData.amount_limit,
                    period_type: initialData.period_type || 'monthly',
                    date_range: [start, end],
                    scope_type: initialData.scope_type || 'all',
                    category_ids: initialCatIds,
                    alert_enabled: initialData.alert_enabled ?? false,
                    alert_threshold: initialData.alert_threshold ?? 80,
                    status: initialData.status || 'active',
                    description: initialData.description || '',
                });
            }
        }
    }, [visible, mode, initialData, ownerType, defaultOwnerType, groupId, form]);

    // Handle period type changes to auto-suggest date range
    const handlePeriodChange = (period: string) => {
        let start = dayjs();
        let end = dayjs();

        switch (period) {
            case 'weekly':
                start = dayjs().startOf('week');
                end = dayjs().endOf('week');
                break;
            case 'monthly':
                start = dayjs().startOf('month');
                end = dayjs().endOf('month');
                break;
            case 'quarterly':
                const currentMonth = dayjs().month();
                const quarterStartMonth = Math.floor(currentMonth / 3) * 3;
                start = dayjs().month(quarterStartMonth).startOf('month');
                end = dayjs().month(quarterStartMonth + 2).endOf('month');
                break;
            case 'yearly':
                start = dayjs().startOf('year');
                end = dayjs().endOf('year');
                break;
            default:
                break;
        }

        if (period !== 'custom') {
            form.setFieldValue('date_range', [start, end]);
        }
    };

    const createMutation = useMutation({
        mutationFn: (values: any) => {
            const [startDate, endDate] = values.date_range || [];
            const payload: any = {
                code: values.code?.trim()?.toUpperCase(),
                name: values.name?.trim(),
                icon: values.icon?.trim() || undefined,
                owner_type: currentOwnerType,
                group_id: currentOwnerType === 'group' ? (groupId || values.group_id) : undefined,
                amount_limit: Number(values.amount_limit),
                period_type: values.period_type,
                start_date: startDate ? startDate.format('YYYY-MM-DD') : dayjs().format('YYYY-MM-DD'),
                end_date: endDate ? endDate.format('YYYY-MM-DD') : dayjs().format('YYYY-MM-DD'),
                scope_type: values.scope_type,
                alert_enabled: !!values.alert_enabled,
                alert_threshold: values.alert_enabled ? Number(values.alert_threshold || 80) : undefined,
                status: values.status || 'active',
                description: values.description?.trim() || '',
                category_ids: values.scope_type === 'categories' ? values.category_ids : [],
            };
            return apiService.createBudget(token!, payload);
        },
        onSuccess: () => {
            message.success('Tạo mới ngân sách thành công');
            queryClient.invalidateQueries({ queryKey: ['budgets'] });
            queryClient.invalidateQueries({ queryKey: ['groupBudgets'] });
            queryClient.invalidateQueries({ queryKey: ['personalBudgets'] });
            if (onSuccess) onSuccess();
            onClose();
        },
        onError: (error: any) => {
            message.error(error?.message || 'Có lỗi xảy ra khi tạo ngân sách');
        },
    });

    const updateMutation = useMutation({
        mutationFn: (values: any) => {
            const [startDate, endDate] = values.date_range || [];
            const payload: any = {
                name: values.name?.trim(),
                icon: values.icon?.trim() || undefined,
                amount_limit: Number(values.amount_limit),
                period_type: values.period_type,
                start_date: startDate ? startDate.format('YYYY-MM-DD') : undefined,
                end_date: endDate ? endDate.format('YYYY-MM-DD') : undefined,
                scope_type: values.scope_type,
                alert_enabled: values.alert_enabled,
                alert_threshold: values.alert_enabled ? Number(values.alert_threshold || 80) : undefined,
                status: values.status,
                description: values.description?.trim() || '',
                category_ids: values.scope_type === 'categories' ? values.category_ids : [],
            };
            return apiService.updateBudget(token!, initialData.id, payload);
        },
        onSuccess: () => {
            message.success('Cập nhật ngân sách thành công');
            queryClient.invalidateQueries({ queryKey: ['budgets'] });
            queryClient.invalidateQueries({ queryKey: ['groupBudgets'] });
            queryClient.invalidateQueries({ queryKey: ['personalBudgets'] });
            if (onSuccess) onSuccess();
            onClose();
        },
        onError: (error: any) => {
            message.error(error?.message || 'Có lỗi xảy ra khi cập nhật ngân sách');
        },
    });

    const handleSubmit = () => {
        form.validateFields().then((values) => {
            if (mode === 'create') {
                createMutation.mutate(values);
            } else if (mode === 'edit') {
                updateMutation.mutate(values);
            }
        });
    };

    const getTitle = () => {
        const ownerText = currentOwnerType === 'group' ? 'ngân sách nhóm' : 'ngân sách cá nhân';
        if (mode === 'create') return `Thêm mới ${ownerText}`;
        if (mode === 'edit') return `Chỉnh sửa ${ownerText}`;
        return `Chi tiết ${ownerText}`;
    };

    const isView = mode === 'view';
    const isLoading = createMutation.isPending || updateMutation.isPending;

    return (
        <Modal
            title={<span className="text-foreground font-semibold text-lg">{getTitle()}</span>}
            open={visible}
            onCancel={onClose}
            centered
            width={680}
            styles={{
                body: {
                    maxHeight: isMobile ? 'calc(100dvh - 180px)' : '800px',
                    overflowY: 'auto',
                }
            }}
            footer={
                isView
                    ? [
                          onViewTransactions && initialData && (
                              <Button
                                  key="view-txs"
                                  type="primary"
                                  icon={<WalletOutlined />}
                                  onClick={() => {
                                      onClose();
                                      onViewTransactions(initialData);
                                  }}
                                  className="bg-primary-container text-on-primary-container font-semibold mr-auto"
                              >
                                  Xem các giao dịch
                              </Button>
                          ),
                          <Button key="close" onClick={onClose}>
                              Đóng
                          </Button>,
                      ].filter(Boolean)
                    : [
                          <Button key="cancel" onClick={onClose} disabled={isLoading}>
                              Hủy
                          </Button>,
                          <Button
                              key="submit"
                              type="primary"
                              onClick={handleSubmit}
                              loading={isLoading}
                              className="bg-primary-container text-on-primary-container font-semibold"
                          >
                              {mode === 'create' ? 'Tạo mới' : 'Cập nhật'}
                          </Button>,
                      ]
            }
        >
            <Form
                form={form}
                layout="vertical"
                disabled={isView || isLoading}
                className="mt-4"
                initialValues={{
                    owner_type: targetOwnerType,
                    period_type: 'monthly',
                    scope_type: 'all',
                    status: 'active',
                    alert_enabled: true,
                    alert_threshold: 80,
                }}
            >
                {/* Show Owner Type Selector only if not explicitly locked by ownerType prop */}
                {!ownerType && mode === 'create' && !groupId && (
                    <Form.Item label="Đối tượng áp dụng" name="owner_type">
                        <Radio.Group
                            onChange={(e) => {
                                setCurrentOwnerType(e.target.value);
                                form.setFieldValue('category_ids', []);
                            }}
                            buttonStyle="solid"
                        >
                            <Radio.Button value="user">Cá nhân</Radio.Button>
                            <Radio.Button value="group">Nhóm</Radio.Button>
                        </Radio.Group>
                    </Form.Item>
                )}

                {/* Group Selector if ownerType is group and groupId is not fixed */}
                {currentOwnerType === 'group' && !groupId && (
                    <Form.Item
                        label="Chọn nhóm"
                        name="group_id"
                        rules={[{ required: true, message: 'Vui lòng chọn nhóm áp dụng ngân sách' }]}
                    >
                        <Select
                            placeholder="Chọn nhóm áp dụng"
                            disabled={mode !== 'create'}
                            onChange={(val) => {
                                setSelectedGroupId(val);
                                form.setFieldValue('category_ids', []);
                            }}
                            options={groupsList.map((g: any) => ({
                                label: `${g.name} (${g.code})`,
                                value: g.id,
                            }))}
                        />
                    </Form.Item>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4">
                    <Form.Item
                        label="Mã ngân sách"
                        name="code"
                        rules={[
                            { required: true, message: 'Vui lòng nhập mã ngân sách' },
                            { pattern: /^[A-Za-z0-9_-]+$/, message: 'Mã chỉ chứa chữ cái, số, gạch nối hoặc gạch dưới' },
                        ]}
                    >
                        <Input
                            placeholder="VD: BG_FOOD_2026, BG_TEAM_Q3"
                            disabled={mode === 'edit' || isView}
                            className="font-mono uppercase"
                            onChange={(e) => {
                                form.setFieldsValue({ code: e.target.value.toUpperCase() });
                            }}
                        />
                    </Form.Item>

                    <Form.Item
                        label="Tên ngân sách"
                        name="name"
                        rules={[{ required: true, message: 'Vui lòng nhập tên ngân sách' }]}
                    >
                        <Input placeholder="VD: Chi tiêu ăn uống tháng 8" />
                    </Form.Item>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4">
                    <Form.Item
                        label="Hạn mức ngân sách (VNĐ)"
                        name="amount_limit"
                        rules={[
                            { required: true, message: 'Vui lòng nhập hạn mức ngân sách' },
                            { type: 'number', min: 1, message: 'Hạn mức phải lớn hơn 0' },
                        ]}
                    >
                        <InputNumber
                            className="w-full font-mono text-base"
                            style={{ width: '100%' }}
                            placeholder="0"
                            formatter={(value) => `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                            parser={(value) => Number(value?.replace(/\$\s?|(,*)/g, '')) as any}
                            suffix="₫"
                        />
                    </Form.Item>

                    <Form.Item
                        label="Chu kỳ lặp lại"
                        name="period_type"
                        rules={[{ required: true, message: 'Vui lòng chọn chu kỳ' }]}
                    >
                        <Select
                            placeholder="Chọn chu kỳ"
                            onChange={handlePeriodChange}
                            options={[
                                { label: 'Hàng tuần (Weekly)', value: 'weekly' },
                                { label: 'Hàng tháng (Monthly)', value: 'monthly' },
                                { label: 'Hàng quý (Quarterly)', value: 'quarterly' },
                                { label: 'Hàng năm (Yearly)', value: 'yearly' },
                                { label: 'Tùy chỉnh (Custom)', value: 'custom' },
                            ]}
                        />
                    </Form.Item>
                </div>

                <Form.Item
                    label="Khoảng thời gian hiệu lực"
                    name="date_range"
                    rules={[{ required: true, message: 'Vui lòng chọn ngày bắt đầu và kết thúc' }]}
                >
                    <RangePicker
                        format="DD/MM/YYYY"
                        className="w-full"
                        placeholder={['Ngày bắt đầu', 'Ngày kết thúc']}
                    />
                </Form.Item>

                <div className="bg-surface-container-low/50 p-4 rounded-xl border border-outline-variant/30 mb-4 space-y-4">
                    <Form.Item
                        label="Phạm vi áp dụng ngân sách"
                        name="scope_type"
                        rules={[{ required: true, message: 'Vui lòng chọn phạm vi áp dụng' }]}
                        className="!mb-2"
                    >
                        <Radio.Group
                            onChange={(e) => {
                                setScopeType(e.target.value);
                                if (e.target.value === 'all') {
                                    form.setFieldValue('category_ids', []);
                                }
                            }}
                        >
                            <Radio value="all">Toàn bộ chi tiêu</Radio>
                            <Radio value="categories">Danh mục chỉ định</Radio>
                        </Radio.Group>
                    </Form.Item>

                    {scopeType === 'categories' && (
                        <Form.Item
                            label="Chọn các danh mục áp dụng"
                            name="category_ids"
                            rules={[{ required: true, message: 'Vui lòng chọn ít nhất một danh mục' }]}
                            className="!mb-0"
                        >
                            <Select
                                mode="multiple"
                                placeholder={isCategoriesLoading ? 'Đang tải danh mục...' : 'Chọn một hoặc nhiều danh mục'}
                                loading={isCategoriesLoading}
                                allowClear
                                options={categoriesList.map((cat: any) => ({
                                    label: `${cat.name} (${cat.code})`,
                                    value: cat.id,
                                }))}
                            />
                        </Form.Item>
                    )}
                </div>

                <div className="bg-surface-container-low/50 p-4 rounded-xl border border-outline-variant/30 mb-4 space-y-3">
                    <div className="flex items-center justify-between">
                        <div>
                            <span className="font-medium text-foreground text-sm">Cảnh báo vượt ngưỡng chi tiêu</span>
                            <p className="text-xs text-muted-foreground m-0">Nhận cảnh báo khi số tiền đã tiêu đạt tỷ lệ hạn mức</p>
                        </div>
                        <Form.Item
                            name="alert_enabled"
                            valuePropName="checked"
                            className="!mb-0"
                        >
                            <Switch
                                checked={alertEnabled}
                                onChange={(checked) => setAlertEnabled(checked)}
                            />
                        </Form.Item>
                    </div>

                    {alertEnabled && (
                        <Form.Item
                            label="Ngưỡng kích hoạt cảnh báo (%)"
                            name="alert_threshold"
                            rules={[
                                { required: true, message: 'Vui lòng chọn ngưỡng cảnh báo' },
                                { type: 'number', min: 1, max: 100, message: 'Ngưỡng từ 1% đến 100%' },
                            ]}
                            className="!mb-0"
                        >
                            <div className="flex items-center gap-4">
                                <Slider
                                    min={1}
                                    max={100}
                                    className="flex-1"
                                    marks={{ 50: '50%', 80: '80%', 100: '100%' }}
                                />
                                <InputNumber
                                    min={1}
                                    max={100}
                                    formatter={(value) => `${value}%`}
                                    parser={(value) => Number(value?.replace('%', '')) as any}
                                    className="w-24 font-mono"
                                />
                            </div>
                        </Form.Item>
                    )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4">
                    <Form.Item
                        name="status"
                        label="Trạng thái"
                        valuePropName="checked"
                        getValueProps={(value) => ({ checked: value === 'active' })}
                        getValueFromEvent={(e) => (e ? 'active' : 'inactive')}
                    >
                        <Switch checkedChildren="Hoạt động" unCheckedChildren="Khóa" />
                    </Form.Item>
                </div>

                <Form.Item name="description" label="Mô tả / Ghi chú">
                    <Input.TextArea rows={3} placeholder="Ghi chú chi tiết về mục tiêu ngân sách này..." />
                </Form.Item>
            </Form>
        </Modal>
    );
}
