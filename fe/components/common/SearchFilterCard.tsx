"use client";

import React, { useEffect, useState } from 'react';
import { DownOutlined, UpOutlined, FilterOutlined } from '@ant-design/icons';

interface SearchFilterCardProps {
    title?: string;
    children: React.ReactNode;
    defaultCollapsed?: boolean;
    className?: string;
    extra?: React.ReactNode;
}

export default function SearchFilterCard({
    title = 'Thông tin tìm kiếm',
    children,
    defaultCollapsed,
    className = '',
    extra,
}: SearchFilterCardProps) {
    const [collapsed, setCollapsed] = useState(defaultCollapsed);

    useEffect(() => {
        setCollapsed(current => current ?? window.matchMedia('(max-width: 767px)').matches);
    }, []);

    return (
        <div className={`bg-card rounded border border-border transition-all duration-200 overflow-hidden ${className}`}>
            <div className={`flex items-center justify-between px-4 py-2.5 ${collapsed === false ? 'pb-1' : ''}`}>
                <div className="flex items-center gap-2">
                    <FilterOutlined className="text-primary" />
                    <h2 className="font-semibold text-foreground  m-0">{title}</h2>
                </div>
                <div className="flex items-center gap-2">
                    {extra && <div>{extra}</div>}
                    <button
                        type="button"
                        onClick={() => setCollapsed(current => !(current ?? window.matchMedia('(max-width: 767px)').matches))}
                        className="flex items-center justify-center w-6 h-6 text-xs text-muted-foreground hover:text-foreground bg-transparent border-0 cursor-pointer rounded hover:bg-surface-container transition-colors"
                        aria-label={collapsed === undefined ? 'Ẩn/hiện thông tin tìm kiếm' : collapsed ? 'Mở rộng tìm kiếm' : 'Thu nhỏ tìm kiếm'}
                        aria-expanded={collapsed === undefined ? undefined : !collapsed}
                    >
                        {collapsed === undefined ? <>
                            <span className="md:hidden"><DownOutlined className="text-[10px]" /></span>
                            <span className="hidden md:block"><UpOutlined className="text-[10px]" /></span>
                        </> : collapsed ? <DownOutlined className="text-[10px]" /> : <UpOutlined className="text-[10px]" />}
                    </button>
                </div>
            </div>
            {collapsed !== true && (
                <div className={`px-4 pb-3 pt-0 animate-in fade-in duration-200 ${collapsed === undefined ? 'hidden md:block' : ''}`}>
                    {children}
                </div>
            )}
        </div>
    );
}
