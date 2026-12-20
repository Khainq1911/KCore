'use client';

import { useEffect, useState } from 'react';
import { Alert, App, Button, Card, Form, Input, Modal, QRCode, Switch, Typography } from 'antd';
import { ArrowRight, ChevronDown, ShieldCheck } from 'lucide-react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { mfaApi, MFASetup } from '@/lib/auth-api';
import styles from './MFASettings.module.css';

export function MFASettings({ token }: { token: string | null }) {
  const { message } = App.useApp();
  const [setup, setSetup] = useState<MFASetup | null>(null);
  const [action, setAction] = useState<'enable' | 'disable' | 'recovery-codes' | null>(null);
  const [codes, setCodes] = useState<string[] | null>(null);
  const [recovery, setRecovery] = useState(false);
  const [form] = Form.useForm();
  const status = useQuery({ queryKey: ['mfa-status', token], queryFn: () => mfaApi.status(token!), enabled: !!token });
  const close = () => { setSetup(null); setAction(null); setRecovery(false); form.resetFields(); };
  useEffect(() => {
    if (!setup) return;
    const timer = setTimeout(() => { setSetup(null); setAction(null); form.resetFields(); message.warning('Thiết lập MFA đã hết hạn. Vui lòng bắt đầu lại.'); }, Math.max(0, new Date(setup.expires_at).getTime() - Date.now()));
    return () => clearTimeout(timer);
  }, [setup, form, message]);
  const start = useMutation({
    mutationFn: () => mfaApi.setup(token!),
    onSuccess: (res) => { form.resetFields(); setSetup(res.data); setAction('enable'); start.reset(); },
    onError: (err: Error) => message.error(err.message),
  });
  const manage = useMutation({
    mutationFn: ({ value }: { value: string }) => mfaApi.manage(token!, action!, recovery && action !== 'enable' ? { recovery_code: value.trim() } : { code: value.trim() }),
    onSuccess: (res) => { close(); setCodes(res.data.recovery_codes); manage.reset(); void status.refetch(); message.success('Cập nhật MFA thành công'); },
    onError: (err: Error) => message.error(err.message),
  });
  const download = () => {
    const url = URL.createObjectURL(new Blob([codes!.join('\n')], { type: 'text/plain;charset=utf-8' }));
    const link = document.createElement('a'); link.href = url; link.download = 'personal-life-recovery-codes.txt'; link.click(); URL.revokeObjectURL(url);
  };
  const enabled = status.data?.data.enabled;
  return <Card className={styles.card} styles={{ body: { padding: 0 } }}>
    <div className={styles.content}>
      <div className={styles.icon} aria-hidden="true"><ShieldCheck size={30} strokeWidth={1.8} /></div>
      <div className={styles.details}>
        <div className={styles.heading}>
          <h2 className={styles.title}>Xác thực hai bước (MFA)</h2>
          <span className={`${styles.status} ${enabled ? styles.enabled : ''}`} role="status">
            <span className={styles.dot} aria-hidden="true" />
            {status.isSuccess ? enabled ? 'Đã bật' : 'Chưa bật' : status.isError ? 'Chưa xác định' : 'Đang tải'}
          </span>
        </div>
        <p className={styles.description}>Dùng mã từ Google Authenticator hoặc ứng dụng tương thích để bảo vệ tài khoản.</p>
        {status.isSuccess && enabled && <p className={styles.recoveryCount}>Còn {status.data.data.recovery_codes_remaining} mã khôi phục</p>}
      </div>
      <div className={styles.actions}>
        {status.isSuccess && enabled ? <>
          <Button className={styles.secondaryButton} onClick={() => { form.resetFields(); setAction('recovery-codes'); }}>Tạo lại mã khôi phục</Button>
          <Button danger className={styles.secondaryButton} onClick={() => { form.resetFields(); setAction('disable'); }}>Tắt MFA</Button>
        </> : <Button type="primary" className={styles.enableButton} onClick={() => start.mutate()} loading={start.isPending} disabled={!status.isSuccess}>
          Bật MFA <ArrowRight size={18} strokeWidth={2} aria-hidden="true" />
        </Button>}
      </div>
    </div>
    {status.isError && <div className={styles.error}><Alert type="error" title="Không thể tải trạng thái MFA" action={<Button onClick={() => void status.refetch()}>Thử lại</Button>} /></div>}
    <Modal
      open={!!action}
      centered
      width={560}
      classNames={{ container: styles.modalContainer, header: styles.modalHeader, body: styles.modalBody, footer: styles.modalFooter, close: styles.modalClose }}
      styles={{ container: { padding: 0 }, header: { marginBottom: 0, padding: 0 }, body: { padding: 0 }, footer: { marginTop: 0, padding: 0 } }}
      title={<div className={styles.modalHeading}>
        <div className={styles.modalIcon} aria-hidden="true"><ShieldCheck size={28} strokeWidth={1.8} /></div>
        <div>
          <span className={styles.modalTitle}>{action === 'enable' ? 'Thiết lập Authenticator' : action === 'disable' ? 'Tắt MFA' : 'Tạo lại mã khôi phục'}</span>
          <p className={styles.modalSubtitle}>{action === 'enable' ? 'Thiết lập hết hạn sau 10 phút.' : 'Nhập mã xác thực mới để tiếp tục.'}</p>
        </div>
      </div>}
      onCancel={close}
      footer={<div className={styles.modalButtons}>
        <Button className={styles.cancelButton} onClick={close} disabled={manage.isPending}>Hủy</Button>
        <Button type="primary" className={styles.confirmButton} onClick={() => form.submit()} loading={manage.isPending}>Xác nhận</Button>
      </div>}
      destroyOnHidden closable={!manage.isPending} maskClosable={!manage.isPending} keyboard={!manage.isPending}
    >
      <Form form={form} layout="vertical" requiredMark={false} onFinish={(values: { value: string }) => manage.mutate(values)}>
        {setup && <section className={styles.scanStep}>
          <h3 className={styles.stepTitle}>1. Quét mã QR</h3>
          <p className={styles.stepDescription}>Mở Google Authenticator hoặc ứng dụng tương thích để quét mã.</p>
          <div className={styles.qrArea}>
            <QRCode value={setup.otpauth_uri} size={184} bgColor="#ffffff" color="#111111" className={styles.qrCode} />
            <details className={styles.manualKey}>
              <summary>Nhập khóa thủ công <ChevronDown size={17} aria-hidden="true" /></summary>
              <Typography.Paragraph copyable className={styles.secret}>{setup.secret}</Typography.Paragraph>
            </details>
          </div>
        </section>}
        <section className={styles.codeStep}>
          {setup ? <h3 className={styles.stepTitle}>2. Nhập mã xác thực</h3> : <div className={styles.proofSwitch}><Switch checked={recovery} onChange={(checked) => { setRecovery(checked); form.resetFields(); }} checkedChildren="Mã khôi phục" unCheckedChildren="Authenticator" /></div>}
          <Form.Item name="value" className={styles.codeField} label={setup ? undefined : recovery ? 'Mã khôi phục' : 'Mã xác thực 6 chữ số'} rules={[{ required: true, message: 'Vui lòng nhập mã' }, ...(!recovery ? [{ pattern: /^\d{6}$/, message: 'Mã gồm 6 chữ số' }] : [])]}>
            <Input className={styles.codeInput} aria-label={recovery ? 'Mã khôi phục' : 'Mã xác thực 6 chữ số'} placeholder={recovery ? 'Nhập mã khôi phục' : 'Mã gồm 6 chữ số'} autoComplete="one-time-code" inputMode={recovery ? 'text' : 'numeric'} maxLength={recovery ? 128 : 6} />
          </Form.Item>
        </section>
      </Form>
    </Modal>
    <Modal open={!!codes?.length} title="Lưu mã khôi phục" onCancel={() => setCodes(null)} footer={<><Button onClick={download}>Tải mã khôi phục</Button><Button type="primary" onClick={() => setCodes(null)}>Đã lưu mã</Button></>}>
      <Alert type="warning" showIcon title="Mỗi mã chỉ dùng một lần. Các mã này chỉ hiển thị một lần; hãy lưu ở nơi an toàn." />
      <pre className="mt-4 overflow-auto text-xs">{codes?.join('\n')}</pre>
    </Modal>
  </Card>;
}
