import { User, Camera } from 'lucide-react';

export default function AccountSettingsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-on-surface tracking-tight flex items-center gap-2">
          <User className="w-6 h-6 text-primary" />
          Tài khoản
        </h1>
        <p className="text-on-surface-variant text-sm mt-1">Cập nhật thông tin cá nhân của bạn</p>
      </div>

      <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/50 p-6 space-y-6">
        {/* Avatar */}
        <div className="flex items-center gap-5">
          <div className="relative">
            <div className="w-20 h-20 rounded-full bg-primary flex items-center justify-center text-white text-3xl font-bold">
              K
            </div>
            <button className="absolute bottom-0 right-0 w-7 h-7 bg-primary-container rounded-full flex items-center justify-center hover:opacity-90 transition-opacity">
              <Camera className="w-3.5 h-3.5 text-on-primary-container" />
            </button>
          </div>
          <div>
            <div className="text-sm font-semibold text-on-surface">Ảnh đại diện</div>
            <div className="text-xs text-on-surface-variant mt-0.5">JPG, PNG. Tối đa 2MB</div>
          </div>
        </div>

        {/* Form */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {[
            { label: 'HỌ', placeholder: 'Nguyễn' },
            { label: 'TÊN', placeholder: 'Quốc Khải' },
            { label: 'EMAIL', placeholder: 'khai@example.com' },
            { label: 'SỐ ĐIỆN THOẠI', placeholder: '0901 234 567' },
          ].map((f) => (
            <div key={f.label} className="flex flex-col gap-1">
              <label className="font-mono text-xs font-medium text-on-surface-variant uppercase tracking-wide">
                {f.label}
              </label>
              <input
                className="bg-surface-container-highest border-[1.5px] border-transparent focus:border-primary-container rounded-lg px-3 py-2.5 font-mono text-sm outline-none transition-colors text-on-surface"
                placeholder={f.placeholder}
                defaultValue={f.placeholder}
              />
            </div>
          ))}
        </div>

        <div className="flex justify-end">
          <button className="bg-primary-container text-on-primary-container px-5 py-2.5 rounded-xl text-sm font-semibold hover:opacity-90 active:scale-[.98] transition-all">
            Lưu thay đổi
          </button>
        </div>
      </div>
    </div>
  );
}
