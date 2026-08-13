import { CalendarDays, ChevronLeft, ChevronRight, Plus } from 'lucide-react';

const events = [
  { id: 1, title: 'Họp team', time: '09:00', date: '2026-08-13', color: 'bg-blue-100 border-blue-300 text-blue-700' },
  { id: 2, title: 'Khám sức khỏe', time: '14:00', date: '2026-08-15', color: 'bg-emerald-100 border-emerald-300 text-emerald-700' },
  { id: 3, title: 'Sinh nhật Mẹ', time: '18:00', date: '2026-08-17', color: 'bg-pink-100 border-pink-300 text-pink-700' },
  { id: 4, title: 'Review dự án Q3', time: '10:00', date: '2026-08-20', color: 'bg-amber-100 border-amber-300 text-amber-700' },
  { id: 5, title: 'Đi du lịch Đà Lạt', time: '07:00', date: '2026-08-22', color: 'bg-lime-100 border-lime-300 text-lime-700' },
  { id: 6, title: 'Học khóa Rust', time: '20:00', date: '2026-08-25', color: 'bg-purple-100 border-purple-300 text-purple-700' },
];

const weekDays = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];

const getDaysInMonth = (year: number, month: number) => new Date(year, month + 1, 0).getDate();
const getFirstDayOfMonth = (year: number, month: number) => new Date(year, month, 1).getDay();

export default function CalendarPage() {
  const year = 2026;
  const month = 7; // August (0-indexed)
  const daysInMonth = getDaysInMonth(year, month);
  const firstDay = getFirstDayOfMonth(year, month);
  const today = 13;

  const eventDays = new Set(events.map((e) => parseInt(e.date.split('-')[2])));

  const cells: (number | null)[] = [
    ...Array(firstDay).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];

  const upcomingEvents = events.filter((e) => {
    const day = parseInt(e.date.split('-')[2]);
    return day >= today;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-on-surface tracking-tight flex items-center gap-2">
            <CalendarDays className="w-6 h-6 text-primary" />
            Lịch trình
          </h1>
          <p className="text-on-surface-variant text-sm mt-1">{upcomingEvents.length} sự kiện sắp tới</p>
        </div>
        <button className="flex items-center gap-2 bg-primary-container text-on-primary-container px-4 py-2.5 rounded-xl text-sm font-semibold hover:opacity-90 active:scale-[.98] transition-all">
          <Plus className="w-4 h-4" />
          Thêm sự kiện
        </button>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Calendar */}
        <div className="xl:col-span-2 bg-surface-container-lowest rounded-2xl border border-outline-variant/50 shadow-sm p-6">
          {/* Month Nav */}
          <div className="flex items-center justify-between mb-6">
            <button className="p-2 rounded-xl hover:bg-surface-container-low transition-colors">
              <ChevronLeft className="w-4 h-4 text-on-surface-variant" />
            </button>
            <h2 className="text-base font-semibold text-on-surface">Tháng 8, 2026</h2>
            <button className="p-2 rounded-xl hover:bg-surface-container-low transition-colors">
              <ChevronRight className="w-4 h-4 text-on-surface-variant" />
            </button>
          </div>

          {/* Weekday Headers */}
          <div className="grid grid-cols-7 mb-2">
            {weekDays.map((d) => (
              <div key={d} className="text-center text-xs font-medium text-on-surface-variant py-1">
                {d}
              </div>
            ))}
          </div>

          {/* Days Grid */}
          <div className="grid grid-cols-7 gap-1">
            {cells.map((day, i) => (
              <div
                key={i}
                className={`aspect-square flex flex-col items-center justify-center rounded-xl text-sm transition-colors relative ${
                  day === null
                    ? ''
                    : day === today
                    ? 'bg-primary-container text-on-primary-container font-bold'
                    : 'hover:bg-surface-container-low cursor-pointer text-on-surface'
                }`}
              >
                {day}
                {day && eventDays.has(day) && day !== today && (
                  <span className="absolute bottom-1 w-1 h-1 rounded-full bg-primary-container" />
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Upcoming Events */}
        <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/50 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-outline-variant/30">
            <h2 className="font-semibold text-on-surface text-sm">Sự kiện sắp tới</h2>
          </div>
          <ul className="divide-y divide-outline-variant/20">
            {upcomingEvents.map((ev) => (
              <li key={ev.id} className="flex items-start gap-3 px-5 py-3.5 hover:bg-surface-container-low/50 transition-colors">
                <div className="text-center w-10 flex-shrink-0">
                  <div className="text-lg font-bold text-on-surface leading-none">
                    {ev.date.split('-')[2]}
                  </div>
                  <div className="text-[10px] text-on-surface-variant">Th8</div>
                </div>
                <div className="flex-1 min-w-0">
                  <div className={`inline-block text-xs px-2 py-0.5 rounded-full border font-medium mb-1 ${ev.color}`}>
                    {ev.time}
                  </div>
                  <div className="text-sm font-medium text-on-surface truncate">{ev.title}</div>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
