import React, { useState } from 'react';
import { Modal, Select, App } from 'antd';
import { useAuth } from '@/components/provider/AuthProvider';
import { useIsMobile } from '@/hooks/use-mobile';
import { apiService } from '@/lib/api';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';

interface InviteMemberModalProps {
    open: boolean;
    onClose: () => void;
    groupId: string;
}

export default function InviteMemberModal({ open, onClose, groupId }: InviteMemberModalProps) {
    const isMobile = useIsMobile();
    const { token } = useAuth();
    const { message } = App.useApp();
    const queryClient = useQueryClient();
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedUserId, setSelectedUserId] = useState<string | null>(null);

    const { data: usersData, isLoading: isSearching } = useQuery({
        queryKey: ['users', searchTerm],
        queryFn: () => {
            const isEmail = searchTerm.includes('@');
            return apiService.getAllUsers(
                token as string, 
                1, 
                10, 
                isEmail ? '' : searchTerm, // name
                isEmail ? searchTerm : ''  // email
            );
        },
        enabled: !!token && open,
    });

    const inviteMutation = useMutation({
        mutationFn: (userId: string) => {
            return apiService.createGroupInvitation(token as string, {
                group_id: groupId,
                invited_user_id: userId,
                status: 'pending'
            });
        },
        onSuccess: () => {
            message.success('Đã gửi lời mời thành công');
            queryClient.invalidateQueries({ queryKey: ['groupInvitations', groupId] });
            onClose();
            setSelectedUserId(null);
            setSearchTerm('');
        },
        onError: (error: any) => {
            message.error(error?.message || 'Có lỗi xảy ra khi gửi lời mời');
        }
    });

    const handleInvite = () => {
        if (!selectedUserId) {
            message.warning('Vui lòng chọn người dùng để mời');
            return;
        }
        inviteMutation.mutate(selectedUserId);
    };

    const userList = usersData?.data?.items || (Array.isArray(usersData?.data) ? usersData.data : usersData?.items || []);
    const userOptions = userList.map((user: any) => ({
        label: `${user.name} (${user.email})`,
        value: user.id
    }));

    return (
        <Modal
            title="Mời thành viên mới"
            open={open}
            onCancel={onClose}
            onOk={handleInvite}
            confirmLoading={inviteMutation.isPending}
            okText="Gửi lời mời"
            cancelText="Hủy"
            styles={{
                body: {
                    maxHeight: isMobile ? 'calc(100dvh - 180px)' : '800px',
                    overflowY: 'auto',
                }
            }}
        >
            <div className="flex flex-col gap-2 py-4">
                <label className="font-mono text-xs font-medium text-on-surface-variant uppercase tracking-wide">
                    TÌM KIẾM NGƯỜI DÙNG (TÊN HOẶC EMAIL)
                </label>
                <Select
                    showSearch
                    placeholder="Nhập tên hoặc email..."
                    loading={isSearching}
                    onSearch={(value) => setSearchTerm(value)}
                    filterOption={false}
                    options={userOptions}
                    value={selectedUserId}
                    onChange={(val) => setSelectedUserId(val)}
                    className="w-full"
                    size="large"
                />
            </div>
        </Modal>
    );
}
