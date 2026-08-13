'use client';

import { usePathname } from 'next/navigation';
import { navItems } from './constants';
import { SidebarTrigger } from '@/components/ui/sidebar';

export function Header() {
  const pathname = usePathname();

  return (
    <header className="h-20 flex items-center justify-between px-8 border-b border-border bg-sidebar backdrop-blur-md z-10">
      <div className="flex items-center gap-3 text-sm font-medium text-slate-500">
        <SidebarTrigger className="-ml-3 bg-on-primary !text-on-primary-fixed hover:bg-primary-container/80 hover:!text-white transition-colors" />
        <span className="text-foreground">{navItems.find(i => pathname.startsWith(i.path))?.name || 'KhaiOS Dashboard'}</span>
      </div>
      <div className="flex items-center gap-6">
        <button className="text-slate-500 hover:text-primary hover:bg-blue-50 p-2 -mr-2 rounded-full transition-colors relative">
          <span className="text-xl">○</span>
          <span className="absolute top-1 right-1 w-2 h-2 bg-secondary rounded-full border border-surface"></span>
        </button>
        <div className="h-9 w-9 rounded-full bg-primary ring-2 ring-ring/30 cursor-pointer flex items-center justify-center text-[10px] font-bold text-primary-foreground transition-transform hover:scale-105">
          K
        </div>
      </div>
    </header>
  );
}
