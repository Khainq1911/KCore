import React, { useEffect } from 'react';
import { Modal, Form, Input, InputNumber, Switch, Button, App, Select } from 'antd';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiService } from '@/lib/api';
import { useAuth } from '@/components/provider/AuthProvider';
import { useIsMobile } from '@/hooks/use-mobile';

interface CardModalProps {
    visible: boolean;
    mode: 'create' | 'edit' | 'view';
    initialData?: any;
    onClose: () => void;
}

export const CARD_TYPES = [
    { value: 'credit', label: 'Thẻ tín dụng (Credit)' },
    { value: 'debit', label: 'Thẻ ghi nợ (Debit)' },
    { value: 'prepaid', label: 'Thẻ trả trước (Prepaid)' },
];

export const CARD_NETWORKS = [
    { value: 'visa', label: 'VISA' },
    { value: 'mastercard', label: 'Mastercard' },
    { value: 'jcb', label: 'JCB' },
    { value: 'napas', label: 'NAPAS' },
    { value: 'amex', label: 'American Express (AMEX)' },
];

export default function CardModal({ visible, mode, initialData, onClose }: CardModalProps) {
    const isMobile = useIsMobile();
    const [form] = Form.useForm();
    const { token } = useAuth();
    const queryClient = useQueryClient();
    const { message } = App.useApp();

    // Fetch accounts
    const { data: accData } = useQuery({
        queryKey: ['accounts-dropdown', token],
        queryFn: () => apiService.getAllAccounts(token!, { limit: 100, is_active: true }),
        enabled: !!token && visible,
    });
    const accounts = accData?.data?.items || [];

    const liveCardType = Form.useWatch('card_type', form);

    useEffect(() => {
        if (visible) {
            if (mode === 'create') {
                form.resetFields();
                form.setFieldsValue({
                    card_type: 'credit',
                    card_network: 'visa',
                    credit_limit: 0,
                    expiry_month: 12,
                    expiry_year: 2028,
                    statement_date: 20,
                    payment_due_date: 5,
                    is_active: true,
                });
            } else if (initialData) {
                form.setFieldsValue({
                    account_id: initialData.account_id,
                    card_name: initialData.card_name,
                    card_type: initialData.card_type,
                    card_network: initialData.card_network,
                    last_4_digits: initialData.last_4_digits || '',
                    expiry_month: initialData.expiry_month,
                    expiry_year: initialData.expiry_year,
                    credit_limit: initialData.credit_limit || 0,
                    statement_date: initialData.statement_date,
                    payment_due_date: initialData.payment_due_date,
                    is_active: initialData.is_active ?? true,
                });
            }
        }
    }, [visible, mode, initialData, form]);

    const createMutation = useMutation({
        mutationFn: (values: any) =>
            apiService.createCard(token!, {
                ...values,
                credit_limit: Number(values.credit_limit) || 0,
                expiry_month: values.expiry_month ? Number(values.expiry_month) : null,
                expiry_year: values.expiry_year ? Number(values.expiry_year) : null,
                statement_date: values.statement_date ? Number(values.statement_date) : null,
                payment_due_date: values.payment_due_date ? Number(values.payment_due_date) : null,
            }),
        onSuccess: () => {
            message.success('Tạo mới thẻ thanh toán thành công');
            queryClient.invalidateQueries({ queryKey: ['cards'] });
            onClose();
        },
        onError: (error: any) => {
            message.error(error.message || 'Có lỗi xảy ra khi tạo thẻ');
        },
    });

    const updateMutation = useMutation({
        mutationFn: (values: any) =>
            apiService.updateCard(token!, initialData.id, {
                ...values,
                credit_limit: Number(values.credit_limit) || 0,
                expiry_month: values.expiry_month ? Number(values.expiry_month) : null,
                expiry_year: values.expiry_year ? Number(values.expiry_year) : null,
                statement_date: values.statement_date ? Number(values.statement_date) : null,
                payment_due_date: values.payment_due_date ? Number(values.payment_due_date) : null,
            }),
        onSuccess: () => {
            message.success('Cập nhật thẻ thanh toán thành công');
            queryClient.invalidateQueries({ queryKey: ['cards'] });
            onClose();
        },
        onError: (error: any) => {
            message.error(error.message || 'Có lỗi xảy ra khi cập nhật thẻ');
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
        if (mode === 'create') return 'Thêm mới thẻ thanh toán';
        if (mode === 'edit') return 'Chỉnh sửa thẻ thanh toán';
        return 'Chi tiết thẻ thanh toán';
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
                        name="account_id"
                        label="Tài khoản liên kết"
                        rules={[{ required: true, message: 'Vui lòng chọn tài khoản' }]}
                    >
                        <Select
                            placeholder="Chọn tài khoản liên kết..."
                            showSearch
                            optionFilterProp="label"
                            options={accounts.map((a: any) => ({
                                value: a.id,
                                label: `${a.account_name} (${a.institution?.short_name || 'Độc lập'})`,
                            }))}
                        />
                    </Form.Item>

                    <Form.Item
                        name="card_name"
                        label="Tên in trên thẻ"
                        rules={[{ required: true, message: 'Vui lòng nhập tên thẻ' }]}
                    >
                        <Input placeholder="VD: VCB VISA SIGNATURE" className="font-mono uppercase" />
                    </Form.Item>

                    <Form.Item
                        name="card_type"
                        label="Loại thẻ"
                        rules={[{ required: true, message: 'Vui lòng chọn loại thẻ' }]}
                    >
                        <Select options={CARD_TYPES} />
                    </Form.Item>

                    <Form.Item
                        name="card_network"
                        label="Mạng thanh toán"
                        rules={[{ required: true, message: 'Vui lòng chọn mạng thẻ' }]}
                    >
                        <Select options={CARD_NETWORKS} />
                    </Form.Item>

                    <Form.Item
                        name="last_4_digits"
                        label="4 số cuối thẻ"
                    >
                        <Input placeholder="8888" maxLength={4} className="font-mono" />
                    </Form.Item>

                    <div className="grid grid-cols-2 gap-2">
                        <Form.Item
                            name="expiry_month"
                            label="Tháng hết hạn"
                        >
                            <InputNumber min={1} max={12} placeholder="MM (1-12)" className="w-full font-mono" />
                        </Form.Item>
                        <Form.Item
                            name="expiry_year"
                            label="Năm hết hạn"
                        >
                            <InputNumber min={2024} max={2040} placeholder="YYYY (2028)" className="w-full font-mono" />
                        </Form.Item>
                    </div>

                    {liveCardType === 'credit' && (
                        <>
                            <Form.Item
                                name="credit_limit"
                                label="Hạn mức tín dụng (VND)"
                            >
                                <InputNumber
                                    className="w-full font-mono"
                                    min={0}
                                    step={1000000}
                                    formatter={(value) => `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                                    parser={(value) => value?.replace(/\$\s?|(,*)/g, '') as any}
                                    suffix="₫"
                                />
                            </Form.Item>

                            <div className="grid grid-cols-2 gap-2">
                                <Form.Item
                                    name="statement_date"
                                    label="Ngày sao kê"
                                >
                                    <InputNumber min={1} max={31} placeholder="Ngày (1-31)" className="w-full font-mono" />
                                </Form.Item>
                                <Form.Item
                                    name="payment_due_date"
                                    label="Hạn thanh toán"
                                >
                                    <InputNumber min={1} max={31} placeholder="Ngày (1-31)" className="w-full font-mono" />
                                </Form.Item>
                            </div>
                        </>
                    )}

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
