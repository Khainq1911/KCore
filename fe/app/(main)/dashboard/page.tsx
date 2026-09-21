'use client';

import React, { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import {
  Wallet,
  ShoppingBag,
  CheckSquare,
  CalendarDays,
  TrendingUp,
  TrendingDown,
  ArrowRight,
  RefreshCw,
  Clock,
  CheckCircle2,
  SlidersHorizontal,
  Video,
  Users,
  HeartPulse,
  Sparkles,
  Check,
  AlertCircle,
  Briefcase,
  Utensils,
  Receipt,
  Car,
  Home,
} from 'lucide-react';
import { useAuth } from '@/components/provider/AuthProvider';
import { apiService } from '@/lib/api';

interface DashboardTransaction {
  id: string;
  name: string;
  type: 'income' | 'expense' | string;
  amount: number;
  currency: string;
  transaction_date: string;
  category?: { name?: string } | null;
}

interface DashboardJob {
  id: string;
  name: string;
  description?: string;
  status: string;
  priority: 'low' | 'medium' | 'high' | 'urgent' | string;
  start_time: string;
  end_time: string;
}

interface DashboardData {
  period?: { from: string; to: string };
  summary: {
    income: number;
    expense: number;
    balance: number;
    income_change_percent: number;
    expense_change_percent: number;
    completed_jobs: number;
    total_jobs: number;
    upcoming_jobs: number;
  };
  spending_trend: Array<{ label: string; from: string; to: string; income: number; expense: number }>;
  budget_overview: Array<{
    id: string;
    name: string;
    amount_limit: number;
    spent_amount: number;
    remaining_amount: number;
    usage_percent: number;
    currency: string;
  }>;
  recent_transactions: DashboardTransaction[];
  upcoming_jobs: DashboardJob[];
}

interface TaskItem {
  id: string;
  title: string;
  due: string;
  priority: 'high' | 'medium' | 'low';
  done: boolean;
  tagText: string;
}

interface TransactionItem {
  id: string;
  label: string;
  category: string;
  time: string;
  amount: number;
  source: string;
  type: 'expense' | 'income';
  icon: React.ElementType;
  iconBg: string;
  iconColor: string;
}

interface UpcomingEvent {
  id: string;
  time: string;
  title: string;
  location: string;
  tag: string;
  tagColor: string;
}

export default function DashboardPage() {
  const { user, token } = useAuth();
  const userName = user?.name || user?.full_name || 'Khải';

  // Live Time state
  const [currentTime, setCurrentTime] = useState<string>('');
  const [currentDate, setCurrentDate] = useState<string>('');
  const [isRefreshing, setIsRefreshing] = useState(false);

  const dashboardQuery = useQuery({
    queryKey: ['dashboard', token],
    queryFn: () => apiService.getDashboard(token!, { recent_limit: 5, upcoming_limit: 5 }),
    enabled: !!token,
    staleTime: 60 * 1000,
  });
  const dashboardData = dashboardQuery.data?.data as DashboardData | undefined;

  // Tasks State
  const [tasks, setTasks] = useState<TaskItem[]>([
    {
      id: '1',
      title: 'Hoàn thiện báo cáo Q3',
      due: 'Hạn: Hôm nay',
      priority: 'high',
      done: false,
      tagText: 'Cao',
    },
    {
      id: '2',
      title: 'Họp team lúc 14:00',
      due: 'Hạn: Hôm nay (Phòng họp A)',
      priority: 'medium',
      done: false,
      tagText: 'Trung bình',
    },
    {
      id: '3',
      title: 'Review code PR #42',
      due: 'Hạn: Ngày mai',
      priority: 'low',
      done: false,
      tagText: 'Thấp',
    },
    {
      id: '4',
      title: 'Thanh toán hóa đơn điện',
      due: 'Hạn: 15/08',
      priority: 'medium',
      done: false,
      tagText: 'Trung bình',
    },
    {
      id: '5',
      title: 'Chuẩn bị tài liệu thuyết trình',
      due: 'Hạn: Hôm qua',
      priority: 'low',
      done: true,
      tagText: 'Đã xong',
    },
  ]);

  // Transactions State
  const [transactions, setTransactions] = useState<TransactionItem[]>([
    {
      id: 'tx-1',
      label: 'Siêu thị Go!',
      category: 'Mua sắm & Tiêu dùng',
      time: 'Hôm nay, 10:15',
      amount: -320000,
      source: 'Ví MoMo',
      type: 'expense',
      icon: ShoppingBag,
      iconBg: 'bg-rose-50',
      iconColor: 'text-rose-600',
    },
    {
      id: 'tx-2',
      label: 'Lương tháng 8',
      category: 'Thu nhập chính',
      time: 'Hôm qua, 08:30',
      amount: 12000000,
      source: 'Vietcombank',
      type: 'income',
      icon: Wallet,
      iconBg: 'bg-emerald-50',
      iconColor: 'text-emerald-600',
    },
    {
      id: 'tx-3',
      label: 'Cà phê Highlands',
      category: 'Ăn uống & Giải trí',
      time: '11/08, 15:20',
      amount: -75000,
      source: 'Techcombank',
      type: 'expense',
      icon: Utensils,
      iconBg: 'bg-amber-50',
      iconColor: 'text-amber-600',
    },
    {
      id: 'tx-4',
      label: 'Freelance project',
      category: 'Thu nhập phụ',
      time: '10/08, 19:00',
      amount: 450000,
      source: 'Chuyển khoản',
      type: 'income',
      icon: Briefcase,
      iconBg: 'bg-[#F4F9EB]',
      iconColor: 'text-primary',
    },
  ]);

  // Upcoming events
  const [events, setEvents] = useState<UpcomingEvent[]>([
    {
      id: 'ev-1',
      time: '14:00',
      title: 'Họp team định kỳ',
      location: 'Phòng họp A / Google Meet',
      tag: 'Công việc',
      tagColor: 'bg-blue-50 text-blue-700 border-blue-200/50',
    },
    {
      id: 'ev-2',
      time: '16:30',
      title: 'Review kế hoạch quý',
      location: 'Ban điều hành',
      tag: 'Chiến lược',
      tagColor: 'bg-purple-50 text-purple-700 border-purple-200/50',
    },
    {
      id: 'ev-3',
      time: 'Ngày mai',
      title: 'Đặt lịch khám sức khỏe',
      location: 'Bệnh viện Vinmec',
      tag: 'Cá nhân',
      tagColor: 'bg-emerald-50 text-emerald-800 border-emerald-200/50',
    },
  ]);

  // Active bar chart hover
  const [hoveredBar, setHoveredBar] = useState<number | null>(null);

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      const hours = now.getHours().toString().padStart(2, '0');
      const minutes = now.getMinutes().toString().padStart(2, '0');
      const period = now.getHours() >= 12 ? 'CH' : 'SA';
      setCurrentTime(`${hours}:${minutes} ${period}`);

      const daysOfWeek = [
        'Chủ Nhật',
        'Thứ Hai',
        'Thứ Ba',
        'Thứ Tư',
        'Thứ Năm',
        'Thứ Sáu',
        'Thứ Bảy',
      ];
      const dayName = daysOfWeek[now.getDay()];
      const day = now.getDate();
      const month = now.getMonth() + 1;
      const year = now.getFullYear();
      setCurrentDate(`${dayName}, ${day} tháng ${month}, ${year}`);
    };

    updateTime();
    const timer = setInterval(updateTime, 1000 * 60);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!dashboardData) return;

    const priorityLabel = (priority: DashboardJob['priority']) => {
      if (priority === 'urgent' || priority === 'high') return 'Cao';
      if (priority === 'medium') return 'Trung bình';
      return 'Thấp';
    };
    const taskPriority = (priority: DashboardJob['priority']): TaskItem['priority'] => {
      if (priority === 'low' || priority === 'medium' || priority === 'high') return priority;
      return 'high';
    };

    setTasks(
      dashboardData.upcoming_jobs.map((job) => ({
        id: job.id,
        title: job.name,
        due: `Hạn: ${new Date(job.end_time).toLocaleDateString('vi-VN')}`,
        priority: taskPriority(job.priority),
        done: job.status === 'completed',
        tagText: job.status === 'completed' ? 'Đã xong' : priorityLabel(job.priority),
      }))
    );

    setTransactions(
      dashboardData.recent_transactions.map((transaction): TransactionItem => {
        const isIncome = transaction.type === 'income' || transaction.type === 'refund';
        return {
          id: transaction.id,
          label: transaction.name,
          category: transaction.category?.name || 'Chưa phân loại',
          time: new Date(transaction.transaction_date).toLocaleDateString('vi-VN'),
          amount: isIncome ? transaction.amount : -transaction.amount,
          source: 'Tài khoản cá nhân',
          type: isIncome ? 'income' : 'expense',
          icon: isIncome ? Wallet : ShoppingBag,
          iconBg: isIncome ? 'bg-emerald-50' : 'bg-rose-50',
          iconColor: isIncome ? 'text-emerald-600' : 'text-rose-600',
        };
      })
    );

    setEvents(
      dashboardData.upcoming_jobs.map((job) => ({
        id: job.id,
        time: new Date(job.start_time).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
        title: job.name,
        location: job.description || 'Công việc cá nhân',
        tag: job.priority === 'urgent' || job.priority === 'high' ? 'Ưu tiên cao' : 'Công việc',
        tagColor: job.priority === 'urgent' || job.priority === 'high'
          ? 'bg-rose-50 text-rose-700 border-rose-200/50'
          : 'bg-blue-50 text-blue-700 border-blue-200/50',
      }))
    );
  }, [dashboardData]);

  const handleRefresh = () => {
    setIsRefreshing(true);
    dashboardQuery.refetch().finally(() => {
      setIsRefreshing(false);
    });
  };

  const toggleTask = (id: string) => {
    setTasks((prev) =>
      prev.map((t) => {
        if (t.id === id) {
          const nextDone = !t.done;
          return {
            ...t,
            done: nextDone,
            tagText: nextDone ? 'Đã xong' : t.priority === 'high' ? 'Cao' : t.priority === 'medium' ? 'Trung bình' : 'Thấp',
          };
        }
        return t;
      })
    );
  };

  const formatCurrency = (amount: number) => {
    const isNegative = amount < 0;
    const absVal = Math.abs(amount).toLocaleString('vi-VN');
    return `${isNegative ? '-₫' : '+₫'}${absVal}`;
  };

  const summary = dashboardData?.summary;
  const budgetTotal = dashboardData?.budget_overview.reduce((total, budget) => total + budget.amount_limit, 0) || 0;
  const budgetSpent = dashboardData?.budget_overview.reduce((total, budget) => total + budget.spent_amount, 0) || 0;
  const budgetRemaining = Math.max(budgetTotal - budgetSpent, 0);
  const budgetUsage = budgetTotal > 0 ? Math.min((budgetSpent / budgetTotal) * 100, 100) : 0;
  const maxWeeklyExpense = Math.max(...(dashboardData?.spending_trend.map((item) => item.expense) || [0]), 1);
  const spendingWeeks = (dashboardData?.spending_trend || []).map((item, index, items) => ({
    week: item.label,
    amountText: `${Math.round(item.expense / 1000).toLocaleString('vi-VN')}k`,
    amountFull: `₫${item.expense.toLocaleString('vi-VN')}`,
    heightPercent: Math.max((item.expense / maxWeeklyExpense) * 100, item.expense > 0 ? 8 : 0),
    isPeak: item.expense === maxWeeklyExpense,
    isCurrent: index === items.length - 1,
  }));

  return (
    <div className="space-y-6 pb-12 animate-in fade-in duration-300">
      {/* ============================================================
          1. HERO HEADER & REAL-TIME STATUS BAR
         ============================================================ */}
      <section className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="font-mono text-xs font-semibold uppercase tracking-wider text-primary">
              Không gian tổng quan
            </span>
            <span className="text-outline-variant">•</span>
            <span className="text-xs text-on-surface-variant font-medium">
              {currentDate || 'Thứ Năm, 15 tháng 8, 2024'}
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-on-surface flex items-center gap-2">
            Xin chào, {userName}{' '}
            <span className="inline-block animate-bounce origin-bottom-right select-none">👋</span>
          </h1>
          <p className="text-sm text-on-surface-variant mt-1">
            Đây là tổng quan về cuộc sống, dòng tiền và công việc của bạn hôm nay.
          </p>
        </div>

        {/* Live Status Badge */}
        <div className="flex items-center gap-3 self-start md:self-auto bg-surface-container-lowest border border-outline-variant/60 px-4 py-2 rounded-2xl shadow-xs">
          <span className="relative flex h-2.5 w-2.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-primary"></span>
          </span>
          <span className="font-mono text-xs font-medium text-on-surface">
            {currentTime || '09:42 SA'} • {dashboardQuery.isLoading ? 'Đang tải' : dashboardQuery.isError ? 'Lỗi đồng bộ' : 'Đã đồng bộ'}
          </span>
          <button
            onClick={handleRefresh}
            className="text-on-surface-variant hover:text-primary transition-colors p-1 rounded-lg hover:bg-surface-container active:scale-95"
            title="Làm mới dữ liệu"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-primary' : ''}`} />
          </button>
        </div>
      </section>

      {/* ============================================================
          2. SUMMARY METRIC KPI CARDS (4-Column Grid)
         ============================================================ */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        {/* Card 1: Tổng thu nhập */}
        <div className="bg-surface-container-lowest border border-outline-variant/60 rounded-2xl p-5 sm:p-6 shadow-xs hover:shadow-md transition-all duration-200 hover:-translate-y-0.5 flex flex-col justify-between group">
          <div className="flex items-start justify-between">
            <span className="text-sm font-medium text-on-surface-variant">Tổng thu nhập</span>
            <div className="w-10 h-10 rounded-xl bg-[#F4F9EB] text-primary flex items-center justify-center group-hover:scale-110 transition-transform">
              <Wallet className="w-5 h-5 text-primary" />
            </div>
          </div>
          <div className="mt-4">
            <div className="font-mono text-2xl sm:text-[26px] font-bold text-on-surface tracking-tight">
              ₫{(summary?.income || 0).toLocaleString('vi-VN')}
            </div>
            <div className="flex items-center gap-2 mt-2">
              <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-xs font-semibold bg-[#DCFCE7] text-[#16A34A]">
                <TrendingUp className="w-3.5 h-3.5 stroke-[2.5]" />
                {(summary?.income_change_percent || 0) >= 0 ? '+' : ''}{(summary?.income_change_percent || 0).toFixed(1).replace('.', ',')}%
              </span>
              <span className="text-xs text-on-surface-variant">So với tháng trước</span>
            </div>
          </div>
        </div>

        {/* Card 2: Chi tiêu tháng */}
        <div className="bg-surface-container-lowest border border-outline-variant/60 rounded-2xl p-5 sm:p-6 shadow-xs hover:shadow-md transition-all duration-200 hover:-translate-y-0.5 flex flex-col justify-between group">
          <div className="flex items-start justify-between">
            <span className="text-sm font-medium text-on-surface-variant">Chi tiêu tháng</span>
            <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center group-hover:scale-110 transition-transform">
              <ShoppingBag className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4">
            <div className="font-mono text-2xl sm:text-[26px] font-bold text-on-surface tracking-tight">
              ₫{(summary?.expense || 0).toLocaleString('vi-VN')}
            </div>
            <div className="flex items-center gap-2 mt-2">
              <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-xs font-semibold bg-[#DCFCE7] text-[#16A34A]">
                <TrendingDown className="w-3.5 h-3.5 stroke-[2.5]" />
                {(summary?.expense_change_percent || 0) >= 0 ? '+' : ''}{(summary?.expense_change_percent || 0).toFixed(1).replace('.', ',')}%
              </span>
              <span className="text-xs text-on-surface-variant">Tiết kiệm hơn kỳ trước</span>
            </div>
          </div>
        </div>

        {/* Card 3: Nhiệm vụ hoàn thành */}
        <div className="bg-surface-container-lowest border border-outline-variant/60 rounded-2xl p-5 sm:p-6 shadow-xs hover:shadow-md transition-all duration-200 hover:-translate-y-0.5 flex flex-col justify-between group">
          <div className="flex items-start justify-between">
            <span className="text-sm font-medium text-on-surface-variant">Nhiệm vụ hoàn thành</span>
            <div className="w-10 h-10 rounded-xl bg-[#E8F8F0] text-[#006C49] flex items-center justify-center group-hover:scale-110 transition-transform">
              <CheckSquare className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4">
            <div className="flex items-baseline gap-2">
              <span className="font-mono text-2xl sm:text-[26px] font-bold text-on-surface tracking-tight">
                {summary?.completed_jobs || 0}
              </span>
              <span className="font-mono text-sm text-on-surface-variant font-medium">/ {summary?.total_jobs || 0}</span>
            </div>
            <div className="flex items-center gap-2 mt-2">
              <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-xs font-semibold bg-[#DCFCE7] text-[#16A34A]">
                {summary?.completed_jobs || 0} hoàn thành
              </span>
              <span className="text-xs text-on-surface-variant">
                Đạt {summary?.total_jobs ? Math.round((summary.completed_jobs / summary.total_jobs) * 100) : 0}% tiến độ
              </span>
            </div>
          </div>
        </div>

        {/* Card 4: Sự kiện tuần này */}
        <div className="bg-surface-container-lowest border border-outline-variant/60 rounded-2xl p-5 sm:p-6 shadow-xs hover:shadow-md transition-all duration-200 hover:-translate-y-0.5 flex flex-col justify-between group">
          <div className="flex items-start justify-between">
            <span className="text-sm font-medium text-on-surface-variant">Sự kiện tuần này</span>
            <div className="w-10 h-10 rounded-xl bg-[#F0FDF4] text-primary flex items-center justify-center group-hover:scale-110 transition-transform">
              <CalendarDays className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4">
            <div className="font-mono text-2xl sm:text-[26px] font-bold text-on-surface tracking-tight">
              {summary?.total_jobs || 0}
            </div>
            <div className="flex items-center gap-2 mt-2">
              <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-xs font-semibold bg-surface-container text-on-surface-variant border border-outline-variant/50">
                {summary?.upcoming_jobs || 0} sắp tới
              </span>
              <span className="text-xs text-on-surface-variant">Công việc trong kỳ hiện tại</span>
            </div>
          </div>
        </div>
      </section>

      {/* ============================================================
          3. MAIN CONTENT BENTO: TASKS (60%) vs TRANSACTIONS (40%)
         ============================================================ */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Nhiệm vụ gần đây (7 cols) */}
        <div className="lg:col-span-7 bg-surface-container-lowest border border-outline-variant/60 rounded-2xl p-5 sm:p-6 shadow-xs">
          <div className="flex items-center justify-between pb-4 border-b border-surface-container">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-[#F4F9EB] rounded-xl text-primary">
                <CheckSquare className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base sm:text-lg font-bold text-on-surface">Nhiệm vụ gần đây</h2>
                <p className="text-xs text-on-surface-variant">
                  Bạn còn {tasks.filter((t) => !t.done).length} việc cần xử lý trong tuần
                </p>
              </div>
            </div>
            <Link
              href="/tasks"
              className="text-xs font-semibold text-primary hover:text-primary-hover flex items-center gap-1 transition-colors group"
            >
              <span>Xem tất cả</span>
              <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
            </Link>
          </div>

          {/* Task List */}
          <div className="divide-y divide-surface-container mt-2">
            {tasks.map((task) => (
              <div
                key={task.id}
                onClick={() => toggleTask(task.id)}
                className={`py-3.5 flex items-center justify-between gap-3 px-2 rounded-xl transition-all cursor-pointer group ${
                  task.done
                    ? 'opacity-60 hover:bg-surface-container-low/40'
                    : 'hover:bg-surface-container-low'
                }`}
              >
                <div className="flex items-center gap-3 flex-1 min-w-0">
                  <div
                    className={`w-5 h-5 rounded-md border flex items-center justify-center transition-all ${
                      task.done
                        ? 'bg-primary border-primary text-white'
                        : 'border-outline-variant group-hover:border-primary bg-white'
                    }`}
                  >
                    {task.done && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p
                      className={`text-xs sm:text-sm font-medium truncate transition-colors ${
                        task.done
                          ? 'line-through text-on-surface-variant'
                          : 'text-on-surface group-hover:text-primary'
                      }`}
                    >
                      {task.title}
                    </p>
                    <span
                      className={`text-[11px] flex items-center gap-1 mt-0.5 ${
                        task.priority === 'high' && !task.done
                          ? 'text-rose-600 font-medium'
                          : task.priority === 'medium' && !task.done
                          ? 'text-amber-700'
                          : 'text-on-surface-variant'
                      }`}
                    >
                      <Clock className="w-3 h-3" /> {task.due}
                    </span>
                  </div>
                </div>

                {/* Priority Badge */}
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold flex-shrink-0 ${
                    task.done
                      ? 'bg-emerald-100 text-emerald-800'
                      : task.priority === 'high'
                      ? 'bg-red-100 text-red-700'
                      : task.priority === 'medium'
                      ? 'bg-amber-100 text-amber-800'
                      : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  {task.tagText}
                </span>
              </div>
            ))}
          </div>

          {/* Footer Action */}
          <div className="mt-4 pt-3 border-t border-surface-container flex items-center justify-between">
            <span className="text-[11px] text-on-surface-variant">Dữ liệu được đồng bộ từ công việc</span>
            <span className="text-[11px] text-on-surface-variant flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
              Đã lưu tự động
            </span>
          </div>
        </div>

        {/* Right Column: Giao dịch gần đây (5 cols) */}
        <div className="lg:col-span-5 bg-surface-container-lowest border border-outline-variant/60 rounded-2xl p-5 sm:p-6 shadow-xs">
          <div className="flex items-center justify-between pb-4 border-b border-surface-container">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-emerald-50 rounded-xl text-emerald-600">
                <Receipt className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base sm:text-lg font-bold text-on-surface">Giao dịch gần đây</h2>
                <p className="text-xs text-on-surface-variant">Dòng tiền thu chi mới nhất</p>
              </div>
            </div>
            <Link
              href="/finance"
              className="text-xs font-semibold text-primary hover:text-primary-hover flex items-center gap-1 transition-colors group"
            >
              <span>Xem tất cả</span>
              <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
            </Link>
          </div>

          {/* Transaction List */}
          <div className="divide-y divide-surface-container mt-2">
            {transactions.map((tx) => {
              const Icon = tx.icon;
              return (
                <div
                  key={tx.id}
                  className="py-3.5 flex items-center justify-between gap-3 px-2 rounded-xl hover:bg-surface-container-low transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-10 h-10 rounded-full ${tx.iconBg} ${tx.iconColor} flex items-center justify-center flex-shrink-0`}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-semibold text-on-surface truncate">
                        {tx.label}
                      </p>
                      <p className="text-[11px] text-on-surface-variant truncate">
                        {tx.category} • {tx.time}
                      </p>
                    </div>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <span
                      className={`font-mono text-xs sm:text-sm font-bold ${
                        tx.type === 'income' ? 'text-emerald-600' : 'text-rose-600'
                      }`}
                    >
                      {formatCurrency(tx.amount)}
                    </span>
                    <p className="text-[10px] text-on-surface-variant font-mono">{tx.source}</p>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-4 pt-3 border-t border-surface-container text-right">
            <span className="text-[11px] text-on-surface-variant font-medium">
              {transactions.length} giao dịch trong kỳ
            </span>
          </div>
        </div>
      </section>

      {/* ============================================================
          4. LOWER ANALYTICS SECTION (3 Equal Columns Grid)
         ============================================================ */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Card 1: Chi tiêu tháng này (Weekly Bar Chart) */}
        <div className="bg-surface-container-lowest border border-outline-variant/60 rounded-2xl p-5 sm:p-6 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-on-surface">Chi tiêu tháng này</h3>
                <p className="text-xs text-on-surface-variant">Phân bổ chi theo tuần</p>
              </div>
              <span className="px-2 py-0.5 text-xs font-semibold bg-[#F4F9EB] text-primary rounded-full border border-emerald-200/50 font-mono">
                {dashboardData?.period?.from ? new Date(dashboardData.period.from).toLocaleDateString('vi-VN', { month: 'numeric', year: 'numeric' }) : 'Tháng hiện tại'}
              </span>
            </div>

            {/* Interactive Weekly Bar Chart */}
            <div className="mt-6 h-36 flex items-end justify-between gap-3 px-2 pt-4">
              {spendingWeeks.map((item, idx) => (
                <div
                  key={item.week}
                  className="flex-1 flex flex-col items-center gap-2 group relative cursor-pointer"
                  onMouseEnter={() => setHoveredBar(idx)}
                  onMouseLeave={() => setHoveredBar(null)}
                >
                  <div
                    className={`text-[10px] font-mono font-semibold transition-colors ${
                      item.isPeak
                        ? 'text-primary font-bold'
                        : 'text-on-surface-variant group-hover:text-on-surface'
                    }`}
                  >
                    {item.amountText}
                  </div>

                  {/* Peak Badge */}
                  {item.isPeak && (
                    <span className="text-[9px] font-bold text-primary bg-[#F4F9EB] px-1 rounded border border-[#DFE7DB] uppercase tracking-wide">
                      Đỉnh
                    </span>
                  )}

                  {/* Hover Tooltip */}
                  {hoveredBar === idx && (
                    <div className="absolute -top-7 left-1/2 -translate-x-1/2 bg-on-surface text-white text-[10px] font-mono py-0.5 px-2 rounded-md shadow-md pointer-events-none whitespace-nowrap z-20 animate-in fade-in zoom-in-95 duration-150">
                      {item.amountFull}
                    </div>
                  )}

                  {/* Bar */}
                  <div
                    className={`w-full rounded-t-lg transition-all duration-300 ${
                      item.isPeak
                        ? 'bg-primary hover:bg-primary-hover shadow-xs'
                        : item.isCurrent
                        ? 'bg-surface-container hover:bg-emerald-100 border-2 border-dashed border-primary/40'
                        : 'bg-[#EAEFE7] hover:bg-emerald-200'
                    }`}
                    style={{ height: `${item.heightPercent}px` }}
                  ></div>

                  <span
                    className={`text-[11px] font-medium ${
                      item.isPeak ? 'font-bold text-primary' : 'text-on-surface-variant'
                    }`}
                  >
                    {item.week}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-surface-container flex items-center justify-between text-xs text-on-surface-variant">
            <span className="flex items-center gap-1 font-mono">
              <Sparkles className="w-3.5 h-3.5 text-primary" />
              TB: ₫{dashboardData?.spending_trend.length
                ? Math.round((dashboardData.spending_trend.reduce((sum, item) => sum + item.expense, 0) / dashboardData.spending_trend.length)).toLocaleString('vi-VN')
                : '0'} / tuần
            </span>
            <span className="text-emerald-700 font-semibold">Dữ liệu thực tế</span>
          </div>
        </div>

        {/* Card 2: Ngân sách (Master Sleek Progress + Categories) */}
        <div className="bg-surface-container-lowest border border-outline-variant/60 rounded-2xl p-5 sm:p-6 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-on-surface">Ngân sách</h3>
                <p className="text-xs text-on-surface-variant">Hạn mức chi tiêu tổng thể</p>
              </div>
              <Link
                href="/budget"
                className="text-on-surface-variant hover:text-primary transition-colors p-1 rounded-lg hover:bg-surface-container"
              >
                <SlidersHorizontal className="w-4 h-4" />
              </Link>
            </div>

            {/* Main Progress Display */}
            <div className="mt-4">
              <div className="flex items-baseline justify-between mb-1.5 font-mono">
                <span className="text-lg font-bold text-on-surface">₫{budgetSpent.toLocaleString('vi-VN')}</span>
                <span className="text-xs text-on-surface-variant">Mục tiêu: ₫{budgetTotal.toLocaleString('vi-VN')}</span>
              </div>

              {/* Master Sleek Gradient Bar */}
              <div className="w-full h-3 bg-surface-container rounded-full overflow-hidden p-0.5 border border-outline-variant/40">
                <div
                  className="h-full bg-gradient-to-r from-primary to-emerald-500 rounded-full transition-all duration-500"
                  style={{ width: `${budgetUsage}%` }}
                ></div>
              </div>

              <div className="flex items-center justify-between mt-2 text-xs font-mono">
                <span className="font-semibold text-primary">Đã chi {Math.round(budgetUsage)}%</span>
                <span className="text-on-surface-variant font-medium">Còn lại: ₫{budgetRemaining.toLocaleString('vi-VN')} ({Math.max(100 - Math.round(budgetUsage), 0)}%)</span>
              </div>
            </div>

            {/* Sub Category Mini Progress Bars */}
            <div className="mt-4 space-y-2.5">
              {(dashboardData?.budget_overview || []).slice(0, 3).map((budget, index) => {
                const colors = ['bg-rose-500', 'bg-amber-500', 'bg-emerald-500'];
                const textColors = ['text-rose-600', 'text-amber-600', 'text-emerald-600'];
                return (
                  <div key={budget.id}>
                    <div className="flex justify-between text-[11px] font-medium mb-1">
                      <span className="text-on-surface truncate">{budget.name}</span>
                      <span className={`${textColors[index]} font-semibold font-mono`}>{Math.round(budget.usage_percent)}%</span>
                    </div>
                    <div className="w-full h-1.5 bg-surface-container rounded-full overflow-hidden">
                      <div className={`h-full ${colors[index]} rounded-full`} style={{ width: `${Math.min(budget.usage_percent, 100)}%` }}></div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-surface-container text-center">
            <span className="text-xs text-on-surface-variant">
              {budgetTotal > 0 ? `Còn lại: ₫${budgetRemaining.toLocaleString('vi-VN')}` : 'Chưa có ngân sách trong kỳ'}
            </span>
          </div>
        </div>

        {/* Card 3: Lịch sắp tới (Upcoming Events) */}
        <div className="bg-surface-container-lowest border border-outline-variant/60 rounded-2xl p-5 sm:p-6 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-2 border-b border-surface-container">
              <div>
                <h3 className="text-base font-bold text-on-surface">Lịch sắp tới</h3>
                <p className="text-xs text-on-surface-variant">Lịch trình &amp; cuộc hẹn cá nhân</p>
              </div>
              <Link
                href="/calendar"
                className="text-xs font-semibold text-primary hover:text-primary-hover transition-colors"
              >
                + Thêm
              </Link>
            </div>

            {/* Events List */}
            <div className="mt-3 space-y-2.5">
              {events.map((ev) => (
                <div
                  key={ev.id}
                  className="p-2.5 rounded-xl border border-outline-variant/50 bg-white hover:border-primary/40 hover:bg-[#F9FAF7] transition-all group cursor-pointer"
                >
                  <div className="flex items-start gap-3">
                    <div className="px-2 py-1 bg-[#F4F9EB] text-primary font-mono font-bold text-xs rounded-lg text-center leading-tight">
                      {ev.time}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs sm:text-sm font-semibold text-on-surface truncate group-hover:text-primary transition-colors">
                        {ev.title}
                      </p>
                      <p className="text-[11px] text-on-surface-variant flex items-center gap-1 truncate mt-0.5">
                        {ev.id === 'ev-1' && <Video className="w-3 h-3 flex-shrink-0" />}
                        {ev.id === 'ev-2' && <Users className="w-3 h-3 flex-shrink-0" />}
                        {ev.id === 'ev-3' && <HeartPulse className="w-3 h-3 flex-shrink-0" />}
                        <span className="truncate">{ev.location}</span>
                      </p>
                    </div>
                    <span
                      className={`px-2 py-0.5 text-[10px] font-semibold rounded-full border ${ev.tagColor} flex-shrink-0`}
                    >
                      {ev.tag}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

        </div>
      </section>
    </div>
  );
}
