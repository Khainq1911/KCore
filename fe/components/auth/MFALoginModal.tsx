'use client';

import { useEffect, useState } from 'react';
import { Alert, Button, Form, Input, Modal, Switch } from 'antd';
import { AuthApiError, AuthResult, mfaApi } from '@/lib/auth-api';

export function MFALoginModal({ challenge, onCancel, onSuccess }: {
  challenge: { token: string; expiresIn: number };
  onCancel: () => void;
  onSuccess: (result: AuthResult) => void;
}) {
  const [recovery, setRecovery] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [expired, setExpired] = useState(false);
  const [form] = Form.useForm();
  useEffect(() => {
    const timer = setTimeout(() => setExpired(true), challenge.expiresIn * 1000);
    return () => clearTimeout(timer);
  }, [challenge.expiresIn]);
  const submit = async ({ value }: { value: string }) => {
    setBusy(true); setError('');
    try {
      const res = await mfaApi.verify(challenge.token, recovery ? { recovery_code: value.trim() } : { code: value.trim() });
      onSuccess(res.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Xác thực thất bại');
      if (err instanceof AuthApiError && err.status === 429) setExpired(true);
    } finally { setBusy(false); }
  };
  return <Modal open title="Xác thực hai bước" footer={null} onCancel={onCancel} closable={!busy} maskClosable={!busy} keyboard={!busy}>
    {expired ? <Alert type="warning" showIcon title="Phiên xác thực đã kết thúc. Vui lòng đăng nhập lại." action={<Button onClick={onCancel}>Đăng nhập lại</Button>} /> : <>
      <p>Nhập mã từ ứng dụng Authenticator hoặc dùng mã khôi phục.</p>
      <Switch checked={recovery} onChange={(checked) => { setRecovery(checked); form.resetFields(); }} checkedChildren="Mã khôi phục" unCheckedChildren="Authenticator" />
      <Form form={form} layout="vertical" onFinish={submit} className="mt-4">
        <Form.Item name="value" label={recovery ? 'Mã khôi phục' : 'Mã xác thực 6 chữ số'} rules={[{ required: true, message: 'Vui lòng nhập mã' }, ...(!recovery ? [{ pattern: /^\d{6}$/, message: 'Mã gồm 6 chữ số' }] : [])]}>
          <Input autoComplete="one-time-code" inputMode={recovery ? 'text' : 'numeric'} maxLength={recovery ? 128 : 6} autoFocus />
        </Form.Item>
        {error && <Alert type="error" showIcon title={error} className="mb-4" />}
        <Button type="primary" htmlType="submit" loading={busy} block>Xác thực</Button>
      </Form>
    </>}
  </Modal>;
}
