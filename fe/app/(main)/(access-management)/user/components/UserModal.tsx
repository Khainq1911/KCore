import React, { useEffect } from 'react';
import { Modal, Form, Input, Switch, Button, App, Tabs } from 'antd';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiService } from '@/lib/api';
import { useAuth } from '@/components/provider/AuthProvider';
import { useIsMobile } from '@/hooks/use-mobile';
import UserRoleAssign from './UserRoleAssign';

interface UserModalProps {
    visible: boolean;
    mode: 'create' | 'edit' | 'view';
    initialData?: any;
    onClose: () => void;
}

export default function UserModal({ visible, mode, initialData, onClose }: UserModalProps) {
    const isMobile = useIsMobile();
    const [form] = Form.useForm();
    const { token } = useAuth();
    const queryClient = useQueryClient();
    const { message } = App.useApp();

    useEffect(() => {
        if (visible) {
            if (mode === 'create') {
                form.resetFields();
                form.setFieldsValue({ status: 'active' });
            } else if (initialData) {
                form.setFieldsValue({
                    name: initialData.name,
                    email: initialData.email,
                    phone: initialData.phone,
                    status: initialData.status,
                    password: '',
                });
            }
        }
    }, [visible, mode, initialData, form]);

    const createMutation = useMutation({
        mutationFn: (values: any) => apiService.createUser(token!, values),
        onSuccess: () => {
            message.success('Tạo mới người dùng thành công');
            queryClient.invalidateQueries({ queryKey: ['allUsers'] });
            onClose();
        },
        onError: (error: any) => {
            message.error(error.message || 'Có lỗi xảy ra khi tạo người dùng');
        }
    });

    const updateMutation = useMutation({
        mutationFn: (values: any) => apiService.updateUser(token!, initialData.id, values),
        onSuccess: () => {
            message.success('Cập nhật người dùng thành công');
            queryClient.invalidateQueries({ queryKey: ['allUsers'] });
            onClose();
        },
        onError: (error: any) => {
            message.error(error.message || 'Có lỗi xảy ra khi cập nhật người dùng');
        }
    });

    const handleSubmit = () => {
        form.validateFields().then(values => {
            if (mode === 'create') {
                createMutation.mutate(values);
            } else if (mode === 'edit') {
                const { password, ...updateValues } = values;
                const payload = password ? { ...updateValues, password } : updateValues;
                updateMutation.mutate(payload);
            }
        });
    };

    const getTitle = () => {
        if (mode === 'create') return 'Thêm mới người dùng';
        if (mode === 'edit') return 'Chỉnh sửa người dùng';
        return 'Chi tiết người dùng';
    };

    const isView = mode === 'view';
    const isLoading = createMutation.isPending || updateMutation.isPending;

    return (
        <Modal
            title={getTitle()}
            open={visible}
            onCancel={onClose}
            styles={{
                body: {
                    maxHeight: isMobile ? 'calc(100dvh - 180px)' : '800px',
                    overflowY: 'auto',
                }
            }}
            footer={
                isView ? [
                    <Button key="close" onClick={onClose}>Đóng</Button>
                ] : [
                    <Button key="cancel" onClick={onClose}>Hủy</Button>,
                    <Button key="submit" type="primary" onClick={handleSubmit} loading={isLoading}>
                        {mode === 'create' ? 'Tạo mới' : 'Cập nhật'}
                    </Button>
                ]
            }
        >
            <Tabs
                defaultActiveKey="info"
                items={[
                    {
                        key: 'info',
                        label: 'Thông tin cơ bản',
                        children: (
                            <Form form={form} layout="vertical" disabled={isView || isLoading} className="mt-4">
                                <Form.Item
                                    name="name"
                                    label="Họ và tên"
                                    rules={[{ required: true, message: 'Vui lòng nhập họ và tên' }]}
                                >
                                    <Input placeholder="Nhập họ và tên" />
                                </Form.Item>

                                <Form.Item
                                    name="email"
                                    label="Email"
                                    rules={[
                                        { required: true, message: 'Vui lòng nhập email' },
                                        { type: 'email', message: 'Email không hợp lệ' }
                                    ]}
                                >
                                    <Input placeholder="Nhập email" />
                                </Form.Item>

                                <Form.Item
                                    name="phone"
                                    label="Số điện thoại"
                                >
                                    <Input placeholder="Nhập số điện thoại" />
                                </Form.Item>

                                {mode === 'create' ? (
                                    <Form.Item
                                        name="password"
                                        label="Mật khẩu"
                                        rules={[{ required: true, message: 'Vui lòng nhập mật khẩu' }]}
                                    >
                                        <Input.Password placeholder="Nhập mật khẩu" />
                                    </Form.Item>
                                ) : !isView ? (
                                    <Form.Item
                                        name="password"
                                        label="Mật khẩu mới"
                                        extra="Để trống nếu không muốn thay đổi mật khẩu"
                                    >
                                        <Input.Password placeholder="Nhập mật khẩu mới (tùy chọn)" />
                                    </Form.Item>
                                ) : null}

                                <Form.Item
                                    name="status"
                                    label="Trạng thái"
                                    valuePropName="checked"
                                    getValueProps={(value) => ({ checked: value === 'active' })}
                                    getValueFromEvent={(e) => (e ? 'active' : 'inactive')}
                                >
                                    <Switch checkedChildren="Hoạt động" unCheckedChildren="Khóa" />
                                </Form.Item>
                            </Form>
                        )
                    },
                    ...(mode !== 'create' ? [{
                        key: 'roles',
                        label: 'Vai trò',
                        children: <UserRoleAssign userId={initialData?.id} isView={isView} />
                    }] : [])
                ]}
            />
        </Modal>
    );
}
