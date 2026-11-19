"use client";

import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import dayjs, { Dayjs } from "dayjs";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock3,
  CircleAlert,
  CheckCircle2,
  CircleDashed,
} from "lucide-react";
import { Button, Empty, Skeleton, Tag } from "antd";
import { apiService } from "@/lib/api";
import { useAuth } from "@/components/provider/AuthProvider";

type Job = {
  id: string;
  name: string;
  code: string;
  description?: string;
  status: "pending" | "in_progress" | "completed" | "cancelled";
  priority: "low" | "medium" | "high" | "urgent";
  start_time: string;
  end_time: string;
  alert_enable: boolean;
};
const statusLabels: Record<Job["status"], string> = {
  pending: "Chờ xử lý",
  in_progress: "Đang làm",
  completed: "Hoàn thành",
  cancelled: "Đã hủy",
};
const priorityLabels: Record<Job["priority"], string> = {
  low: "Thấp",
  medium: "Trung bình",
  high: "Cao",
  urgent: "Khẩn cấp",
};
const statusIcons = {
  pending: CircleDashed,
  in_progress: Clock3,
  completed: CheckCircle2,
  cancelled: CircleAlert,
};
const weekDays = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];

function overlapsDate(job: Job, date: Dayjs) {
  const day = date.startOf("day");
  return (
    !dayjs(job.end_time).isBefore(day) &&
    !dayjs(job.start_time).isAfter(date.endOf("day"))
  );
}

