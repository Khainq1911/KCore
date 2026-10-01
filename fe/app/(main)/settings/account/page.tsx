'use client';

import { useMemo, useEffect } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  App,
  Avatar,
  Button,
  Card,
  Form,
  Input,
  Spin,
  Tag,
  Tooltip,
} from 'antd';
import {
  CameraOutlined,
  CheckCircleOutlined,
  MailOutlined,
  PhoneOutlined,
  SaveOutlined,
  UserOutlined,
} from '@ant-design/icons';
import { apiService } from '@/lib/api';
import { useAuth } from '@/components/provider/AuthProvider';

type AccountUser = {
  id: string;
  name: string;
  phone?: string;
  email: string;
  status?: string;
  created_at?: string;
};

export default function AccountSettingsPage() {
  const { token, user } = useAuth();

  if (!user) {
    return (
      <div className="flex min-h-[360px] items-center justify-center">
        <Spin size="large" />
      </div>
    );
  }

  return <AccountForm token={token} user={user as AccountUser} />;
}

function AccountForm({ token, user }: { token: string | null; user: AccountUser }) {
  const queryClient = useQueryClient();
  const { message } = App.useApp();
  const [form] = Form.useForm();

  useEffect(() => {
    form.setFieldsValue({
      name: user.name || '',
      phone: user.phone || '',
      email: user.email || '',
    });
  }, [user, form]);

  const initials = useMemo(() => {
    const value = (user.name || '').trim();
    if (!value) return 'U';
    return value
      .split(/\s+/)
      .slice(-2)
      .map((part: string) => part.charAt(0).toUpperCase())
      .join('');
  }, [user.name]);

  const updateMutation = useMutation({
    mutationFn: (values: { name: string; phone?: string }) => {
      if (!token || !user?.id) throw new Error('Phiên đăng nhập không hợp lệ');
      return apiService.updateUser(token, user.id, {
        name: values.name.trim(),
        phone: values.phone?.trim() || '',
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['permissions', token] });
      message.success('Đã cập nhật thông tin tài khoản thành công');
    },
    onError: (error: unknown) => {
      message.error(
        error instanceof Error ? error.message : 'Không thể cập nhật thông tin tài khoản'
      );
    },
  });

  const onFinish = (values: { name: string; phone?: string }) => {
    updateMutation.mutate(values);
  };

  const createdAt = user.created_at
    ? new Intl.DateTimeFormat('vi-VN', { month: '2-digit', year: 'numeric' }).format(
        new Date(user.created_at)
      )
    : null;

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6 pb-12 text-foreground">

      {/* Main Profile & Form Card */}
      <Card
        bordered
        className="rounded-2xl border-border bg-card shadow-sm overflow-hidden"
        styles={{ body: { padding: 0 } }}
      >
        {/* Profile Header Banner */}
        <div className="border-b border-border bg-muted/40 px-6 py-6 sm:px-8">
          <div className="flex flex-wrap items-center gap-5">
            <div className="relative">
              <Avatar
                size={80}
                style={{
                  backgroundColor: 'var(--primary)',
                  color: 'var(--on-primary)',
                }}
                className="text-2xl font-bold shadow-sm flex items-center justify-center ring-4 ring-ring/20 border-2 border-surface-container-lowest"
              >
                {initials}
              </Avatar>
              <Tooltip title="Tính năng ảnh đại diện sẽ được hỗ trợ trong phiên bản tới">
                <span className="absolute bottom-0 right-0 flex h-7 w-7 cursor-not-allowed items-center justify-center rounded-full bg-card border border-border text-muted-foreground shadow-xs">
                  <CameraOutlined className="text-xs" />
                </span>
              </Tooltip>
            </div>

            <div>
              <div className="text-lg font-semibold text-foreground">
                {user.name || 'Chưa cập nhật tên'}
              </div>
              <div className="text-xs text-muted-foreground mt-0.5">
                Ảnh đại diện sẽ được hỗ trợ trong phiên bản tới
              </div>
              {createdAt && (
                <div className="text-xs text-muted-foreground mt-1.5 font-mono">
                  Thành viên từ: {createdAt}
                </div>
              )}
            </div>

            <div className="ml-auto">
              <Tag
                color="success"
                icon={<CheckCircleOutlined />}
                className="m-0 rounded-full px-3 py-1 text-xs font-medium border-0"
              >
                {user.status === 'active' ? 'Đang hoạt động' : user.status || 'Hoạt động'}
              </Tag>
            </div>
          </div>
        </div>

        {/* Ant Design Form Section */}
        <div className="p-6 sm:p-8">
          <Form
            form={form}
            layout="vertical"
            requiredMark={false}
            onFinish={onFinish}
            className="flex flex-col gap-5"
          >
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <Form.Item
                label={
                  <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Họ và tên
                  </span>
                }
                name="name"
                rules={[
                  { required: true, message: 'Vui lòng nhập họ và tên' },
                  { max: 50, message: 'Họ và tên không quá 50 ký tự' },
                ]}
                className="mb-0"
              >
                <Input
                  prefix={<UserOutlined className="text-muted-foreground mr-1" />}
                  placeholder="Nhập họ và tên của bạn"
                  size="large"
                  className="rounded-xl border-border bg-surface-container-highest text-foreground"
                />
              </Form.Item>

              <Form.Item
                label={
                  <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Số điện thoại
                  </span>
                }
                name="phone"
                rules={[
                  {
                    pattern: /^\d{8,10}$/,
                    message: 'Số điện thoại chỉ được chứa 8–10 chữ số',
                  },
                ]}
                className="mb-0"
              >
                <Input
                  prefix={<PhoneOutlined className="text-muted-foreground mr-1" />}
                  placeholder="Nhập số điện thoại (8–10 số)"
                  size="large"
                  maxLength={10}
                  className="rounded-xl border-border bg-surface-container-highest text-foreground"
                />
              </Form.Item>

              <Form.Item
                label={
                  <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Email đăng nhập
                  </span>
                }
                name="email"
                className="sm:col-span-2 mb-0"
                extra={
                  <span className="text-xs text-muted-foreground">
                    Email được dùng để đăng nhập và bảo mật tài khoản, hiện chưa thể thay đổi tại đây.
                  </span>
                }
              >
                <Input
                  prefix={<MailOutlined className="text-muted-foreground mr-1" />}
                  disabled
                  size="large"
                  className="rounded-xl border-border bg-surface-container-highest text-muted-foreground cursor-not-allowed opacity-80"
                />
              </Form.Item>
            </div>

            <div className="flex justify-end border-t border-border pt-5 mt-2">
              <Button
                type="primary"
                htmlType="submit"
                size="large"
                loading={updateMutation.isPending}
                icon={<SaveOutlined />}
                className="bg-primary hover:bg-primary/90 text-primary-foreground font-semibold rounded-xl px-6 h-11 flex items-center justify-center transition-all duration-200 shadow-sm"
              >
                Lưu thay đổi
              </Button>
            </div>
          </Form>
        </div>
      </Card>
    </div>
  );
}
