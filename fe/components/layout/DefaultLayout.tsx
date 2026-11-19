'use client';

import React, { useState } from 'react';
import { Sidebar as AppSidebar } from './Sidebar';
import { Header } from './Header';
import { AntdLayout, AntdContent } from './AntdLayout';

export function MainLayoutClient({ children }: { children: React.ReactNode }) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  return (
    <AntdLayout className="h-dvh w-full font-sans bg-background overflow-hidden" hasSider>
      <AppSidebar
        collapsed={collapsed}
        setCollapsed={setCollapsed}
        mobileSidebarOpen={mobileSidebarOpen}
        setMobileSidebarOpen={setMobileSidebarOpen}
      />

      <AntdLayout className="bg-transparent min-h-0 min-w-0 flex-1 relative overflow-hidden pt-14 md:pt-0">
        <Header
          collapsed={collapsed}
          setCollapsed={setCollapsed}
          mobileSidebarOpen={mobileSidebarOpen}
          setMobileSidebarOpen={setMobileSidebarOpen}
        />

        <AntdContent className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden p-3.5 sm:p-6 lg:p-8 relative scroll-smooth bg-transparent">
          <div className="relative z-10 h-full max-w-7xl mx-auto w-full min-w-0">
            {children}
          </div>
        </AntdContent>
      </AntdLayout>
    </AntdLayout>
  );
}
