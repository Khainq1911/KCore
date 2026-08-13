import { CheckSquare, Plus, Filter, Search, Clock, AlertCircle, CheckCircle2 } from 'lucide-react';

const tasks = [
  { id: 1, title: 'Hoàn thiện báo cáo Q3', description: 'Chuẩn bị báo cáo hiệu suất quý 3 cho team', due: '2026-08-13', priority: 'high', status: 'in_progress', category: 'Công việc' },
  { id: 2, title: 'Họp team lúc 14:00', description: 'Sync weekly với toàn bộ team development', due: '2026-08-13', priority: 'medium', status: 'done', category: 'Công việc' },
  { id: 3, title: 'Review code PR #42', description: 'Review pull request từ @minh cho feature auth', due: '2026-08-14', priority: 'low', status: 'todo', category: 'Công việc' },
  { id: 4, title: 'Thanh toán hóa đơn điện', description: 'Thanh toán hóa đơn EVNHCM tháng 7', due: '2026-08-15', priority: 'medium', status: 'todo', category: 'Cá nhân' },
  { id: 5, title: 'Đặt lịch khám sức khỏe', description: 'Kiểm tra sức khỏe định kỳ 6 tháng', due: '2026-08-20', priority: 'low', status: 'todo', category: 'Sức khỏe' },
  { id: 6, title: 'Mua sách lập trình Rust', description: 'Cuốn Programming Rust 2nd Edition', due: '2026-08-18', priority: 'low', status: 'todo', category: 'Học tập' },
  { id: 7, title: 'Tập gym 5 buổi/tuần', description: 'Duy trì lịch tập gym theo kế hoạch', due: '2026-08-31', priority: 'medium', status: 'in_progress', category: 'Sức khỏe' },
];

const priorityConfig: Record<string, { label: string; cls: string }> = {
  high: { label: 'Cao', cls: 'bg-red-50 text-red-600 border border-red-100' },
  medium: { label: 'Trung bình', cls: 'bg-amber-50 text-amber-600 border border-amber-100' },
  low: { label: 'Thấp', cls: 'bg-lime-50 text-lime-700 border border-lime-100' },
};

const statusConfig: Record<string, { label: string; icon: typeof CheckCircle2; cls: string }> = {
  todo: { label: 'Chưa làm', icon: AlertCircle, cls: 'text-on-surface-variant' },
  in_progress: { label: 'Đang làm', icon: Clock, cls: 'text-amber-500' },
  done: { label: 'Hoàn thành', icon: CheckCircle2, cls: 'text-green-500' },
};

export default function TasksPage() {
  const total = tasks.length;
  const done = tasks.filter((t) => t.status === 'done').length;
  const inProgress = tasks.filter((t) => t.status === 'in_progress').length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-on-surface tracking-tight flex items-center gap-2">
            <CheckSquare className="w-6 h-6 text-primary" />
            Công việc
          </h1>
          <p className="text-on-surface-variant text-sm mt-1">
            {done}/{total} nhiệm vụ hoàn thành · {inProgress} đang thực hiện
          </p>
        </div>
        <button className="flex items-center gap-2 bg-primary-container text-on-primary-container px-4 py-2.5 rounded-xl text-sm font-semibold hover:opacity-90 active:scale-[.98] transition-all">
          <Plus className="w-4 h-4" />
          Thêm nhiệm vụ
        </button>
      </div>

      {/* Progress Bar */}
      <div className="bg-surface-container-lowest rounded-2xl p-5 border border-outline-variant/50">
        <div className="flex justify-between text-sm mb-2">
          <span className="text-on-surface-variant">Tiến độ tổng thể</span>
          <span className="font-semibold text-on-surface">{Math.round((done / total) * 100)}%</span>
        </div>
        <div className="h-2.5 bg-surface-container rounded-full overflow-hidden">
          <div
            className="h-full bg-primary-container rounded-full transition-all duration-700"
            style={{ width: `${(done / total) * 100}%` }}
          />
        </div>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-3 flex-wrap">
        <div className="flex-1 min-w-[200px] flex items-center gap-2 bg-surface-container-lowest border border-outline-variant/50 rounded-xl px-4 py-2.5">
          <Search className="w-4 h-4 text-on-surface-variant flex-shrink-0" />
          <input
            type="text"
            placeholder="Tìm kiếm nhiệm vụ..."
            className="bg-transparent text-sm text-on-surface placeholder:text-on-surface-variant outline-none w-full"
          />
        </div>
        <button className="flex items-center gap-2 bg-surface-container-lowest border border-outline-variant/50 rounded-xl px-4 py-2.5 text-sm text-on-surface-variant hover:border-primary-container hover:text-primary transition-colors">
          <Filter className="w-4 h-4" />
          Lọc
        </button>
      </div>

      {/* Task List */}
      <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/50 shadow-sm overflow-hidden">
        <ul className="divide-y divide-outline-variant/20">
          {tasks.map((task) => {
            const pCfg = priorityConfig[task.priority];
            const sCfg = statusConfig[task.status];
            const StatusIcon = sCfg.icon;
            return (
              <li
                key={task.id}
                className="flex items-start gap-4 px-6 py-4 hover:bg-surface-container-low/50 transition-colors group"
              >
                <StatusIcon className={`w-5 h-5 mt-0.5 flex-shrink-0 ${sCfg.cls}`} />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span
                      className={`text-sm font-medium ${
                        task.status === 'done' ? 'line-through text-on-surface-variant' : 'text-on-surface'
                      }`}
                    >
                      {task.title}
                    </span>
                    <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${pCfg.cls}`}>
                      {pCfg.label}
                    </span>
                  </div>
                  <p className="text-xs text-on-surface-variant mt-0.5 truncate">{task.description}</p>
                  <div className="flex items-center gap-3 mt-1.5">
                    <span className="text-[10px] bg-surface-container rounded-full px-2 py-0.5 text-on-surface-variant">
                      {task.category}
                    </span>
                    <span className="text-[10px] text-on-surface-variant font-mono">{task.due}</span>
                  </div>
                </div>
                <span className={`text-xs font-medium ${sCfg.cls} hidden group-hover:block`}>
                  {sCfg.label}
                </span>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
