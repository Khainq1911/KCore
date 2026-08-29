import React, { useState } from 'react';
import { Table, Button, Segmented, App, Tag, Tooltip } from 'antd';
import { UserAddOutlined, DeleteOutlined, CloseCircleOutlined, EditOutlined } from '@ant-design/icons';
import { useAuth } from '@/components/provider/AuthProvider';
import { apiService } from '@/lib/api';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import InviteMemberModal from './InviteMemberModal';
import ChangeRoleModal from './ChangeRoleModal';
import dayjs from 'dayjs';

export default function MembersTab({ groupId }: { groupId: string }) {
    const { token } = useAuth();
    const { message, modal } = App.useApp();
    const queryClient = useQueryClient();
    const [view, setView] = useState<'members' | 'invitations'>('members');
    const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);
    const [isRoleModalOpen, setIsRoleModalOpen] = useState(false);
    const [selectedMember, setSelectedMember] = useState<any>(null);

    // Queries
    const { data: membersData, isLoading: isLoadingMembers } = useQuery({
        queryKey: ['groupMembers', groupId],
        queryFn: () => apiService.getGroupMembers(token as string, groupId, 1, 100),
        enabled: !!token && view === 'members',
    });

    const { data: invitationsData, isLoading: isLoadingInvitations } = useQuery({
        queryKey: ['groupInvitations', groupId],
        queryFn: () => apiService.getGroupInvitations(token as string, { group_id: groupId }, 1, 100),
        enabled: !!token && view === 'invitations',
    });

    // Mutations
    const removeMemberMutation = useMutation({
        mutationFn: (memberId: string) => apiService.deleteGroupMember(token as string, memberId),
        onSuccess: () => {
            message.success('Đã xóa thành viên');
            queryClient.invalidateQueries({ queryKey: ['groupMembers', groupId] });
        },
        onError: (error: any) => message.error(error?.message || 'Có lỗi xảy ra')
    });

    const cancelInvitationMutation = useMutation({
        mutationFn: (invitationId: string) => apiService.deleteGroupInvitation(token as string, invitationId),
        onSuccess: () => {
            message.success('Đã hủy lời mời');
            queryClient.invalidateQueries({ queryKey: ['groupInvitations', groupId] });
        },
        onError: (error: any) => message.error(error?.message || 'Có lỗi xảy ra')
    });

    // Handlers
    const handleRemoveMember = (member: any) => {
        modal.confirm({
            title: 'Xóa thành viên',
            content: `Bạn có chắc chắn muốn xóa ${member.user_name} khỏi nhóm?`,
            okText: 'Xóa',
            cancelText: 'Hủy',
            okButtonProps: { danger: true },
            onOk: () => removeMemberMutation.mutate(member.id)
        });
    };

    const handleCancelInvitation = (invitation: any) => {
        modal.confirm({
            title: 'Hủy lời mời',
            content: `Bạn có chắc chắn muốn hủy lời mời tới ${invitation.invited_user_name}?`,
            okText: 'Hủy lời mời',
            cancelText: 'Quay lại',
            okButtonProps: { danger: true },
            onOk: () => cancelInvitationMutation.mutate(invitation.id)
        });
    };

    // Columns
    const memberColumns = [
        {
            title: 'STT',
            key: 'stt',
            render: (_: any, __: any, index: number) => index + 1,
            width: 60,
            align: 'center' as const
        },
        {
            title: 'Thành viên',
            dataIndex: 'user_name',
            key: 'user_name',
            render: (text: string) => <span className="font-semibold">{text}</span>
        },
        {
            title: 'Email',
            dataIndex: 'user_email',
            key: 'user_email',
        },
        {
            title: 'Vai trò',
            dataIndex: 'role',
            key: 'role',
            render: (role: string) => {
                let color = 'default';
                let label = 'Thành viên';
                if (role === 'owner') {
                    color = 'purple';
                    label = 'Chủ sở hữu';
                } else if (role === 'admin') {
                    color = 'blue';
                    label = 'Quản trị viên';
                }
                return <Tag color={color}>{label}</Tag>;
            }
        },
        {
            title: 'Trạng thái',
            dataIndex: 'status',
            key: 'status',
            render: (status: string) => {
                let color = 'default';
                let label = status;
                if (status === 'active') {
                    color = 'green';
                    label = 'Hoạt động';
                } else if (status === 'left') {
                    color = 'orange';
                    label = 'Đã rời';
                } else if (status === 'blocked') {
                    color = 'red';
                    label = 'Đã chặn';
                }
                return <Tag color={color}>{label}</Tag>;
            }
        },
        {
            title: 'Ngày tham gia',
            dataIndex: 'joined_at',
            key: 'joined_at',
            render: (date: string) => date ? dayjs(date).format('DD/MM/YYYY') : '-'
        },
        {
            title: 'Thao tác',
            key: 'action',
            render: (_: any, record: any) => (
                <div className="flex items-center gap-2">
                    <Tooltip title="Cập nhật vai trò">
                        <Button 
                            type="text" 
                            icon={<EditOutlined />} 
                            onClick={() => {
                                setSelectedMember(record);
                                setIsRoleModalOpen(true);
                            }}
                            className="text-primary hover:text-primary-container"
                        />
                    </Tooltip>
                    <Tooltip title="Xóa thành viên">
                        <Button 
                            type="text" 
                            danger 
                            icon={<DeleteOutlined />} 
                            onClick={() => handleRemoveMember(record)}
                        />
                    </Tooltip>
                </div>
            )
        }
    ];

    const invitationColumns = [
        {
            title: 'STT',
            key: 'stt',
            render: (_: any, __: any, index: number) => index + 1,
            width: 60,
            align: 'center' as const
        },
        {
            title: 'Người được mời',
            dataIndex: 'invited_user_name',
            key: 'invited_user_name',
            render: (text: string) => <span className="font-semibold">{text}</span>
        },
        {
            title: 'Email',
            dataIndex: 'invited_user_email',
            key: 'invited_user_email',
        },
        {
            title: 'Người mời',
            dataIndex: 'inviter_name',
            key: 'inviter_name',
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
            render: (_: any, record: any) => (
                record.status === 'pending' && (
                    <Button 
                        type="text" 
                        danger 
                        icon={<CloseCircleOutlined />} 
                        onClick={() => handleCancelInvitation(record)}
                        title="Hủy lời mời"
                    />
                )
            )
        }
    ];

    const membersList = membersData?.data?.items || (Array.isArray(membersData?.data) ? membersData.data : membersData?.items || membersData?.data?.data || []);
    const totalMembers = membersData?.data?.total || membersData?.total || membersList.length || 0;

    const invitationsList = invitationsData?.items || invitationsData?.data?.items || (Array.isArray(invitationsData?.data) ? invitationsData.data : invitationsData?.data?.data || (Array.isArray(invitationsData) ? invitationsData : []));
    const totalInvitations = invitationsData?.total || invitationsData?.data?.total || invitationsList.length || 0;

    return (
        <div className="flex flex-col gap-4">
            <div className="flex justify-between items-center">
                <Segmented 
                    options={[
                        { label: 'Danh sách thành viên', value: 'members' },
                        { label: 'Lời mời', value: 'invitations' }
                    ]} 
                    value={view}
                    onChange={(val) => setView(val as any)}
                />
                
                <Button 
                    type="primary" 
                    icon={<UserAddOutlined />} 
                    onClick={() => setIsInviteModalOpen(true)}
                    className="bg-primary-container text-on-primary-container border-none"
                >
                    Mời thành viên
                </Button>
            </div>

            <div className="bg-card rounded shadow-sm border border-border p-4">
                {view === 'members' ? (
                    <Table 
                        dataSource={membersList} 
                        columns={memberColumns} 
                        rowKey="id"
                        loading={isLoadingMembers}
                        pagination={{ 
                            pageSize: 10,
                            total: totalMembers,
                            showTotal: (total) => `Tổng số ${total} thành viên`
                        }}
                    />
                ) : (
                    <Table 
                        dataSource={invitationsList} 
                        columns={invitationColumns} 
                        rowKey="id"
                        loading={isLoadingInvitations}
                        pagination={{ 
                            pageSize: 10,
                            total: totalInvitations,
                            showTotal: (total) => `Tổng số ${total} lời mời`
                        }}
                    />
                )}
            </div>

            <InviteMemberModal 
                open={isInviteModalOpen} 
                onClose={() => setIsInviteModalOpen(false)} 
                groupId={groupId} 
            />

            <ChangeRoleModal
                open={isRoleModalOpen}
                onClose={() => {
                    setIsRoleModalOpen(false);
                    setSelectedMember(null);
                }}
                member={selectedMember}
                groupId={groupId}
            />
        </div>
    );
}
