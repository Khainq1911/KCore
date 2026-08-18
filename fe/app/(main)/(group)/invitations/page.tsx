"use client";

import React, { useState } from 'react';
import { Table, Button, Tag, App, Typography, Card, Space } from 'antd';
import { CheckCircleOutlined, CloseCircleOutlined, InboxOutlined } from '@ant-design/icons';
import { useAuth } from '@/components/provider/AuthProvider';
import { apiService } from '@/lib/api';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import dayjs from 'dayjs';

const { Title, Text } = Typography;

export default function MyInvitationsPage() {
    const { token, user } = useAuth();
    const { message, modal } = App.useApp();
    const queryClient = useQueryClient();

    const { data: invitationsData, isLoading } = useQuery({
        queryKey: ['myGroupInvitations', user?.id],
        queryFn: () => apiService.getGroupInvitations(token as string, { invited_user_id: user?.id }, 1, 100),
        enabled: !!token && !!user?.id,
    });

    const updateStatusMutation = useMutation({
        mutationFn: ({ id, status }: { id: string, status: string }) => apiService.updateGroupInvitationStatus(token as string, id, status),
        onSuccess: (_, variables) => {
            message.success(`Đã ${variables.status === 'accepted' ? 'chấp nhận' : 'từ chối'} lời mời`);
            queryClient.invalidateQueries({ queryKey: ['myGroupInvitations', user?.id] });
            // Also invalidate groups list since they might have joined a new group
            queryClient.invalidateQueries({ queryKey: ['groups'] });
        },
        onError: (error: any) => message.error(error?.message || 'Có lỗi xảy ra')
    });

    const handleAction = (record: any, status: 'accepted' | 'rejected') => {
        const actionText = status === 'accepted' ? 'chấp nhận' : 'từ chối';
        modal.confirm({
            title: `Xác nhận ${actionText}`,
            content: `Bạn có chắc chắn muốn ${actionText} lời mời tham gia nhóm "${record.group_name}"?`,
            okText: status === 'accepted' ? 'Chấp nhận' : 'Từ chối',
            cancelText: 'Quay lại',
            okButtonProps: { danger: status === 'rejected', type: status === 'accepted' ? 'primary' : 'default' },
            onOk: () => updateStatusMutation.mutate({ id: record.id, status })
        });
    };

    const columns = [
        {
            title: 'STT',
            key: 'stt',
            render: (_: any, __: any, index: number) => index + 1,
            width: 60,
            align: 'center' as const
        },
        {
            title: 'Tên nhóm',
            dataIndex: 'group_name',
            key: 'group_name',
            render: (text: string) => <span className="font-semibold text-primary">{text}</span>
        },
        {
            title: 'Người mời',
            dataIndex: 'inviter_name',
            key: 'inviter_name',
        },
        {
            title: 'Ngày gửi',
            dataIndex: 'created_at',
            key: 'created_at',
            render: (date: string) => date ? dayjs(date).format('DD/MM/YYYY HH:mm') : '-'
        },
        {
            title: 'Trạng thái',
            dataIndex: 'status',
            key: 'status',
            render: (status: string) => {
                const color = status === 'pending' ? 'orange' : status === 'accepted' ? 'green' : 'red';
                const text = status === 'pending' ? 'Chờ xác nhận' : status === 'accepted' ? 'Đã tham gia' : status === 'rejected' ? 'Đã từ chối' : status === 'expired' ? 'Hết hạn' : 'Đã hủy';
                return <Tag color={color}>{text}</Tag>;
            }
        },
        {
            title: 'Thao tác',
            key: 'action',
            render: (_: any, record: any) => {
                if (record.status !== 'pending') return null;
                return (
                    <Space>
                        <Button 
                            type="primary" 
                            size="small"
                            icon={<CheckCircleOutlined />} 
                            onClick={() => handleAction(record, 'accepted')}
                            className="bg-primary-container text-on-primary-container border-none"
                        >
                            Chấp nhận
                        </Button>
                        <Button 
                            danger 
                            size="small"
                            icon={<CloseCircleOutlined />} 
                            onClick={() => handleAction(record, 'rejected')}
                        >
                            Từ chối
                        </Button>
                    </Space>
                );
            }
        }
    ];

    return (
        <div className="flex flex-col gap-6 p-6 max-w-5xl mx-auto w-full animate-in fade-in duration-500">
            <div className="flex flex-col gap-2">
                <Title level={3} className="!mb-0 text-foreground flex items-center gap-2">
                    <InboxOutlined className="text-primary-container" />
                    Lời mời tham gia nhóm
                </Title>
                <Text className="text-muted-foreground">
                    Quản lý các lời mời tham gia nhóm được gửi đến bạn.
                </Text>
            </div>

            <Card className="shadow-sm border border-border">
                <Table 
                    dataSource={invitationsData?.data || []} 
                    columns={columns} 
                    rowKey="id"
                    loading={isLoading}
                    pagination={{ pageSize: 10 }}
                />
            </Card>
        </div>
    );
}
