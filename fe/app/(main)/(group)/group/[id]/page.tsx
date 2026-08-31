"use client";

import React, { useState } from 'react';
import { Button, Tabs } from 'antd';
import type { TabsProps } from 'antd';
import { ArrowLeftOutlined, AppstoreOutlined, TeamOutlined, WalletOutlined } from '@ant-design/icons';
import { useRouter, useParams } from 'next/navigation';

import MembersTab from './components/MembersTab';
import CategoriesTab from './components/CategoriesTab';
import TransactionsTab from './components/TransactionsTab';
import BudgetsTab from './components/BudgetsTab';
import { TagsOutlined } from '@ant-design/icons';
import { PiggyBank } from 'lucide-react';

export default function GroupDetailPage() {
    const router = useRouter();
    const params = useParams();
    const groupId = params?.id;
    const [activeTab, setActiveTab] = useState('overview');

    const tabItems: TabsProps['items'] = [
        {
            key: 'overview',
            label: (
                <span className="flex items-center gap-2">
                    <AppstoreOutlined />
                    Tổng quan
                </span>
            ),
            children: (
                <div className="py-4 animate-in fade-in duration-300">
                    <p className="text-muted-foreground">Thông tin tổng quan về nhóm {groupId} sẽ hiển thị tại đây.</p>
                </div>
            ),
        },
        {
            key: 'members',
            label: (
                <span className="flex items-center gap-2">
                    <TeamOutlined />
                    Thành viên
                </span>
            ),
            children: (
                <div className="py-4 animate-in fade-in duration-300">
                    <MembersTab groupId={groupId as string} />
                </div>
            ),
        },
        {
            key: 'categories',
            label: (
                <span className="flex items-center gap-2">
                    <TagsOutlined />
                    Danh mục
                </span>
            ),
            children: (
                <div className="py-4 animate-in fade-in duration-300">
                    <CategoriesTab groupId={groupId as string} />
                </div>
            ),
        },
        {
            key: 'transactions',
            label: (
                <span className="flex items-center gap-2">
                    <WalletOutlined />
                    Giao dịch
                </span>
            ),
            children: (
                <div className="py-4 animate-in fade-in duration-300">
                    <TransactionsTab groupId={groupId as string} />
                </div>
            ),
        },
        {
            key: 'budgets',
            label: (
                <span className="flex items-center gap-2">
                    <PiggyBank className="w-4 h-4" />
                    Ngân sách
                </span>
            ),
            children: (
                <div className="py-4 animate-in fade-in duration-300">
                    <BudgetsTab groupId={groupId as string} />
                </div>
            ),
        },
    ];

    return (
        <div className="flex flex-col gap-6 w-full animate-in fade-in zoom-in-95 duration-300">
            <div className="bg-card p-4 rounded shadow-sm border border-border flex items-center gap-4">
                <Button 
                    icon={<ArrowLeftOutlined />} 
                    onClick={() => router.back()}
                    type="text"
                />
                <h2 className="font-semibold text-foreground text-xl">Chi tiết nhóm</h2>
            </div>
            
            <div className="bg-card px-6 py-4 rounded shadow-sm border border-border min-h-[60vh]">
                <Tabs 
                    activeKey={activeTab} 
                    onChange={setActiveTab} 
                    items={tabItems} 
                    size="large"
                    className="group-detail-tabs"
                />
            </div>
        </div>
    );
}
