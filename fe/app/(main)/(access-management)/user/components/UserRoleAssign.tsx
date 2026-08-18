import React, { useState, useEffect } from 'react';
import { Select, Button, App } from 'antd';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiService } from '@/lib/api';
import { useAuth } from '@/components/provider/AuthProvider';

interface UserRoleAssignProps {
    userId: string;
    isView: boolean;
}

export default function UserRoleAssign({ userId, isView }: UserRoleAssignProps) {
    const { token } = useAuth();
    const { message } = App.useApp();
    const queryClient = useQueryClient();
    const [selectedRoleIds, setSelectedRoleIds] = useState<string[]>([]);

    // Lấy danh sách tất cả các role
    const { data: allRolesData, isLoading: isLoadingAllRoles } = useQuery({
        queryKey: ['allRoles'],
        queryFn: () => apiService.getAllRoles(token!, 1, 100),
        enabled: !!token,
    });

    // Lấy danh sách role của user hiện tại
    const { data: userRoles, isLoading: isLoadingUserRoles } = useQuery({
        queryKey: ['userRoles', userId],
        queryFn: () => apiService.getUserRoles(token!, userId),
        enabled: !!token && !!userId,
    });

    useEffect(() => {
        if (userRoles?.data) {
            setSelectedRoleIds(userRoles.data.map((role: any) => role.id));
        }
    }, [userRoles]);

    const assignRolesMutation = useMutation({
        mutationFn: (roleIds: string[]) => apiService.assignUserRoles(token!, userId, roleIds),
        onSuccess: () => {
            message.success('Cập nhật vai trò thành công');
            queryClient.invalidateQueries({ queryKey: ['userRoles', userId] });
        },
        onError: (error: any) => {
            message.error(error.message || 'Có lỗi xảy ra khi cập nhật vai trò');
        }
    });

    const handleSave = () => {
        assignRolesMutation.mutate(selectedRoleIds);
    };

    const roleOptions = (allRolesData?.data?.items || []).map((role: any) => ({
        label: role.name,
        value: role.id
    }));

    const isLoading = isLoadingAllRoles || isLoadingUserRoles;

    return (
        <div className="flex flex-col gap-4 py-2">
            <div className="flex flex-col gap-1">
                <label className="font-mono text-xs font-medium text-on-surface-variant uppercase tracking-wide">
                    Vai trò của người dùng
                </label>
                <Select
                    mode="multiple"
                    placeholder="Chọn vai trò"
                    loading={isLoading}
                    options={roleOptions}
                    value={selectedRoleIds}
                    onChange={(val) => setSelectedRoleIds(val)}
                    disabled={isView || isLoading}
                    className="w-full"
                    size="large"
                />
            </div>

            {!isView && (
                <div className="flex justify-end mt-4">
                    <Button 
                        type="primary" 
                        onClick={handleSave} 
                        loading={assignRolesMutation.isPending}
                        disabled={isLoading}
                    >
                        Lưu vai trò
                    </Button>
                </div>
            )}
        </div>
    );
}
