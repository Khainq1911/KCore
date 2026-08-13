import {
  TrendingUp,
  CheckSquare,
  CalendarDays,
  Wallet,
  ArrowUpRight,
  ArrowDownRight,
  Clock,
} from 'lucide-react';

const stats = [
  {
    label: 'Tổng thu nhập',
    value: '₫12,450,000',
    change: '+8.2%',
    trend: 'up',
    icon: Wallet,
    color: 'bg-primary-container',
    textColor: 'text-on-primary-container',
  },
  {
    label: 'Nhiệm vụ hoàn thành',
    value: '24 / 31',
    change: '+3 hôm nay',
    trend: 'up',
    icon: CheckSquare,
    color: 'bg-surface-container',
    textColor: 'text-on-surface',
  },
  {
    label: 'Sự kiện tuần này',
    value: '7',
    change: '2 sắp tới',
    trend: 'neutral',
    icon: CalendarDays,
    color: 'bg-surface-container',
    textColor: 'text-on-surface',
  },
  {
    label: 'Chi tiêu tháng',
    value: '₫4,320,000',
    change: '-12% vs tháng trước',
    trend: 'down',
    icon: TrendingUp,
    color: 'bg-surface-container',
    textColor: 'text-on-surface',
  },
];

const recentTasks = [
  { title: 'Hoàn thiện báo cáo Q3', due: 'Hôm nay', priority: 'high', done: false },
  { title: 'Họp team lúc 14:00', due: 'Hôm nay', priority: 'medium', done: true },
  { title: 'Review code PR #42', due: 'Ngày mai', priority: 'low', done: false },
  { title: 'Thanh toán hóa đơn điện', due: '15/08', priority: 'medium', done: false },
  { title: 'Đặt lịch khám sức khỏe', due: '20/08', priority: 'low', done: false },
];

const recentTransactions = [
  { label: 'Siêu thị Go!', amount: '-₫320,000', date: 'Hôm nay', type: 'expense' },
  { label: 'Lương tháng 8', amount: '+₫12,000,000', date: 'Hôm qua', type: 'income' },
  { label: 'Cà phê Highlands', amount: '-₫75,000', date: '11/08', type: 'expense' },
  { label: 'Freelance project', amount: '+₫450,000', date: '10/08', type: 'income' },
];

const priorityColors: Record<string, string> = {
  high: 'bg-red-50 text-red-600',
  medium: 'bg-amber-50 text-amber-600',
  low: 'bg-lime-50 text-lime-700',
};

const priorityLabels: Record<string, string> = {
  high: 'Cao',
  medium: 'Trung bình',
  low: 'Thấp',
};

export default function DashboardPage() {
  return (
    <div className="space-y-8">
      {/* Greeting */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-3xl font-bold text-on-surface tracking-tight">
            Xin chào, <span className="text-primary">Khải</span> 👋
          </h1>
          <p className="text-on-surface-variant mt-1 text-sm">Thứ Tư, 13 tháng 8, 2026</p>
        </div>
        <div className="flex items-center gap-2 bg-surface-container-low rounded-xl px-4 py-2 text-sm text-on-surface-variant">
          <Clock className="w-4 h-4 text-primary" />
          <span className="font-mono font-medium">13:51</span>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <div
              key={stat.label}
              className="bg-surface-container-lowest rounded-2xl p-5 border border-outline-variant/50 shadow-sm hover:shadow-md transition-all duration-200 hover:-translate-y-0.5"
            >
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs text-on-surface-variant font-medium">{stat.label}</span>
                <span className={`p-2 rounded-xl ${stat.color}`}>
                  <Icon className={`w-4 h-4 ${stat.textColor}`} />
                </span>
              </div>
              <div className="text-2xl font-bold text-on-surface tracking-tight">{stat.value}</div>
              <div className="flex items-center gap-1 mt-1">
                {stat.trend === 'up' && <ArrowUpRight className="w-3 h-3 text-green-500" />}
                {stat.trend === 'down' && <ArrowDownRight className="w-3 h-3 text-red-500" />}
                <span
                  className={`text-xs font-medium ${
                    stat.trend === 'up'
                      ? 'text-green-600'
                      : stat.trend === 'down'
                      ? 'text-red-500'
                      : 'text-on-surface-variant'
                  }`}
                >
                  {stat.change}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Main Content */}
      <div className="grid grid-cols-1 xl:grid-cols-5 gap-6">
        {/* Recent Tasks */}
        <div className="xl:col-span-3 bg-surface-container-lowest rounded-2xl border border-outline-variant/50 shadow-sm overflow-hidden">
          <div className="flex items-center justify-between px-6 py-4 border-b border-outline-variant/30">
            <div className="flex items-center gap-2">
              <CheckSquare className="w-4 h-4 text-primary" />
              <h2 className="font-semibold text-on-surface text-sm">Nhiệm vụ gần đây</h2>
            </div>
            <a href="/tasks" className="text-xs text-primary font-medium hover:underline">
              Xem tất cả →
            </a>
          </div>
          <ul className="divide-y divide-outline-variant/20">
            {recentTasks.map((task) => (
              <li
                key={task.title}
                className="flex items-center gap-4 px-6 py-3.5 hover:bg-surface-container-low/50 transition-colors"
              >
                <span
                  className={`w-4 h-4 rounded-full border-2 flex-shrink-0 flex items-center justify-center transition-colors ${
                    task.done
                      ? 'bg-primary-container border-primary-container'
                      : 'border-outline-variant'
                  }`}
                >
                  {task.done && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                </span>
                <span
                  className={`flex-1 text-sm ${
                    task.done ? 'line-through text-on-surface-variant' : 'text-on-surface'
                  }`}
                >
                  {task.title}
                </span>
                <span
                  className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${priorityColors[task.priority]}`}
                >
                  {priorityLabels[task.priority]}
                </span>
                <span className="text-xs text-on-surface-variant font-mono">{task.due}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Recent Transactions */}
        <div className="xl:col-span-2 bg-surface-container-lowest rounded-2xl border border-outline-variant/50 shadow-sm overflow-hidden">
          <div className="flex items-center justify-between px-6 py-4 border-b border-outline-variant/30">
            <div className="flex items-center gap-2">
              <Wallet className="w-4 h-4 text-primary" />
              <h2 className="font-semibold text-on-surface text-sm">Giao dịch gần đây</h2>
            </div>
            <a href="/finance" className="text-xs text-primary font-medium hover:underline">
              Xem tất cả →
            </a>
          </div>
          <ul className="divide-y divide-outline-variant/20">
            {recentTransactions.map((tx) => (
              <li
                key={tx.label}
                className="flex items-center justify-between px-6 py-3.5 hover:bg-surface-container-low/50 transition-colors"
              >
                <div>
                  <div className="text-sm font-medium text-on-surface">{tx.label}</div>
                  <div className="text-xs text-on-surface-variant mt-0.5">{tx.date}</div>
                </div>
                <span
                  className={`text-sm font-mono font-semibold ${
                    tx.type === 'income' ? 'text-green-600' : 'text-red-500'
                  }`}
                >
                  {tx.amount}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}