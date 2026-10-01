'use client';

import { useMutation } from '@tanstack/react-query';
import {
  App,
  Button,
  Card,
  Form,
  Input,
  Tag,
} from 'antd';
import {
  CheckCircleOutlined,
  KeyOutlined,
  LockOutlined,
  SafetyCertificateOutlined,
  SaveOutlined,
  SecurityScanOutlined,
} from '@ant-design/icons';
import { apiService } from '@/lib/api';
import { useAuth } from '@/components/provider/AuthProvider';

type PasswordFormValues = {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
};

export default function SecuritySettingsPage() {
  const { token } = useAuth();
  const { message } = App.useApp();
  const [form] = Form.useForm<PasswordFormValues>();

  const changePasswordMutation = useMutation({
    mutationFn: (values: PasswordFormValues) => {
      if (!token) throw new Error('Phiên đăng nhập không hợp lệ');
      return apiService.changePassword(token, {
        current_password: values.currentPassword,
        new_password: values.newPassword,
      });
    },
    onSuccess: () => {
      form.resetFields();
      message.success('Đổi mật khẩu thành công');
    },
    onError: (error: unknown) => {
      message.error(
        error instanceof Error ? error.message : 'Không thể đổi mật khẩu'
      );
    },
  });

  const onFinish = (values: PasswordFormValues) => {
    changePasswordMutation.mutate(values);
  };

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6 pb-12 text-foreground">

      {/* Main Change Password Card */}
      <Card
        bordered
        className="rounded-2xl border-border bg-card shadow-sm overflow-hidden"
        styles={{ body: { padding: 0 } }}
      >
        {/* Banner Section */}
        <div className="border-b border-border bg-muted/40 px-6 py-6 sm:px-8">
          <div className="flex flex-wrap items-center gap-4">
            <div
              style={{
                backgroundColor: 'var(--primary)',
                color: 'var(--on-primary)',
              }}
              className="flex h-14 w-14 items-center justify-center rounded-2xl shadow-sm text-2xl ring-4 ring-ring/20 border-2 border-surface-container-lowest"
            >
              <KeyOutlined />
            </div>

            <div>
              <div className="text-lg font-semibold text-foreground">
                Đổi mật khẩu đăng nhập
              </div>
              <div className="text-xs text-muted-foreground mt-0.5">
                Dùng mật khẩu mạnh gồm chữ hoa, chữ thường, số và không sử dụng lại ở nơi khác.
              </div>
            </div>

            <div className="ml-auto">
              <Tag
                color="success"
                icon={<CheckCircleOutlined />}
                className="m-0 rounded-full px-3 py-1 text-xs font-medium border-0"
              >
                Mức bảo vệ cao
              </Tag>
            </div>
          </div>
        </div>

        {/* Form Body */}
        <div className="p-6 sm:p-8">
          <Form
            form={form}
            layout="vertical"
            requiredMark={false}
            onFinish={onFinish}
            className="flex flex-col gap-5"
          >
            <div className="flex flex-col gap-4">
              <Form.Item
                label={
                  <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Mật khẩu hiện tại
                  </span>
                }
                name="currentPassword"
                rules={[
                  { required: true, message: 'Vui lòng nhập mật khẩu hiện tại' },
                ]}
                className="mb-0"
              >
                <Input.Password
                  prefix={<LockOutlined className="text-muted-foreground mr-1" />}
                  placeholder="Nhập mật khẩu hiện tại"
                  size="large"
                  autoComplete="current-password"
                  className="rounded-xl border-border bg-surface-container-highest text-foreground"
                />
              </Form.Item>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Form.Item
                  label={
                    <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      Mật khẩu mới
                    </span>
                  }
                  name="newPassword"
                  rules={[
                    { required: true, message: 'Vui lòng nhập mật khẩu mới' },
                    { min: 6, message: 'Mật khẩu mới phải có ít nhất 6 ký tự' },
                    ({ getFieldValue }) => ({
                      validator(_, value) {
                        if (!value || getFieldValue('currentPassword') !== value) {
                          return Promise.resolve();
                        }
                        return Promise.reject(
                          new Error('Mật khẩu mới phải khác mật khẩu hiện tại')
                        );
                      },
                    }),
                  ]}
                  className="mb-0"
                >
                  <Input.Password
                    prefix={<LockOutlined className="text-muted-foreground mr-1" />}
                    placeholder="Ít nhất 6 ký tự"
                    size="large"
                    autoComplete="new-password"
                    className="rounded-xl border-border bg-surface-container-highest text-foreground"
                  />
                </Form.Item>

                <Form.Item
                  label={
                    <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      Xác nhận mật khẩu mới
                    </span>
                  }
                  name="confirmPassword"
                  dependencies={['newPassword']}
                  rules={[
                    { required: true, message: 'Vui lòng xác nhận mật khẩu mới' },
                    ({ getFieldValue }) => ({
                      validator(_, value) {
                        if (!value || getFieldValue('newPassword') === value) {
                          return Promise.resolve();
                        }
                        return Promise.reject(
                          new Error('Mật khẩu xác nhận không trùng khớp')
                        );
                      },
                    }),
                  ]}
                  className="mb-0"
                >
                  <Input.Password
                    prefix={<LockOutlined className="text-muted-foreground mr-1" />}
                    placeholder="Nhập lại mật khẩu mới"
                    size="large"
                    autoComplete="new-password"
                    className="rounded-xl border-border bg-surface-container-highest text-foreground"
                  />
                </Form.Item>
              </div>
            </div>

            <div className="flex justify-end border-t border-border pt-5 mt-2">
              <Button
                type="primary"
                htmlType="submit"
                size="large"
                loading={changePasswordMutation.isPending}
                icon={<SaveOutlined />}
                className="bg-primary hover:bg-primary/90 text-primary-foreground font-semibold rounded-xl px-6 h-11 flex items-center justify-center transition-all duration-200 shadow-sm"
              >
                Cập nhật mật khẩu
              </Button>
            </div>
          </Form>
        </div>
      </Card>

      {/* 2FA Card Section */}
      <Card
        bordered
        className="rounded-2xl border-border bg-card shadow-sm"
        styles={{ body: { padding: '24px sm:32px' } }}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-muted text-muted-foreground text-xl">
              <SecurityScanOutlined />
            </div>
            <div>
              <div className="text-sm font-semibold text-foreground">
                Xác thực 2 bước (2FA)
              </div>
              <div className="mt-0.5 text-xs text-muted-foreground">
                Tăng cường bảo mật với mã xác thực tạm thời qua Google Authenticator.
              </div>
            </div>
          </div>

          <Button
            disabled
            className="rounded-xl border-border bg-muted text-muted-foreground opacity-70 h-9"
          >
            Sắp ra mắt
          </Button>
        </div>
      </Card>
    </div>
  );
}
