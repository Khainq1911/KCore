import { BarChart3, TrendingUp, TrendingDown } from 'lucide-react';

const months = ['T3', 'T4', 'T5', 'T6', 'T7', 'T8'];
const incomeData = [8500000, 10200000, 9800000, 11000000, 12450000, 12000000];
const expenseData = [4900000, 5200000, 4600000, 5800000, 4900000, 4346000];

const maxVal = Math.max(...incomeData, ...expenseData);

export default function FinanceReportsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-on-surface tracking-tight flex items-center gap-2">
          <BarChart3 className="w-6 h-6 text-primary" />
          Báo cáo tài chính
        </h1>
        <p className="text-on-surface-variant text-sm mt-1">6 tháng gần nhất</p>
      </div>

      {/* Bar Chart */}
      <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/50 p-6">
        <h2 className="text-sm font-semibold text-on-surface mb-6">Thu nhập vs Chi tiêu</h2>
        <div className="flex items-end justify-between gap-4 h-40">
          {months.map((m, i) => (
            <div key={m} className="flex-1 flex flex-col items-center gap-1">
              <div className="w-full flex items-end gap-1 justify-center" style={{ height: '120px' }}>
                <div
                  className="flex-1 bg-primary-container/80 rounded-t-md transition-all duration-700"
                  style={{ height: `${(incomeData[i] / maxVal) * 100}%` }}
                  title={`Thu nhập: ${incomeData[i].toLocaleString('vi-VN')} ₫`}
                />
                <div
                  className="flex-1 bg-red-300/80 rounded-t-md transition-all duration-700"
                  style={{ height: `${(expenseData[i] / maxVal) * 100}%` }}
                  title={`Chi tiêu: ${expenseData[i].toLocaleString('vi-VN')} ₫`}
                />
              </div>
              <span className="text-xs text-on-surface-variant">{m}</span>
            </div>
          ))}
        </div>
        <div className="flex items-center gap-4 mt-4">
          <div className="flex items-center gap-1.5">
            <div className="w-3 h-3 rounded-sm bg-primary-container" />
            <span className="text-xs text-on-surface-variant">Thu nhập</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-3 h-3 rounded-sm bg-red-300" />
            <span className="text-xs text-on-surface-variant">Chi tiêu</span>
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/50 p-5">
          <div className="flex items-center gap-2 mb-3">
            <TrendingUp className="w-4 h-4 text-green-500" />
            <span className="text-sm font-semibold text-on-surface">Tháng tốt nhất</span>
          </div>
          <div className="text-xl font-bold text-green-600">₫12,450,000</div>
          <div className="text-xs text-on-surface-variant mt-1">Tháng 7, 2026</div>
        </div>
        <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/50 p-5">
          <div className="flex items-center gap-2 mb-3">
            <TrendingDown className="w-4 h-4 text-red-500" />
            <span className="text-sm font-semibold text-on-surface">Chi tiêu cao nhất</span>
          </div>
          <div className="text-xl font-bold text-red-500">₫5,800,000</div>
          <div className="text-xs text-on-surface-variant mt-1">Tháng 6, 2026</div>
        </div>
      </div>
    </div>
  );
}
