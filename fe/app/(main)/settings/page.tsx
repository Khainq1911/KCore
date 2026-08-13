import { Settings, User, Bell, Lock, Palette, Globe } from 'lucide-react';

const settingSections = [
  {
    icon: User,
    label: 'Tài khoản',
    description: 'Thông tin cá nhân, ảnh đại diện',
    href: '/settings/account',
  },
  {
    icon: Bell,
    label: 'Thông báo',
    description: 'Cấu hình push notification & email',
    href: '/settings/notifications',
  },
  {
    icon: Lock,
    label: 'Bảo mật',
    description: 'Mật khẩu, xác thực 2 bước',
    href: '/settings/security',
  },
  {
    icon: Palette,
    label: 'Giao diện',
    description: 'Theme, ngôn ngữ hiển thị',
    href: '/settings/appearance',
  },
  {
    icon: Globe,
    label: 'Ngôn ngữ & vùng',
    description: 'Múi giờ, định dạng tiền tệ',
    href: '/settings/locale',
  },
];

export default function SettingsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-on-surface tracking-tight flex items-center gap-2">
          <Settings className="w-6 h-6 text-primary" />
          Cài đặt
        </h1>
        <p className="text-on-surface-variant text-sm mt-1">Quản lý tài khoản và tùy chọn ứng dụng</p>
      </div>

      {/* Profile Card */}
      <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/50 p-6 flex items-center gap-5">
        <div className="w-16 h-16 rounded-full bg-primary flex items-center justify-center text-white text-2xl font-bold flex-shrink-0">
          K
        </div>
        <div className="flex-1">
          <div className="text-base font-semibold text-on-surface">Nguyễn Quốc Khải</div>
          <div className="text-sm text-on-surface-variant">khai.nguyen@example.com</div>
          <div className="flex items-center gap-2 mt-2">
            <span className="text-xs bg-primary-container/20 text-primary px-2 py-0.5 rounded-full font-medium">
              Pro Plan
            </span>
            <span className="text-xs text-on-surface-variant">Thành viên từ 01/2025</span>
          </div>
        </div>
        <button className="bg-surface-container rounded-xl px-4 py-2 text-sm font-medium text-on-surface hover:bg-surface-container-high transition-colors">
          Chỉnh sửa
        </button>
      </div>

      {/* Settings List */}
      <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/50 overflow-hidden">
        <ul className="divide-y divide-outline-variant/20">
          {settingSections.map((s) => {
            const Icon = s.icon;
            return (
              <li key={s.label}>
                <a
                  href={s.href}
                  className="flex items-center gap-4 px-6 py-4 hover:bg-surface-container-low/50 transition-colors group"
                >
                  <span className="p-2 rounded-xl bg-surface-container group-hover:bg-primary-container/20 transition-colors">
                    <Icon className="w-4 h-4 text-on-surface-variant group-hover:text-primary transition-colors" />
                  </span>
                  <div className="flex-1">
                    <div className="text-sm font-medium text-on-surface">{s.label}</div>
                    <div className="text-xs text-on-surface-variant">{s.description}</div>
                  </div>
                  <span className="text-on-surface-variant text-lg group-hover:translate-x-0.5 transition-transform">›</span>
                </a>
              </li>
            );
          })}
        </ul>
      </div>

      {/* Danger Zone */}
      <div className="bg-red-50 border border-red-100 rounded-2xl p-5">
        <h2 className="text-sm font-semibold text-red-600 mb-1">Vùng nguy hiểm</h2>
        <p className="text-xs text-red-500 mb-4">Các thao tác này không thể hoàn tác.</p>
        <button className="bg-white border border-red-200 text-red-600 text-sm font-medium px-4 py-2 rounded-xl hover:bg-red-50 transition-colors">
          Xóa tài khoản
        </button>
      </div>
    </div>
  );
}
