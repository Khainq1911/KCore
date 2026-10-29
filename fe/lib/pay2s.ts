export interface Pay2SConnection {
  id: string;
  account_id: string;
  status: string;
  environment: 'production' | 'uat';
  bank_id: string | null;
  bank_name: string;
  account_number_mask: string;
  expires_at: string;
}
async function request<T>(token: string, path: string, body?: object): Promise<T> {
  const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/pay2s${path}`, {
    method: body === undefined ? 'GET' : 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body), cache: 'no-store',
  });
  const result = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(result.message || result.error || 'Không thể kết nối Pay2S BankHub');
  return result.data as T;
}
export const pay2s = {
  start: (token: string, accountID: string) => request<{ id: string; hosted_link_url: string; environment: string }>(token, '/link', { account_id: accountID }),
  finish: (token: string, state: string) => request<Pay2SConnection>(token, '/callback', { state }),
  connections: (token: string) => request<Pay2SConnection[]>(token, '/connections'),
  refresh: (token: string, id: string) => request<Pay2SConnection>(token, `/connections/${id}/refresh`, {}),
};
