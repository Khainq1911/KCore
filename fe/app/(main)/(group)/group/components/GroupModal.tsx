import React, { useEffect } from 'react';
import { Modal, Form, Input, Select, Button, App } from 'antd';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiService } from '@/lib/api';
import { useAuth } from '@/components/provider/AuthProvider';
import { useIsMobile } from '@/hooks/use-mobile';

interface GroupModalProps {
    visible: boolean;
    mode: 'create' | 'edit' | 'view';
    initialData?: any;
    onClose: () => void;
}

export default function GroupModal({ visible, mode, initialData, onClose }: GroupModalProps) {
    const isMobile = useIsMobile();
    const [form] = Form.useForm();
    const { token } = useAuth();
    const { message } = App.useApp();
    const queryClient = useQueryClient();

    useEffect(() => {
        if (visible) {
            if (mode === 'create') {
                form.resetFields();
            } else if (initialData) {
                form.setFieldsValue({
                    name: initialData.name,
                    code: initialData.code,
                    description: initialData.description,
                    status: initialData.status,
                });
            }
        }
    }, [visible, mode, initialData, form]);

    const mutation = useMutation({
        mutationFn: (values: any) => {
            if (mode === 'create') {
                return apiService.createGroup(token!, values);
            }
            return apiService.updateGroup(token!, initialData.id, values);
        },
        onSuccess: () => {
            message.success(mode === 'create' ? 'Tạo nhóm thành công' : 'Cập nhật nhóm thành công');
            queryClient.invalidateQueries({ queryKey: ['allGroups'] });
            onClose();
        },
        onError: (error: any) => {
            message.error(error.message || 'Có lỗi xảy ra');
        }
    });

    const handleOk = () => {
        if (mode === 'view') {
            onClose();
            return;
        }
        form.validateFields().then(values => {
            mutation.mutate(values);
        });
    };

    const getTitle = () => {
        switch (mode) {
            case 'create': return 'Thêm mới nhóm';
            case 'edit': return 'Chỉnh sửa nhóm';
            case 'view': return 'Chi tiết nhóm';
            default: return '';
        }
    };

    const isReadOnly = mode === 'view';

    return (
        <Modal
            title={getTitle()}
            open={visible}
            onCancel={onClose}
            onOk={handleOk}
            confirmLoading={mutation.isPending}
            okText={mode === 'view' ? 'Đóng' : 'Lưu'}
            cancelText="Hủy"
            cancelButtonProps={{ style: { display: mode === 'view' ? 'none' : 'inline-block' } }}
            width={600}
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
                className="mt-4"
                disabled={isReadOnly}
            >
                <Form.Item
                    name="name"
                    label="Tên nhóm"
                    rules={[{ required: true, message: 'Vui lòng nhập tên nhóm!' }]}
                >
                    <Input placeholder="Nhập tên nhóm" className="bg-input" />
                </Form.Item>

                <Form.Item
                    name="code"
                    label="Mã nhóm"
                    rules={[{ required: true, message: 'Vui lòng nhập mã nhóm!' }]}
                    normalize={(value) => (value || '').toUpperCase()}
                >
                    <Input placeholder="Nhập mã nhóm" className="bg-input" />
                </Form.Item>

                <Form.Item
                    name="description"
                    label="Mô tả"
                >
                    <Input.TextArea placeholder="Nhập mô tả" className="bg-input" rows={3} />
                </Form.Item>

                <Form.Item
                    name="status"
                    label="Trạng thái"
                    initialValue="active"
                    rules={[{ required: true, message: 'Vui lòng chọn trạng thái!' }]}
                >
                    <Select
                        placeholder="Chọn trạng thái"
                        options={[
                            { value: 'active', label: 'Hoạt động' },
                            { value: 'inactive', label: 'Khóa' },
                        ]}
                    />
                </Form.Item>
            </Form>
        </Modal>
    );
}
