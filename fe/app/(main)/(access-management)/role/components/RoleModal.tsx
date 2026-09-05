import React, { useEffect, useState, useMemo } from 'react';
import { Modal, Form, Input, Switch, Button, Tabs, Table, Tag, App } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { useMutation, useQueryClient, useQuery } from '@tanstack/react-query';
import { apiService } from '@/lib/api';
import { useAuth } from '@/components/provider/AuthProvider';
import { useIsMobile } from '@/hooks/use-mobile';

interface RoleModalProps {
    visible: boolean;
    mode: 'create' | 'edit';
    initialData?: any;
    onClose: () => void;
}

export default function RoleModal({ visible, mode, initialData, onClose }: RoleModalProps) {
    const isMobile = useIsMobile();
    const [form] = Form.useForm();
    const { token } = useAuth();
    const queryClient = useQueryClient();
    const { message } = App.useApp();
    const [selectedPermissionIds, setSelectedPermissionIds] = useState<React.Key[]>([]);

    const { data: allPermissionsData, isLoading: isLoadingPermissions } = useQuery({
        queryKey: ['allPermissionsList', token],
        queryFn: () => apiService.getAllPermissions(token!, 1, 1000, '', 'active'),
        enabled: visible && !!token,
    });

    const permissions = useMemo(() => allPermissionsData?.data?.items || allPermissionsData?.items || [], [allPermissionsData]);

    useEffect(() => {
        if (visible) {
            if (mode === 'create') {
                form.resetFields();
                form.setFieldsValue({ status: 'active' });
                setSelectedPermissionIds([]);
            } else if (initialData) {
                form.setFieldsValue({
                    code: initialData.code,
                    name: initialData.name,
                    status: initialData.status,
                });

                if (initialData.permissions && Array.isArray(initialData.permissions)) {
                    setSelectedPermissionIds(initialData.permissions.map((p: any) => p.id));
                } else {
                    setSelectedPermissionIds([]);
                }
            }
        }
    }, [visible, mode, initialData, form]);

    const createMutation = useMutation({
        mutationFn: (values: any) => apiService.createRole(token!, values),
        onSuccess: () => {
            message.success('Tạo mới vai trò thành công');
            queryClient.invalidateQueries({ queryKey: ['allRoles'] });
            onClose();
        },
        onError: (error: any) => {
            message.error(error.message || 'Có lỗi xảy ra khi tạo vai trò');
        }
    });

    const updateMutation = useMutation({
        mutationFn: (values: any) => apiService.updateRole(token!, initialData.id, values),
        onSuccess: () => {
            message.success('Cập nhật vai trò thành công');
            queryClient.invalidateQueries({ queryKey: ['allRoles'] });
            onClose();
        },
        onError: (error: any) => {
            message.error(error.message || 'Có lỗi xảy ra khi cập nhật vai trò');
        }
    });

    const handleSubmit = () => {
        form.validateFields().then(values => {
            const payload = {
                ...values,
                permission_ids: selectedPermissionIds
            };

            if (mode === 'create') {
                createMutation.mutate(payload);
            } else if (mode === 'edit') {
                updateMutation.mutate(payload);
            }
        });
    };

    const getTitle = () => {
        if (mode === 'create') return 'Thêm mới vai trò';
        if (mode === 'edit') return 'Chỉnh sửa vai trò';
        return 'Chi tiết vai trò';
    };

    const isLoading = createMutation.isPending || updateMutation.isPending;

    const permissionColumns: ColumnsType<any> = [
        {
            title: 'Mã quyền',
            dataIndex: 'code',
            key: 'code',
            render: (text) => <span className="font-mono text-xs">{text}</span>
        },
        {
            title: 'Tên quyền',
            dataIndex: 'name',
            key: 'name',
            render: (text) => <span className="font-medium text-sm">{text}</span>
        },
        {
            title: 'Method',
            dataIndex: 'method',
            key: 'method',
            width: 90,
            render: (method: string) => {
                let color = 'default';
                if (method === 'GET') color = 'green';
                else if (method === 'POST') color = 'blue';
                else if (method === 'PUT' || method === 'PATCH') color = 'orange';
                else if (method === 'DELETE') color = 'red';
                return <Tag color={color} className="mr-0">{method}</Tag>;
            }
        },
    ];

    const rowSelection = {
        selectedRowKeys: selectedPermissionIds,
        onChange: (newSelectedRowKeys: React.Key[]) => {
            setSelectedPermissionIds(newSelectedRowKeys);
        },
    };

    const items = [
        {
            key: 'info',
            label: 'Thông tin chung',
            children: (
                <Form form={form} layout="vertical" disabled={isLoading}>
                    <Form.Item
                        name="code"
                        label="Mã vai trò"
                        rules={[
                            { required: true, message: 'Vui lòng nhập mã vai trò' },
                            { pattern: /^[A-Z_]+$/, message: 'Mã chỉ chứa chữ in hoa và dấu gạch dưới' }
                        ]}
                    >
                        <Input placeholder="VD: ADMIN, MANAGER" disabled={mode === 'edit'} />
                    </Form.Item>

                    <Form.Item
                        name="name"
                        label="Tên vai trò"
                        rules={[{ required: true, message: 'Vui lòng nhập tên vai trò' }]}
                    >
                        <Input placeholder="Nhập tên vai trò" />
                    </Form.Item>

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
        {
            key: 'permissions',
            label: 'Phân quyền',
            children: (
                <div className="h-[400px] overflow-auto border border-border rounded">
                    <Table
                        rowSelection={rowSelection}
                        columns={permissionColumns}
                        dataSource={permissions}
                        rowKey="id"
                        size="small"
                        pagination={false}
                        loading={isLoadingPermissions}
                        sticky
                    />
                </div>
            )
        }
    ];

    return (
        <Modal
            title={getTitle()}
            open={visible}
            onCancel={onClose}
            width={700}
            footer={[
                <Button key="cancel" onClick={onClose}>Hủy</Button>,
                <Button key="submit" type="primary" onClick={handleSubmit} loading={isLoading}>
                    {mode === 'create' ? 'Tạo mới' : 'Cập nhật'}
                </Button>
            ]}
            styles={{
                body: {
                    paddingTop: 8,
                    maxHeight: isMobile ? 'calc(100dvh - 180px)' : '800px',
                    overflowY: 'auto',
                }
            }}
        >
            <Tabs defaultActiveKey="info" items={items} />
        </Modal>
    );
}
