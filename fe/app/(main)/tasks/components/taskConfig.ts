import type React from "react";
import { CheckCircle2, CircleAlert, CircleDashed, Clock3 } from "lucide-react";
import type { JobPriority, JobStatus } from "./TaskModal";

export const statusMap: Record<
  JobStatus,
  {
    label: string;
    bg: string;
    text: string;
    border: string;
    icon: React.ComponentType<{ className?: string }>;
  }
> = {
  pending: {
    label: "Chờ xử lý",
    bg: "bg-amber-50",
    text: "text-amber-700",
    border: "border-amber-200",
    icon: CircleDashed,
  },
  in_progress: {
    label: "Đang làm",
    bg: "bg-sky-50",
    text: "text-sky-700",
    border: "border-sky-200",
    icon: Clock3,
  },
  completed: {
    label: "Hoàn thành",
    bg: "bg-emerald-50",
    text: "text-emerald-700",
    border: "border-emerald-200",
    icon: CheckCircle2,
  },
  cancelled: {
    label: "Đã hủy",
    bg: "bg-slate-100",
    text: "text-slate-600",
    border: "border-slate-200",
    icon: CircleAlert,
  },
};

export const priorityMap: Record<
  JobPriority,
  { label: string; bg: string; text: string; border: string }
> = {
  low: {
    label: "Thấp",
    bg: "bg-slate-100",
    text: "text-slate-700",
    border: "border-slate-200",
  },
  medium: {
    label: "Trung bình",
    bg: "bg-sky-50",
    text: "text-sky-700",
    border: "border-sky-200",
  },
  high: {
    label: "Cao",
    bg: "bg-amber-50",
    text: "text-amber-700",
    border: "border-amber-200",
  },
  urgent: {
    label: "Khẩn cấp",
    bg: "bg-rose-50",
    text: "text-rose-700",
    border: "border-rose-200",
  },
};
