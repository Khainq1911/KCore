"use client";

import type { ReactNode } from 'react';
import { AppstoreOutlined } from '@ant-design/icons';

export interface RecordCardProps {
    icon?: ReactNode;
    title: ReactNode;
    subtitle?: ReactNode;
    value?: ReactNode;
    status?: ReactNode;
    code?: ReactNode;
    date?: ReactNode;
    actions?: ReactNode;
    tone?: 'neutral' | 'income' | 'expense';
    children?: ReactNode;
}

/** A compact two-row summary, matching the main list card design. */
export default function RecordCard({ icon, title, subtitle, value, status, code, date, actions, tone = 'neutral', children }: RecordCardProps) {
    return <article className={`record-card record-card--${tone}`}>
        <div className="record-card-main">
            <div className="record-card-identity">
                <div className="record-card-icon" aria-hidden="true">{icon ?? <AppstoreOutlined />}</div>
                <div className="record-card-heading">
                    <div className="record-card-title">{title}</div>
                    {subtitle && <div className="record-card-subtitle">{subtitle}</div>}
                </div>
            </div>
            {(value != null || status != null) && <div className="record-card-summary">
                {value != null && <div className="record-card-value">{value}</div>}
                {status != null && <div className="record-card-status">{status}</div>}
            </div>}
        </div>
        {children}
        {(code != null || date != null || actions != null) && <div className="record-card-footer">
            <div className="record-card-code">{code}</div>
            {date != null && <div className="record-card-date">{date}</div>}
            {actions != null && <div className="record-card-actions">{actions}</div>}
        </div>}
    </article>;
}
