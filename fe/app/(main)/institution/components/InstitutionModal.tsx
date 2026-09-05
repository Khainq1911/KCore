import React, { useEffect } from 'react';
import { Modal, Form, Input, Switch, Button, App, Select, Avatar } from 'antd';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiService } from '@/lib/api';
import { useAuth } from '@/components/provider/AuthProvider';
import { useIsMobile } from '@/hooks/use-mobile';

interface InstitutionModalProps {
    visible: boolean;
    mode: 'create' | 'edit' | 'view';
    initialData?: any;
    onClose: () => void;
}

const POPULAR_VN_BANKS = [
    { name: 'Ngân hàng Ngoại thương Việt Nam', short_name: 'Vietcombank', bank_code: 'VCB', country: 'VN', logo_url: 'https://cdn.haitrieu.com/wp-content/uploads/2022/02/Logo-Vietcombank.png', website: 'https://www.vietcombank.com.vn' },
    { name: 'Ngân hàng Kỹ thương Việt Nam', short_name: 'Techcombank', bank_code: 'TCB', country: 'VN', logo_url: 'https://cdn.haitrieu.com/wp-content/uploads/2022/01/Logo-Techcombank.png', website: 'https://techcombank.com' },
    { name: 'Ngân hàng Quân đội', short_name: 'MBBank', bank_code: 'MB', country: 'VN', logo_url: 'https://cdn.haitrieu.com/wp-content/uploads/2022/02/Logo-MB-Bank-MBB.png', website: 'https://mbbank.com.vn' },
    { name: 'Ngân hàng Đầu tư và Phát triển Việt Nam', short_name: 'BIDV', bank_code: 'BIDV', country: 'VN', logo_url: 'https://cdn.haitrieu.com/wp-content/uploads/2022/01/Logo-BIDV.png', website: 'https://bidv.com.vn' },
    { name: 'Ngân hàng Nông nghiệp & PTNT Việt Nam', short_name: 'Agribank', bank_code: 'VBA', country: 'VN', logo_url: 'https://cdn.haitrieu.com/wp-content/uploads/2022/01/Logo-Agribank-H.png', website: 'https://agribank.com.vn' },
    { name: 'Ngân hàng Việt Nam Thịnh Vượng', short_name: 'VPBank', bank_code: 'VPB', country: 'VN', logo_url: 'https://cdn.haitrieu.com/wp-content/uploads/2022/01/Logo-VPBank.png', website: 'https://vpbank.com.vn' },
    { name: 'Ngân hàng Á Châu', short_name: 'ACB', bank_code: 'ACB', country: 'VN', logo_url: 'https://cdn.haitrieu.com/wp-content/uploads/2022/01/Logo-ACB.png', website: 'https://acb.com.vn' },
    { name: 'Ngân hàng Tiên Phong', short_name: 'TPBank', bank_code: 'TPB', country: 'VN', logo_url: 'https://cdn.haitrieu.com/wp-content/uploads/2022/01/Logo-TPBank.png', website: 'https://tpb.vn' },
    { name: 'Ví điện tử MoMo', short_name: 'MoMo', bank_code: 'MOMO', country: 'VN', logo_url: 'https://upload.wikimedia.org/wikipedia/vi/f/fe/MoMo_Logo.png', website: 'https://momo.vn' },
    { name: 'Ví điện tử ZaloPay', short_name: 'ZaloPay', bank_code: 'ZALOPAY', country: 'VN', logo_url: 'https://cdn.haitrieu.com/wp-content/uploads/2022/10/Logo-ZaloPay-Square.png', website: 'https://zalopay.vn' },
];

