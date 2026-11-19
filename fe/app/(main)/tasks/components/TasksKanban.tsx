import type React from 'react';
import { useState } from 'react';
import { Button, Dropdown } from 'antd';
import { MoreOutlined } from '@ant-design/icons';
import type { MenuProps } from 'antd';
import dayjs from 'dayjs';
import { Calendar } from 'lucide-react';
import type { Job, JobStatus } from './TaskModal';
import { priorityMap, statusMap } from './taskConfig';
import styles from './TasksKanban.module.css';

type Props = {
    jobs: Job[];
    isLoading: boolean;
    onView: (job: Job) => void;
    onStatusChange: (id: string, status: JobStatus) => void;
    getActionMenu: (job: Job) => MenuProps['items'];
};

export default function TasksKanban({ jobs, isLoading, onView, onStatusChange, getActionMenu }: Props) {
    const [draggedJobId, setDraggedJobId] = useState<string | null>(null);
    const [dragOverStatus, setDragOverStatus] = useState<JobStatus | null>(null);

    const handleDrop = (event: React.DragEvent<HTMLDivElement>, status: JobStatus) => {
        event.preventDefault();
        const jobId = event.dataTransfer.getData('text/plain') || draggedJobId;
        const job = jobs.find((item) => item.id === jobId);
        setDragOverStatus(null);
        setDraggedJobId(null);
        if (job && job.status !== status) onStatusChange(job.id, status);
    };

    return (
        <div className="pb-2">
            {isLoading ? <div className="py-16 text-center text-muted-foreground">Đang tải danh sách công việc...</div> : (
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2 md:gap-4 xl:grid-cols-4">
                    {(Object.entries(statusMap) as [JobStatus, (typeof statusMap)[JobStatus]][]).map(([status, info]) => {
                        const StatusIcon = info.icon;
                        const columnJobs = jobs.filter((job) => job.status === status);
                        return (
                            <div key={status} onDragOver={(event) => { event.preventDefault(); event.dataTransfer.dropEffect = 'move'; setDragOverStatus(status); }} onDragLeave={(event) => { if (event.currentTarget === event.target) setDragOverStatus(null); }} onDrop={(event) => handleDrop(event, status)} className={`flex max-h-[28rem] min-h-[280px] flex-col overflow-hidden rounded-xl border p-3 transition-colors sm:min-h-[340px] md:max-h-[40rem] md:min-h-[420px] ${dragOverStatus === status ? `${info.bg} ${info.border} ring-2 ring-primary/30` : 'bg-surface-container/40 border-border'}`}>
                                <div className="mb-3 flex shrink-0 items-center justify-between px-1"><div className={`flex items-center gap-2 text-sm font-semibold ${info.text}`}><StatusIcon className="w-4 h-4" /><span>{info.label}</span></div><span className={`rounded-full px-2 py-0.5 text-xs font-bold ${info.bg} ${info.text}`}>{columnJobs.length}</span></div>
                                <div className={`${styles.scrollArea} flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto overscroll-y-contain`}>
                                    {columnJobs.map((job) => {
                                        const priority = priorityMap[job.priority] || priorityMap.medium;
                                        const isOverdue = job.status !== 'completed' && job.status !== 'cancelled' && dayjs(job.end_time).isBefore(dayjs());
                                        return <div key={job.id} draggable onDragStart={(event) => { event.dataTransfer.effectAllowed = 'move'; event.dataTransfer.setData('text/plain', job.id); setDraggedJobId(job.id); }} onDragEnd={() => { setDraggedJobId(null); setDragOverStatus(null); }} className={`shrink-0 cursor-grab rounded-xl border bg-card p-3 shadow-sm transition-all hover:border-primary/50 hover:shadow-md active:cursor-grabbing ${draggedJobId === job.id ? 'opacity-50' : ''}`}>
                                            <div className="flex items-start justify-between gap-2"><span className="font-mono text-[11px] font-semibold text-muted-foreground">{job.code}</span><Dropdown menu={{ items: getActionMenu(job) }} trigger={['click']}><Button type="text" size="small" icon={<MoreOutlined />} className="-mr-2 -mt-2 text-muted-foreground" /></Dropdown></div>
                                            <h3 onClick={() => onView(job)} className="mt-1 cursor-pointer text-sm font-bold leading-snug text-foreground hover:text-primary">{job.name}</h3>
                                            {job.description && <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-muted-foreground">{job.description}</p>}
                                            <div className="mt-3 border-t border-border pt-2.5 text-[11px] text-muted-foreground"><div className="flex items-center gap-1.5 font-mono text-foreground"><Calendar className="h-3.5 w-3.5 shrink-0 text-primary" /><span className="break-words">{dayjs(job.start_time).format('DD/MM HH:mm')} → {dayjs(job.end_time).format('DD/MM HH:mm')}</span></div><div className="mt-2 flex items-center justify-between gap-2"><span className={`rounded border px-1.5 py-0.5 font-semibold ${priority.bg} ${priority.text} ${priority.border}`}>{priority.label}</span>{isOverdue && <span className="font-bold text-rose-700">Quá hạn</span>}</div></div>
                                        </div>;
                                    })}
                                    {columnJobs.length === 0 && <div className={`flex flex-1 items-center justify-center rounded-lg border border-dashed px-3 py-8 text-center text-xs text-muted-foreground ${dragOverStatus === status ? 'border-primary text-primary' : 'border-border'}`}>Kéo công việc vào đây</div>}
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
