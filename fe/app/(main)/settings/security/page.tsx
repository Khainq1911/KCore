import { Lock, Shield, Smartphone } from 'lucide-react';

export default function SecuritySettingsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-on-surface tracking-tight flex items-center gap-2">
          <Lock className="w-6 h-6 text-primary" />
          Bảo mật
        </h1>
        <p className="text-on-surface-variant text-sm mt-1">Bảo vệ tài khoản của bạn</p>
      </div>

      {/* Change Password */}
      <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/50 p-6 space-y-4">
        <div className="flex items-center gap-2 mb-2">
          <Shield className="w-4 h-4 text-primary" />
          <h2 className="text-sm font-semibold text-on-surface">Đổi mật khẩu</h2>
        </div>
        {[
          { label: 'MẬT KHẨU HIỆN TẠI', placeholder: '••••••••' },
          { label: 'MẬT KHẨU MỚI', placeholder: '••••••••' },
          { label: 'XÁC NHẬN MẬT KHẨU MỚI', placeholder: '••••••••' },
        ].map((f) => (
          <div key={f.label} className="flex flex-col gap-1">
            <label className="font-mono text-xs font-medium text-on-surface-variant uppercase tracking-wide">
              {f.label}
            </label>
            <input
              type="password"
              className="bg-surface-container-highest border-[1.5px] border-transparent focus:border-primary-container rounded-lg px-3 py-2.5 font-mono text-sm outline-none transition-colors text-on-surface"
              placeholder={f.placeholder}
            />
          </div>
        ))}
        <button className="bg-primary-container text-on-primary-container px-5 py-2.5 rounded-xl text-sm font-semibold hover:opacity-90 active:scale-[.98] transition-all">
          Cập nhật mật khẩu
        </button>
      </div>

      {/* 2FA */}
      <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/50 p-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-surface-container rounded-xl">
              <Smartphone className="w-4 h-4 text-on-surface-variant" />
            </div>
            <div>
              <div className="text-sm font-medium text-on-surface">Xác thực 2 bước (2FA)</div>
              <div className="text-xs text-on-surface-variant mt-0.5">Thêm lớp bảo mật qua ứng dụng authenticator</div>
            </div>
          </div>
          <button className="bg-surface-container border border-outline-variant text-on-surface text-sm font-medium px-4 py-2 rounded-xl hover:border-primary-container hover:text-primary transition-colors">
            Kích hoạt
          </button>
        </div>
      </div>
    </div>
  );
}
