import React, { useState, useEffect } from 'react';
import { Modal, Select, App } from 'antd';
import { useAuth } from '@/components/provider/AuthProvider';
import { useIsMobile } from '@/hooks/use-mobile';
import { apiService } from '@/lib/api';
import { useMutation, useQueryClient } from '@tanstack/react-query';

interface ChangeRoleModalProps {
    open: boolean;
    onClose: () => void;
    member: any;
    groupId: string;
}

export default function ChangeRoleModal({ open, onClose, member, groupId }: ChangeRoleModalProps) {
    const isMobile = useIsMobile();
    const { token } = useAuth();
    const { message } = App.useApp();
    const queryClient = useQueryClient();
    const [selectedRole, setSelectedRole] = useState<string>('member');

    useEffect(() => {
        if (member) {
            setSelectedRole(member.role || 'member');
        }
    }, [member]);

    const changeRoleMutation = useMutation({
        mutationFn: (role: string) => {
            return apiService.updateGroupMember(token as string, member.id, {
                role: role
            });
        },
        onSuccess: () => {
            message.success('Đã cập nhật vai trò thành công');
            queryClient.invalidateQueries({ queryKey: ['groupMembers', groupId] });
            onClose();
        },
        onError: (error: any) => {
            message.error(error?.message || 'Có lỗi xảy ra khi cập nhật vai trò');
        }
    });

    const handleSave = () => {
        if (!member) return;
        if (selectedRole === member.role) {
            onClose();
            return;
        }
        changeRoleMutation.mutate(selectedRole);
    };

    return (
        <Modal
            title={`Cập nhật vai trò cho ${member?.user_name}`}
            open={open}
            onCancel={onClose}
            onOk={handleSave}
            confirmLoading={changeRoleMutation.isPending}
            okText="Lưu thay đổi"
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
                    CHỌN VAI TRÒ MỚI
                </label>
                <Select
                    value={selectedRole}
                    onChange={(val) => setSelectedRole(val)}
                    className="w-full"
                    size="large"
                    options={[
                        { label: 'Thành viên', value: 'member' },
                        { label: 'Quản trị viên', value: 'admin' },
                        { label: 'Chủ sở hữu', value: 'owner' }
                    ]}
                />
            </div>
        </Modal>
    );
}