export default function CalendarPage() {
  const { token } = useAuth();
  const [month, setMonth] = useState(dayjs());
  const [selectedDate, setSelectedDate] = useState(dayjs());
  const { data, isLoading, isError } = useQuery({
    queryKey: ["jobs", "calendar", token],
    queryFn: () => apiService.getAllJobs(token!, { page: 1, limit: 100 }),
    enabled: !!token,
  });
  const jobs: Job[] = data?.data?.items || data?.items || [];
  const cells = useMemo(() => {
    const first = month.startOf("month").startOf("week");
    const last = month.endOf("month").endOf("week");
    return Array.from({ length: last.diff(first, "day") + 1 }, (_, i) =>
      first.add(i, "day"),
    );
  }, [month]);
  const selectedJobs = jobs
    .filter((job) => overlapsDate(job, selectedDate))
    .sort((a, b) => a.start_time.localeCompare(b.start_time));
  const jobsOn = (date: Dayjs) => jobs.filter((job) => overlapsDate(job, date));
  const goMonth = (amount: number) => {
    const next = month.add(amount, "month");
    setMonth(next);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <h1 className="text-xl font-bold text-on-surface tracking-tight flex items-center gap-2">
            <CalendarDays className="w-5 h-5 text-primary" /> Lịch công việc
          </h1>
          <p className="text-on-surface-variant text-xs mt-0.5">
            Chọn một ngày để xem các công việc trong ngày đó
          </p>
        </div>
        <div className="text-xs text-on-surface-variant font-medium">
          {jobs.length} công việc của bạn
        </div>
      </div>
      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1.45fr)_minmax(300px,.75fr)] gap-4 items-start">
        <section className="bg-surface-container-lowest rounded-xl border border-outline-variant/50 shadow-sm p-3 sm:p-4">
          <div className="flex items-center justify-between mb-3">
            <Button
              type="text"
              aria-label="Tháng trước"
              onClick={() => goMonth(-1)}
              className="p-1.5 rounded-lg hover:bg-surface-container-low transition-colors"
              icon={<ChevronLeft className="w-4 h-4 text-on-surface-variant" />}
            />
            <h2 className="font-semibold text-sm sm:text-base text-on-surface">
              Tháng {month.format("MM")} năm {month.format("YYYY")}
            </h2>
            <Button
              type="text"
              aria-label="Tháng sau"
              onClick={() => goMonth(1)}
              className="p-1.5 rounded-lg hover:bg-surface-container-low transition-colors"
              icon={<ChevronRight className="w-4 h-4 text-on-surface-variant" />}
            />
          </div>
          <div className="grid grid-cols-7 mb-1.5">
            {weekDays.map((day) => (
              <div
                key={day}
                className="text-center text-[11px] font-medium text-on-surface-variant py-1"
              >
                {day}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
            {cells.map((date) =>
              (() => {
                  const dayJobs = jobsOn(date);
                  const selected = date.isSame(selectedDate, "day");
                  const today = date.isSame(dayjs(), "day");
                  const currentMonth = date.month() === month.month() && date.year() === month.year();
                  return (
                    <Button
                      type="text"
                      key={date.format("YYYY-MM-DD")}
                      onClick={() => { setSelectedDate(date); if (!currentMonth) setMonth(date.startOf("month")); }}
                      block
                      style={{ padding: 0 }}
                      className={`relative min-h-[50px] sm:min-h-[64px] rounded-lg p-1 sm:p-1.5 text-left transition-all border ${selected ? "bg-primary-fixed border-primary shadow-sm" : "bg-surface-container-lowest border-outline-variant/60 hover:bg-surface-container-low hover:border-outline-variant"} ${!currentMonth ? "opacity-40" : ""}`}
                    >
                      {dayJobs.length > 0 && (
                        <span className="absolute right-1 top-1 w-5 h-5 rounded-full bg-amber-500 text-white flex items-center justify-center text-[9px] leading-none font-bold shadow-sm">
                          {dayJobs.length}
                        </span>
                      )}
                      <div className="flex w-full justify-center">
                        <div
                          className={`flex shrink-0 aspect-square items-center justify-center w-5 h-5 sm:w-6 sm:h-6 rounded-full text-xs ${today ? "bg-primary text-white font-bold" : selected ? "text-on-primary-fixed font-semibold" : "text-on-surface"}`}
                        >
                          {date.date()}
                        </div>
                      </div>
                    </Button>
                  );
              })(),
            )}
          </div>
        </section>
        <section className="bg-surface-container-lowest rounded-xl border border-outline-variant/50 shadow-sm overflow-hidden">
          <div className="px-4 py-3 border-b border-outline-variant/30 bg-surface-container-low/40">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[11px] text-on-surface-variant">
                  Công việc ngày
                </p>
                <h2 className="text-base font-bold text-on-surface mt-0.5">
                  {selectedDate.format("DD/MM/YYYY")}
                </h2>
              </div>
              <span className="rounded-full bg-primary-fixed text-on-primary-fixed px-2 py-0.5 text-xs font-semibold">
                {selectedJobs.length}
              </span>
            </div>
          </div>
          {isLoading ? (
            <div className="p-4 space-y-3">
              <Skeleton active paragraph={{ rows: 2 }} />
              <Skeleton active paragraph={{ rows: 2 }} />
            </div>
          ) : isError ? (
            <div className="p-6 text-center text-xs text-error">
              Không thể tải danh sách công việc.
            </div>
          ) : selectedJobs.length === 0 ? (
            <div className="p-8">
              <Empty
                image={Empty.PRESENTED_IMAGE_SIMPLE}
                description={<span className="text-xs">Không có công việc trong ngày này</span>}
              />
            </div>
          ) : (
            <div className="divide-y divide-outline-variant/20">
              {selectedJobs.map((job) => {
                const Icon = statusIcons[job.status];
                return (
                  <article
                    key={job.id}
                    className="p-3.5 hover:bg-surface-container-low/40 transition-colors"
                  >
                    <div className="flex items-start gap-2.5">
                      <Icon
                        className={`w-4 h-4 mt-0.5 shrink-0 ${job.status === "completed" ? "text-green-500" : job.status === "cancelled" ? "text-rose-500" : "text-primary"}`}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex gap-2 items-start justify-between">
                          <h3
                            className={`font-semibold text-xs sm:text-sm text-on-surface ${job.status === "completed" ? "line-through text-on-surface-variant" : ""}`}
                          >
                            {job.name}
                          </h3>
                          <Tag
                            className="m-0 shrink-0 text-[10px] leading-4 px-1.5 py-0"
                            color={
                              job.priority === "urgent" ||
                              job.priority === "high"
                                ? "red"
                                : job.priority === "medium"
                                  ? "gold"
                                  : "green"
                            }
                          >
                            {priorityLabels[job.priority]}
                          </Tag>
                        </div>
                        {job.description && (
                          <p className="text-xs text-on-surface-variant mt-0.5 line-clamp-2">
                            {job.description}
                          </p>
                        )}
                        <div className="flex flex-wrap gap-x-2.5 gap-y-0.5 mt-2 text-[11px] text-on-surface-variant">
                          <span className="flex items-center gap-1">
                            <Clock3 className="w-3 h-3" />
                            {dayjs(job.start_time).format("HH:mm")} –{" "}
                            {dayjs(job.end_time).format("HH:mm")}
                          </span>
                          <span>•</span>
                          <span>{statusLabels[job.status]}</span>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
