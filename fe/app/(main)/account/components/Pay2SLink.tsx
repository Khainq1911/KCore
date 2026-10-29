'use client';

import { useEffect, useRef, useState } from 'react';
import { Alert, App, Button, Modal, Space, Spin, Tag } from 'antd';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/components/provider/AuthProvider';
import { pay2s, Pay2SConnection } from '@/lib/pay2s';

interface Props { account: { id: string; account_name: string } | null; onClose: () => void; }
const terminal = ['failed', 'cancelled', 'expired', 'revoked'];

export default function Pay2SLink({ account, onClose }: Props) {
  const { token } = useAuth();
  const { message } = App.useApp();
  const cache = useQueryClient();
  const handled = useRef(false);
  const [error, setError] = useState('');
  const [verifying, setVerifying] = useState(false);
  const connections = useQuery({ queryKey: ['pay2s-connections', token], queryFn: () => pay2s.connections(token!), enabled: !!token, retry: false });
  const linked = connections.data?.filter(c => c.status === 'linked') || [];
  const current = connections.data?.find(c => c.account_id === account?.id && !terminal.includes(c.status));
  const refresh = () => cache.invalidateQueries({ queryKey: ['pay2s-connections'] });
  const report = (row: Pay2SConnection) => {
    if (row.status === 'linked') message.success(row.environment === 'uat' ? 'Đã liên kết tài khoản thử nghiệm UAT' : 'Đã liên kết ngân hàng với Account');
    else if (terminal.includes(row.status)) message.warning('Phiên chưa liên kết thành công. Bạn có thể bắt đầu phiên mới.');
    else message.info('Chưa xác nhận liên kết hoàn tất. Hãy kiểm tra lại sau khi thao tác trên Pay2S.');
  };
  useEffect(() => {
    if (!token || handled.current) return;
    const params = new URLSearchParams(window.location.search);
    const state = params.get('state');
    if (!state) return;
    handled.current = true;
    for (const key of ['state', 'session_id', 'status', 'code', 'iss', 'error', 'error_description']) params.delete(key);
    window.history.replaceState({}, '', `${window.location.pathname}${params.size ? `?${params}` : ''}`);
    setVerifying(true);
    pay2s.finish(token, state).then(row => {
      if (row.status === 'linked') message.success(row.environment === 'uat' ? 'Đã xác nhận liên kết thử nghiệm UAT' : 'Đã xác nhận liên kết ngân hàng');
      else message.info('Đã quay lại từ Pay2S. Mở Account để kiểm tra trạng thái liên kết.');
      cache.invalidateQueries({ queryKey: ['pay2s-connections'] });
    }).catch((err: Error) => setError(err.message)).finally(() => setVerifying(false));
  }, [token, message, cache]);
  const start = useMutation({
    mutationFn: () => pay2s.start(token!, account!.id),
    onSuccess: result => {
      const url = new URL(result.hosted_link_url);
      const origin = result.environment === 'uat' ? 'https://merchants-uat.pay2s.vn' : 'https://merchant.pay2s.vn';
      if (url.origin !== origin) { setError('Địa chỉ Hosted Link không hợp lệ'); return; }
      window.location.assign(url.href);
    }, onError: (err: Error) => { setError(err.message); refresh(); },
  });
  const check = useMutation({
    mutationFn: () => pay2s.refresh(token!, current!.id),
    onSuccess: row => { report(row); refresh(); }, onError: (err: Error) => setError(err.message),
  });
  return <>
    {error && <Alert type="error" showIcon title={error} closable onClose={() => setError('')} />}
    {verifying && <Spin tip="Đang xác nhận kết quả liên kết..." />}
    {connections.isError && <Alert type="warning" showIcon title="Không tải được kết nối BankHub" description={connections.error.message} action={<Button onClick={() => connections.refetch()}>Thử lại</Button>} />}
    {!!linked.length && <div className="rounded border border-border bg-card p-4"><div className="mb-2 font-semibold">Kết nối Pay2S BankHub</div><Space wrap>{linked.map(c => <Tag key={c.id} color={c.environment === 'uat' ? 'orange' : 'success'}>{c.bank_name} {c.account_number_mask} · {c.environment === 'uat' ? 'Thử nghiệm UAT' : 'Đã liên kết'}</Tag>)}</Space><div className="mt-2 text-sm text-muted-foreground">Đã lưu liên kết. Tự đồng bộ giao dịch chưa được bật.</div></div>}
    <Modal title={`Liên kết ngân hàng · ${account?.account_name || ''}`} open={!!account} onCancel={() => { if (!start.isPending && !check.isPending) { setError(''); onClose(); } }} footer={null}>
      <Space orientation="vertical" className="w-full" size="middle">
        <Alert type="info" showIcon title="Liên kết qua Pay2S BankHub" description="Bạn sẽ chuyển sang form Pay2S để chọn ngân hàng và xác thực. Sau khi quay lại, web kiểm tra kết quả và gắn ngân hàng vào Account này. Bước này chưa đồng bộ giao dịch." />
        {connections.isLoading ? <Spin /> : current?.status === 'linked' ? <Alert type="success" title={`${current.bank_name} ${current.account_number_mask}`} description={current.environment === 'uat' ? 'Đây là kết quả thử nghiệm, không phải tài khoản ngân hàng thật.' : 'Account đã được liên kết ngân hàng.'} /> : current ? <>
          <Alert type={current.status === 'uncertain' ? 'warning' : 'info'} title={current.status === 'uncertain' ? 'Chưa xác định được kết quả liên kết' : 'Account đang có phiên liên kết'} description="Kiểm tra phiên hiện tại trước khi tạo mới để tránh gửi yêu cầu ngân hàng trùng." />
          <Button loading={check.isPending} onClick={() => check.mutate()}>Kiểm tra trạng thái với Pay2S</Button>
        </> : <Button type="primary" loading={start.isPending} disabled={!token || connections.isError} onClick={() => start.mutate()}>Mở form liên kết ngân hàng</Button>}
      </Space>
    </Modal>
  </>;
}