export default function InstitutionModal({ visible, mode, initialData, onClose }: InstitutionModalProps) {
    const isMobile = useIsMobile();
    const [form] = Form.useForm();
    const { token } = useAuth();
    const queryClient = useQueryClient();
    const { message } = App.useApp();

    useEffect(() => {
        if (visible) {
            if (mode === 'create') {
                form.resetFields();
                form.setFieldsValue({
                    country: 'VN',
                    is_active: true,
                });
            } else if (initialData) {
                form.setFieldsValue({
                    name: initialData.name,
                    short_name: initialData.short_name || '',
                    bank_code: initialData.bank_code || '',
                    logo_url: initialData.logo_url || '',
                    country: initialData.country || 'VN',
                    website: initialData.website || '',
                    is_active: initialData.is_active ?? true,
                });
            }
        }
    }, [visible, mode, initialData, form]);

    const createMutation = useMutation({
        mutationFn: (values: any) => apiService.createInstitution(token!, values),
        onSuccess: () => {
            message.success('Tạo mới tổ chức tài chính thành công');
            queryClient.invalidateQueries({ queryKey: ['institutions'] });
            onClose();
        },
        onError: (error: any) => {
            message.error(error.message || 'Có lỗi xảy ra khi tạo tổ chức');
        },
    });

    const updateMutation = useMutation({
        mutationFn: (values: any) => apiService.updateInstitution(token!, initialData.id, values),
        onSuccess: () => {
            message.success('Cập nhật tổ chức tài chính thành công');
            queryClient.invalidateQueries({ queryKey: ['institutions'] });
            onClose();
        },
        onError: (error: any) => {
            message.error(error.message || 'Có lỗi xảy ra khi cập nhật tổ chức');
        },
    });

    const handleSelectPreset = (presetCode: string) => {
        const found = POPULAR_VN_BANKS.find(b => b.bank_code === presetCode);
        if (found) {
            form.setFieldsValue({
                name: found.name,
                short_name: found.short_name,
                bank_code: found.bank_code,
                logo_url: found.logo_url,
                country: found.country,
                website: found.website,
            });
        }
    };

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
        if (mode === 'create') return 'Thêm mới tổ chức tài chính';
        if (mode === 'edit') return 'Chỉnh sửa tổ chức tài chính';
        return 'Chi tiết tổ chức tài chính';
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
                {mode === 'create' && (
                    <div className="mb-4">
                        <label className="font-mono text-xs font-medium text-muted-foreground uppercase tracking-wide block mb-1">
                            Chọn ngân hàng mẫu (Tự động điền)
                        </label>
                        <Select
                            placeholder="Chọn ngân hàng / ví điện tử phổ biến..."
                            onChange={handleSelectPreset}
                            allowClear
                            className="w-full"
                            options={POPULAR_VN_BANKS.map((b) => ({
                                label: (
                                    <div className="flex items-center gap-2">
                                        <Avatar src={b.logo_url} size={18} className="bg-white">
                                            {b.short_name[0]}
                                        </Avatar>
                                        <span className="font-medium text-foreground">{b.short_name}</span>
                                        <span className="text-muted-foreground text-xs font-mono">({b.bank_code})</span>
                                    </div>
                                ),
                                value: b.bank_code,
                            }))}
                        />
                    </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-4">
                    <Form.Item
                        name="name"
                        label="Tên tổ chức / Ngân hàng"
                        rules={[{ required: true, message: 'Vui lòng nhập tên tổ chức' }]}
                    >
                        <Input placeholder="VD: Ngân hàng TMCP Ngoại thương Việt Nam" />
                    </Form.Item>

                    <Form.Item
                        name="short_name"
                        label="Tên viết tắt"
                    >
                        <Input placeholder="VD: Vietcombank, Momo" />
                    </Form.Item>

                    <Form.Item
                        name="bank_code"
                        label="Mã ngân hàng (Bank Code)"
                    >
                        <Input placeholder="VD: VCB, TCB, MB" className="font-mono uppercase" />
                    </Form.Item>

                    <Form.Item
                        name="country"
                        label="Quốc gia"
                    >
                        <Input placeholder="VD: VN" className="font-mono uppercase" />
                    </Form.Item>

                    <Form.Item
                        name="logo_url"
                        label="URL Logo"
                    >
                        <Input placeholder="https://domain.com/logo.png" className="font-mono text-xs" />
                    </Form.Item>

                    <Form.Item
                        name="website"
                        label="Website"
                    >
                        <Input placeholder="https://vietcombank.com.vn" className="font-mono text-xs" />
                    </Form.Item>
                </div>

                <Form.Item
                    name="is_active"
                    label="Trạng thái"
                    valuePropName="checked"
                >
                    <Switch checkedChildren="Hoạt động" unCheckedChildren="Khóa" />
                </Form.Item>
            </Form>
        </Modal>
    );
}
