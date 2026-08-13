import { Bell } from 'lucide-react';

const notifSettings = [
  { label: 'Nhắc nhở nhiệm vụ', desc: 'Thông báo khi nhiệm vụ sắp đến hạn', enabled: true },
  { label: 'Cập nhật tài chính', desc: 'Báo cáo hàng tuần qua email', enabled: true },
  { label: 'Sự kiện lịch', desc: 'Nhắc trước 15 phút', enabled: false },
  { label: 'Khuyến nghị hệ thống', desc: 'Mẹo và tính năng mới', enabled: false },
];

export default function NotificationsSettingsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-on-surface tracking-tight flex items-center gap-2">
          <Bell className="w-6 h-6 text-primary" />
          Thông báo
        </h1>
        <p className="text-on-surface-variant text-sm mt-1">Quản lý cách bạn nhận thông báo</p>
      </div>

      <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/50 overflow-hidden">
        <ul className="divide-y divide-outline-variant/20">
          {notifSettings.map((s) => (
            <li key={s.label} className="flex items-center justify-between px-6 py-4">
              <div>
                <div className="text-sm font-medium text-on-surface">{s.label}</div>
                <div className="text-xs text-on-surface-variant mt-0.5">{s.desc}</div>
              </div>
              <button
                className={`relative w-11 h-6 rounded-full transition-colors duration-200 ${
                  s.enabled ? 'bg-primary-container' : 'bg-surface-container-high'
                }`}
              >
                <span
                  className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow-sm transition-transform duration-200 ${
                    s.enabled ? 'translate-x-5' : 'translate-x-0.5'
                  }`}
                />
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
