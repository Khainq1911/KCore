"use client";

import React, { useState } from 'react';
import { Table, Button, Tag, App, Typography, Card, Space, Input, Select } from 'antd';
import { CheckCircleOutlined, CloseCircleOutlined, InboxOutlined, UndoOutlined, SearchOutlined } from '@ant-design/icons';
import { useAuth } from '@/components/provider/AuthProvider';
import { apiService } from '@/lib/api';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import dayjs from 'dayjs';

const { Title, Text } = Typography;

export default function MyInvitationsPage() {
    const { token, user } = useAuth();
    const { message, modal } = App.useApp();
    const queryClient = useQueryClient();

    const [searchText, setSearchText] = useState('');
    const [statusFilter, setStatusFilter] = useState('');
    const [page, setPage] = useState(1);
    const [limit, setLimit] = useState(10);

    const { data: invitationsData, isLoading } = useQuery({
        queryKey: ['myGroupInvitations', user?.id, page, limit, searchText, statusFilter],
        queryFn: () => apiService.getMyGroupInvitations(token as string, page, limit, statusFilter, searchText),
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
            render: (_: any, __: any, index: number) => (page - 1) * limit + index + 1,
            width: 70,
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
            align: 'center' as const,
            render: (status: string) => {
                const color = status === 'pending' ? 'orange' : status === 'accepted' ? 'green' : 'red';
                const text = status === 'pending' ? 'Chờ xác nhận' : status === 'accepted' ? 'Đã tham gia' : status === 'rejected' ? 'Đã từ chối' : status === 'expired' ? 'Hết hạn' : 'Đã hủy';
                return <Tag color={color}>{text}</Tag>;
            }
        },
        {
            title: 'Thao tác',
            key: 'action',
            width: 200,
            align: 'center' as const,
            fixed: 'right' as const,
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

    const handleReset = () => {
        setSearchText('');
        setStatusFilter('');
        setPage(1);
    };

    return (
        <div className="flex flex-col gap-6 w-full animate-in fade-in zoom-in-95 duration-300">


            {/* Filters & Search */}
            <div className="bg-card p-4 rounded shadow-sm border border-border">
                <h2 className="font-semibold mb-4 text-foreground">Thông tin tìm kiếm</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 mb-4">
                    <div className="flex flex-col gap-1">
                        <label className="font-mono text-xs font-medium text-muted-foreground uppercase tracking-wide">
                            Tên nhóm
                        </label>
                        <Input.Search
                            placeholder="Tìm kiếm theo tên nhóm..."
                            allowClear
                            value={searchText}
                            onChange={(e) => setSearchText(e.target.value)}
                            onSearch={(value) => {
                                setSearchText(value);
                                setPage(1);
                            }}
                            className="bg-input"
                        />
                    </div>
                    <div className="flex flex-col gap-1">
                        <label className="font-mono text-xs font-medium text-muted-foreground uppercase tracking-wide">
                            Trạng thái
                        </label>
                        <Select
                            placeholder="Chọn trạng thái"
                            allowClear
                            value={statusFilter || undefined}
                            onChange={(value) => {
                                setStatusFilter(value || '');
                                setPage(1);
                            }}
                            options={[
                                { value: '', label: 'Tất cả' },
                                { value: 'pending', label: 'Chờ xác nhận' },
                                { value: 'accepted', label: 'Đã tham gia' },
                                { value: 'rejected', label: 'Đã từ chối' },
                                { value: 'expired', label: 'Hết hạn' },
                                { value: 'cancelled', label: 'Đã hủy' },
                            ]}
                            className="w-full"
                        />
                    </div>
                </div>
                <div className="flex justify-end gap-2">
                    <Button
                        onClick={handleReset}
                        icon={<UndoOutlined className="w-4 h-4" />}
                    >
                        Làm mới
                    </Button>
                </div>
            </div>

            {/* Table */}
            <div className="w-full p-4 bg-card rounded shadow-sm border border-border max-h-[60vh]">
                <h2 className="font-semibold mb-4 text-foreground">Danh sách dữ liệu</h2>
                <Table
                    dataSource={invitationsData?.items || invitationsData?.data?.items || (Array.isArray(invitationsData?.data) ? invitationsData.data : invitationsData?.data?.data || (Array.isArray(invitationsData) ? invitationsData : []))}
                    columns={columns}
                    rowKey="id"
                    loading={isLoading}
                    bordered
                    size="middle"
                    locale={{ emptyText: "Không tìm thấy lời mời nào." }}
                    scroll={{ x: 'max-content', y: 'calc(65vh - 220px)' }}
                    pagination={{
                        current: page,
                        pageSize: limit,
                        total: invitationsData?.total || invitationsData?.data?.total || 0,
                        onChange: (p, size) => {
                            setPage(p);
                            setLimit(size);
                        },
                        showSizeChanger: true,
                        pageSizeOptions: ['10', '20', '50', '100'],
                        showTotal: (total, range) => `Hiển thị ${range[0]}-${range[1]} / tổng số ${total} bản ghi`
                    }}
                />
            </div>
        </div>
    );
}
