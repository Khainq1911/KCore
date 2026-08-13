import { Wallet, TrendingUp, TrendingDown, Plus, ArrowUpRight, ArrowDownRight, PieChart } from 'lucide-react';

const transactions = [
  { id: 1, label: 'Siêu thị Go!', amount: -320000, date: '2026-08-13', category: 'Ăn uống', type: 'expense' },
  { id: 2, label: 'Lương tháng 8', amount: 12000000, date: '2026-08-12', category: 'Thu nhập', type: 'income' },
  { id: 3, label: 'Cà phê Highlands', amount: -75000, date: '2026-08-11', category: 'Ăn uống', type: 'expense' },
  { id: 4, label: 'Freelance project', amount: 450000, date: '2026-08-10', category: 'Thu nhập', type: 'income' },
  { id: 5, label: 'Grab xe', amount: -52000, date: '2026-08-10', category: 'Di chuyển', type: 'expense' },
  { id: 6, label: 'Netflix', amount: -199000, date: '2026-08-09', category: 'Giải trí', type: 'expense' },
  { id: 7, label: 'Gym tháng 8', amount: -500000, date: '2026-08-01', category: 'Sức khỏe', type: 'expense' },
];

const budgets = [
  { category: 'Ăn uống', spent: 2800000, limit: 4000000, color: 'bg-lime-400' },
  { category: 'Di chuyển', spent: 800000, limit: 1000000, color: 'bg-amber-400' },
  { category: 'Giải trí', spent: 599000, limit: 1000000, color: 'bg-blue-400' },
  { category: 'Sức khỏe', spent: 500000, limit: 800000, color: 'bg-emerald-400' },
];

const fmt = (n: number) =>
  new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(Math.abs(n));

export default function FinancePage() {
  const totalIncome = transactions.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0);
  const totalExpense = transactions.filter((t) => t.type === 'expense').reduce((s, t) => s + Math.abs(t.amount), 0);
  const balance = totalIncome - totalExpense;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-on-surface tracking-tight flex items-center gap-2">
            <Wallet className="w-6 h-6 text-primary" />
            Tài chính
          </h1>
          <p className="text-on-surface-variant text-sm mt-1">Tổng quan tháng 8, 2026</p>
        </div>
        <button className="flex items-center gap-2 bg-primary-container text-on-primary-container px-4 py-2.5 rounded-xl text-sm font-semibold hover:opacity-90 active:scale-[.98] transition-all">
          <Plus className="w-4 h-4" />
          Thêm giao dịch
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-primary-container/10 border border-primary-container/20 rounded-2xl p-5">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-on-surface-variant font-medium">Số dư</span>
            <Wallet className="w-4 h-4 text-primary" />
          </div>
          <div className="text-2xl font-bold text-primary tracking-tight">{fmt(balance)}</div>
          <div className="text-xs text-on-surface-variant mt-1">Tháng 8, 2026</div>
        </div>
        <div className="bg-surface-container-lowest border border-outline-variant/50 rounded-2xl p-5">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-on-surface-variant font-medium">Thu nhập</span>
            <TrendingUp className="w-4 h-4 text-green-500" />
          </div>
          <div className="text-2xl font-bold text-green-600 tracking-tight">{fmt(totalIncome)}</div>
          <div className="flex items-center gap-1 mt-1">
            <ArrowUpRight className="w-3 h-3 text-green-500" />
            <span className="text-xs text-green-600">+8.2% vs tháng trước</span>
          </div>
        </div>
        <div className="bg-surface-container-lowest border border-outline-variant/50 rounded-2xl p-5">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-on-surface-variant font-medium">Chi tiêu</span>
            <TrendingDown className="w-4 h-4 text-red-500" />
          </div>
          <div className="text-2xl font-bold text-red-500 tracking-tight">{fmt(totalExpense)}</div>
          <div className="flex items-center gap-1 mt-1">
            <ArrowDownRight className="w-3 h-3 text-red-500" />
            <span className="text-xs text-red-500">-12% vs tháng trước</span>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="grid grid-cols-1 xl:grid-cols-5 gap-6">
        {/* Transactions */}
        <div className="xl:col-span-3 bg-surface-container-lowest rounded-2xl border border-outline-variant/50 shadow-sm overflow-hidden">
          <div className="flex items-center justify-between px-6 py-4 border-b border-outline-variant/30">
            <h2 className="font-semibold text-on-surface text-sm">Giao dịch gần đây</h2>
            <button className="text-xs text-primary font-medium hover:underline">Xem tất cả</button>
          </div>
          <ul className="divide-y divide-outline-variant/20">
            {transactions.map((tx) => (
              <li key={tx.id} className="flex items-center justify-between px-6 py-3.5 hover:bg-surface-container-low/50 transition-colors">
                <div className="flex items-center gap-3">
                  <span
                    className={`w-8 h-8 rounded-xl flex items-center justify-center text-sm ${
                      tx.type === 'income' ? 'bg-green-50' : 'bg-red-50'
                    }`}
                  >
                    {tx.type === 'income' ? '↑' : '↓'}
                  </span>
                  <div>
                    <div className="text-sm font-medium text-on-surface">{tx.label}</div>
                    <div className="text-xs text-on-surface-variant">{tx.category} · {tx.date}</div>
                  </div>
                </div>
                <span
                  className={`text-sm font-mono font-semibold ${
                    tx.type === 'income' ? 'text-green-600' : 'text-red-500'
                  }`}
                >
                  {tx.type === 'income' ? '+' : '-'}{fmt(tx.amount)}
                </span>
              </li>
            ))}
          </ul>
        </div>

        {/* Budget */}
        <div className="xl:col-span-2 bg-surface-container-lowest rounded-2xl border border-outline-variant/50 shadow-sm overflow-hidden">
          <div className="flex items-center gap-2 px-6 py-4 border-b border-outline-variant/30">
            <PieChart className="w-4 h-4 text-primary" />
            <h2 className="font-semibold text-on-surface text-sm">Ngân sách tháng</h2>
          </div>
          <div className="p-6 space-y-5">
            {budgets.map((b) => {
              const pct = Math.round((b.spent / b.limit) * 100);
              return (
                <div key={b.category}>
                  <div className="flex justify-between text-sm mb-1.5">
                    <span className="text-on-surface font-medium">{b.category}</span>
                    <span className="text-on-surface-variant font-mono text-xs">
                      {fmt(b.spent)} / {fmt(b.limit)}
                    </span>
                  </div>
                  <div className="h-2 bg-surface-container rounded-full overflow-hidden">
                    <div
                      className={`h-full ${b.color} rounded-full transition-all duration-700`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <div className="text-[10px] text-on-surface-variant mt-1">{pct}% đã sử dụng</div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
