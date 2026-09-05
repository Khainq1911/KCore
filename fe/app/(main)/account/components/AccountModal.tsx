import React, { useEffect } from 'react';
import { Modal, Form, Input, InputNumber, Switch, Button, App, Select } from 'antd';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiService } from '@/lib/api';
import { useAuth } from '@/components/provider/AuthProvider';
import { useIsMobile } from '@/hooks/use-mobile';

interface AccountModalProps {
    visible: boolean;
    mode: 'create' | 'edit' | 'view';
    initialData?: any;
    onClose: () => void;
}

export const ACCOUNT_TYPES = [
    { value: 'checking', label: 'Tài khoản thanh toán' },
    { value: 'savings', label: 'Tài khoản tiết kiệm' },
    { value: 'e_wallet', label: 'Ví điện tử' },
    { value: 'cash', label: 'Tiền mặt' },
    { value: 'investment', label: 'Đầu tư / Chứng khoán' },
];

export default function AccountModal({ visible, mode, initialData, onClose }: AccountModalProps) {
    const isMobile = useIsMobile();
    const [form] = Form.useForm();
    const { token } = useAuth();
    const queryClient = useQueryClient();
    const { message } = App.useApp();

    // Fetch institutions
    const { data: instData } = useQuery({
        queryKey: ['institutions-dropdown', token],
        queryFn: () => apiService.getAllInstitutions(token!, { limit: 100, is_active: true }),
        enabled: !!token && visible,
    });
    const institutions = instData?.data?.items || [];

    useEffect(() => {
        if (visible) {
            if (mode === 'create') {
                form.resetFields();
                form.setFieldsValue({
                    account_type: 'checking',
                    currency: 'VND',
                    current_balance: 0,
                    is_active: true,
                });
            } else if (initialData) {
                form.setFieldsValue({
                    account_name: initialData.account_name,
                    account_number_mask: initialData.account_number_mask || '',
                    account_type: initialData.account_type,
                    institution_id: initialData.institution_id || undefined,
                    current_balance: initialData.current_balance || 0,
                    is_active: initialData.is_active ?? true,
                });
            }
        }
    }, [visible, mode, initialData, form]);

    const createMutation = useMutation({
        mutationFn: (values: any) =>
            apiService.createAccount(token!, {
                ...values,
                current_balance: Number(values.current_balance) || 0,
                institution_id: values.institution_id || null,
            }),
        onSuccess: () => {
            message.success('Tạo mới tài khoản thành công');
            queryClient.invalidateQueries({ queryKey: ['accounts'] });
            onClose();
        },
        onError: (error: any) => {
            message.error(error.message || 'Có lỗi xảy ra khi tạo tài khoản');
        },
    });

    const updateMutation = useMutation({
        mutationFn: (values: any) =>
            apiService.updateAccount(token!, initialData.id, {
                ...values,
                current_balance: Number(values.current_balance) || 0,
                institution_id: values.institution_id || null,
            }),
        onSuccess: () => {
            message.success('Cập nhật tài khoản thành công');
            queryClient.invalidateQueries({ queryKey: ['accounts'] });
            onClose();
        },
        onError: (error: any) => {
            message.error(error.message || 'Có lỗi xảy ra khi cập nhật tài khoản');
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
        if (mode === 'create') return 'Thêm mới tài khoản';
        if (mode === 'edit') return 'Chỉnh sửa tài khoản';
        return 'Chi tiết tài khoản';
    };

    const isView = mode === 'view';
    const isLoading = createMutation.isPending || updateMutation.isPending;

    return (
        <Modal
            title={getTitle()}
            open={visible}
            onCancel={onClose}
            footer={
                isView
                    ? [
                          <Button key="close" onClick={onClose}>
                              Đóng
                          </Button>,
                      ]
                    : [
                          <Button key="cancel" onClick={onClose}>
                              Hủy
                          </Button>,
                          <Button
                              key="submit"
                              type="primary"
                              onClick={handleSubmit}
                              loading={isLoading}
                          >
                              {mode === 'create' ? 'Tạo mới' : 'Cập nhật'}
                          </Button>,
                      ]
            }
            centered
            width={640}
            styles={{
                body: {
                    maxHeight: isMobile ? 'calc(100dvh - 180px)' : '800px',
                    overflowY: 'auto',
                }
            }}
        >
            <Form
                form={form}
                layout="vertical"
                disabled={isView || isLoading}
                className="mt-4"
            >
                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-4">
                    <Form.Item
                        name="account_name"
                        label="Tên tài khoản"
                        rules={[{ required: true, message: 'Vui lòng nhập tên tài khoản' }]}
                    >
                        <Input placeholder="VD: Tài khoản chính VCB, Ví MoMo" />
                    </Form.Item>

                    <Form.Item
                        name="account_type"
                        label="Loại tài khoản"
                        rules={[{ required: true, message: 'Vui lòng chọn loại tài khoản' }]}
                    >
                        <Select options={ACCOUNT_TYPES} />
                    </Form.Item>

                    <Form.Item
                        name="institution_id"
                        label="Ngân hàng / Tổ chức"
                    >
                        <Select
                            placeholder="Chọn ngân hàng liên kết (tùy chọn)"
                            allowClear
                            showSearch
                            optionFilterProp="label"
                            options={institutions.map((i: any) => ({
                                value: i.id,
                                label: i.short_name ? `${i.short_name} - ${i.name}` : i.name,
                            }))}
                        />
                    </Form.Item>

                    <Form.Item
                        name="account_number_mask"
                        label="Số tài khoản / Mã ẩn"
                    >
                        <Input placeholder="VD: •••• 1234 hoặc 0123456789" className="font-mono" />
                    </Form.Item>

                    <Form.Item
                        name="current_balance"
                        label="Số dư hiện tại (VND)"
                        rules={[{ required: true, message: 'Vui lòng nhập số dư' }]}
                    >
                        <InputNumber
                            className="w-full font-mono"
                            style={{ width: '100%' }}
                            min={0}
                            step={50000}
                            formatter={(value) => `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                            parser={(value) => value?.replace(/\$\s?|(,*)/g, '') as any}
                            suffix="₫"
                        />
                    </Form.Item>

                    <Form.Item
                        name="is_active"
                        label="Trạng thái"
                        valuePropName="checked"
                    >
                        <Switch checkedChildren="Hoạt động" unCheckedChildren="Khóa" />
                    </Form.Item>
                </div>
            </Form>
        </Modal>
    );
}
