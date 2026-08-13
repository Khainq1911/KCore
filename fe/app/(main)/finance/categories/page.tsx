import { TrendingUp, Plus } from 'lucide-react';

const categories = [
  { label: 'Ăn uống', icon: '🍜', color: 'bg-lime-50 border-lime-200' },
  { label: 'Di chuyển', icon: '🚗', color: 'bg-blue-50 border-blue-200' },
  { label: 'Giải trí', icon: '🎮', color: 'bg-purple-50 border-purple-200' },
  { label: 'Sức khỏe', icon: '💊', color: 'bg-emerald-50 border-emerald-200' },
  { label: 'Mua sắm', icon: '🛒', color: 'bg-orange-50 border-orange-200' },
  { label: 'Giáo dục', icon: '📚', color: 'bg-indigo-50 border-indigo-200' },
];

export default function FinanceCategoriesPage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-on-surface tracking-tight flex items-center gap-2">
            <TrendingUp className="w-6 h-6 text-primary" />
            Danh mục chi tiêu
          </h1>
          <p className="text-on-surface-variant text-sm mt-1">Quản lý danh mục thu chi</p>
        </div>
        <button className="flex items-center gap-2 bg-primary-container text-on-primary-container px-4 py-2.5 rounded-xl text-sm font-semibold hover:opacity-90 active:scale-[.98] transition-all">
          <Plus className="w-4 h-4" />
          Thêm danh mục
        </button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-4">
        {categories.map((cat) => (
          <button
            key={cat.label}
            className={`${cat.color} border rounded-2xl p-5 flex flex-col items-center gap-3 hover:shadow-md transition-all duration-200 hover:-translate-y-0.5`}
          >
            <span className="text-3xl">{cat.icon}</span>
            <span className="text-sm font-medium text-on-surface">{cat.label}</span>
          </button>
        ))}
      </div>

      <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/50 p-6">
        <h2 className="text-sm font-semibold text-on-surface mb-4">Chi tiêu theo danh mục — tháng 8</h2>
        <div className="space-y-3">
          {[
            { cat: '🍜 Ăn uống', pct: 70, amount: '₫2,800,000', color: 'bg-lime-400' },
            { cat: '💊 Sức khỏe', pct: 62, amount: '₫500,000', color: 'bg-emerald-400' },
            { cat: '🎮 Giải trí', pct: 60, amount: '₫599,000', color: 'bg-purple-400' },
            { cat: '🚗 Di chuyển', pct: 80, amount: '₫800,000', color: 'bg-blue-400' },
          ].map((row) => (
            <div key={row.cat} className="flex items-center gap-4">
              <span className="w-28 text-sm text-on-surface">{row.cat}</span>
              <div className="flex-1 h-2 bg-surface-container rounded-full overflow-hidden">
                <div className={`h-full ${row.color} rounded-full`} style={{ width: `${row.pct}%` }} />
              </div>
              <span className="w-28 text-xs text-on-surface-variant text-right font-mono">{row.amount}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
