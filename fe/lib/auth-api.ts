const BASE_URL = process.env.NEXT_PUBLIC_API_URL;

export type AuthResult =
  | { mfa_required: true; challenge_token: string; expires_in: number; token?: never }
  | { mfa_required?: false; token: string; refresh_token: string };
export type ApiResponse<T> = { data: T; message: string };
export type MFAProof = { code?: string; recovery_code?: string };
export type MFASetup = { secret: string; otpauth_uri: string; expires_at: string };
export type MFAStatus = { enabled: boolean; recovery_codes_remaining: number };
export class AuthApiError extends Error {
  constructor(message: string, public status: number, public retryAfter: number) { super(message); }
}

export async function authRequest<T>(path: string, body?: unknown, token?: string, method = 'POST'): Promise<ApiResponse<T>> {
  const res = await fetch(`${BASE_URL}${path}`, {
    method, cache: 'no-store',
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const retry = Number(res.headers.get('Retry-After')) || 0;
    const message = res.status === 429
      ? `Tạm khóa xác thực. Vui lòng thử lại sau ${retry || 900} giây.`
      : res.status === 503 ? 'Dịch vụ đăng nhập tạm thời không khả dụng. Vui lòng thử lại.'
      : res.status === 401 ? 'Thông tin xác thực không hợp lệ hoặc đã hết hạn.'
      : data.message || data.error || 'Không thể xử lý yêu cầu';
    throw new AuthApiError(message, res.status, retry);
  }
  return data;
}

export const mfaApi = {
  verify: (challenge_token: string, proof: MFAProof) => authRequest<AuthResult>('/mfa/verify', { challenge_token, ...proof }),
  status: (token: string) => authRequest<MFAStatus>('/users/me/mfa', undefined, token, 'GET'),
  setup: (token: string) => authRequest<MFASetup>('/users/me/mfa/setup', {}, token),
  manage: (token: string, action: 'enable' | 'disable' | 'recovery-codes', proof: MFAProof) =>
    authRequest<{ recovery_codes: string[] | null }>(`/users/me/mfa/${action}`, proof, token),
};
