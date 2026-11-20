'use client';

import { useEffect, useState } from 'react';
import { Switch } from 'antd';
import { useAuth } from '@/components/provider/AuthProvider';
import { Bell } from 'lucide-react';

const notifSettings = [
  { id: 'tasks', label: 'Nhắc nhở nhiệm vụ', desc: 'Thông báo khi nhiệm vụ sắp đến hạn', enabled: true },
  { id: 'finance', label: 'Cập nhật tài chính', desc: 'Báo cáo hàng tuần qua email', enabled: true },
  { id: 'calendar', label: 'Sự kiện lịch', desc: 'Nhắc trước 15 phút', enabled: false },
  { id: 'tips', label: 'Khuyến nghị hệ thống', desc: 'Mẹo và tính năng mới', enabled: false },
];

export default function NotificationsSettingsPage() {
  const { user } = useAuth();
  return <NotificationPreferences key={user?.id} userId={user?.id} />;
}

function NotificationPreferences({ userId }: { userId?: string }) {
  const storageKey = userId ? `notification-preferences:${userId}` : null;
  const [preferences, setPreferences] = useState<Record<string, boolean>>({});
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!storageKey) return;
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) ?? '{}');
      setPreferences(Object.fromEntries(
        notifSettings.filter(({ id }) => typeof saved?.[id] === 'boolean')
          .map(({ id }) => [id, saved[id]])
      ));
    } catch {
      setPreferences({});
    }
    setReady(true);
  }, [storageKey]);

  function toggle(id: string, checked: boolean) {
    const next = { ...preferences, [id]: checked };
    setPreferences(next);
    if (storageKey) {
      try {
        localStorage.setItem(storageKey, JSON.stringify(next));
      } catch {
        // Keep the selection for this session when storage is unavailable.
      }
    }
  }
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
              <Switch
                aria-label={s.label}
                checked={preferences[s.id] ?? s.enabled}
                disabled={!ready}
                onChange={(checked) => toggle(s.id, checked)}
              />
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
