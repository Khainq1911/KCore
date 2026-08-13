'use client';

import { useAuth } from './AuthProvider';
import { useRouter, usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import Link from 'next/link';

export function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { token, isLoading, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);

  useEffect(() => {
    if (!isLoading && !token && pathname !== '/') {
      router.push('/');
    }
  }, [token, isLoading, router, pathname]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0f0e17]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#a286ff]"></div>
      </div>
    );
  }

  // If not loading and no token, the useEffect will redirect.
  // We return null here to avoid flashing protected content.
  if (!token) {
    return null; 
  }

  const navItems = [
    { name: 'Tổng quan', href: '/dashboard', icon: '✦' },
    { name: 'Công việc', href: '/tasks', icon: '✓' },
    { name: 'Tài chính', href: '/finance', icon: '↗' },
    { name: 'Lịch trình', href: '/calendar', icon: '◒' },
    { name: 'Cài đặt', href: '/settings', icon: '○' },
  ];

  return (
    <div className="flex h-screen bg-[#0f0e17] text-white overflow-hidden font-sans">
      {/* Sidebar */}
      <aside className={`flex flex-col transition-all duration-300 ease-in-out border-r border-white/5 bg-[#17152a]/80 backdrop-blur-xl ${isSidebarOpen ? 'w-64' : 'w-20'}`}>
        <div className="flex items-center justify-between h-20 px-6 border-b border-white/5">
          {isSidebarOpen && (
            <div className="font-semibold text-lg tracking-tight flex items-center">
              <span className="flex items-center justify-center w-6 h-6 text-[10px] rounded-md bg-gradient-to-br from-[#c0b0ff] to-[#7759e6] shadow-[0_0_15px_rgba(128,100,227,0.5)] mr-2 text-[#211b3f]">K</span>
              Digital Life<span className="text-[#af94ff]">.</span>
            </div>
          )}
          <button 
            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
            className={`p-2 rounded-lg hover:bg-white/5 transition-colors text-gray-400 hover:text-white ${!isSidebarOpen && 'mx-auto'}`}
          >
            {isSidebarOpen ? '◄' : '►'}
          </button>
        </div>
        
        <nav className="flex-1 overflow-y-auto py-6 px-3 space-y-2">
          {navItems.map((item) => {
            const isActive = pathname === item.href || pathname.startsWith(item.href + '/');
            return (
              <Link
                key={item.name}
                href={item.href}
                className={`flex items-center px-3 py-3 rounded-xl transition-all duration-200 group ${
                  isActive 
                    ? 'bg-[#a286ff]/10 text-white shadow-sm ring-1 ring-[#a286ff]/20' 
                    : 'text-[#aaa9b9] hover:bg-white/5 hover:text-white'
                }`}
                title={!isSidebarOpen ? item.name : undefined}
              >
                <span className={`flex-shrink-0 text-lg ${isActive ? 'text-[#a286ff]' : 'text-[#858196] group-hover:text-gray-300'}`}>
                  {item.icon}
                </span>
                {isSidebarOpen && (
                  <span className="ml-4 text-sm font-medium">{item.name}</span>
                )}
              </Link>
            );
          })}
        </nav>
        
        <div className="p-4 border-t border-white/5">
          <button
            onClick={logout}
            className={`flex items-center w-full px-3 py-3 rounded-xl text-[#aaa9b9] hover:bg-red-500/10 hover:text-red-400 transition-colors ${
              !isSidebarOpen ? 'justify-center' : ''
            }`}
            title={!isSidebarOpen ? 'Đăng xuất' : undefined}
          >
            <span className="text-lg">✕</span>
            {isSidebarOpen && <span className="ml-4 text-sm font-medium">Đăng xuất</span>}
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col relative overflow-hidden">
        {/* Top Header */}
        <header className="h-20 flex items-center justify-between px-8 border-b border-white/5 bg-[#0f0e17]/80 backdrop-blur-md z-10">
          <div className="flex items-center text-sm font-medium text-[#aaa9b9]">
            {navItems.find(i => pathname.startsWith(i.href))?.name || 'KhaiOS Dashboard'}
          </div>
          <div className="flex items-center gap-6">
            <button className="text-[#aaa9b9] hover:text-white transition-colors relative">
              <span className="text-xl">○</span>
              <span className="absolute top-0 right-0 w-2 h-2 bg-[#62de9b] rounded-full border border-[#0f0e17]"></span>
            </button>
            <div className="h-9 w-9 rounded-full bg-gradient-to-tr from-[#e3c2ae] to-[#815f52] ring-2 ring-[#a286ff]/30 cursor-pointer flex items-center justify-center text-[10px] font-bold text-[#17152a]">
              K
            </div>
          </div>
        </header>

        {/* Page Content */}
        <div className="flex-1 overflow-y-auto p-8 relative scroll-smooth">
          {/* Subtle background glow */}
          <div className="absolute top-[-20%] left-[-10%] w-[50%] h-[50%] bg-[#6b3de6] rounded-full blur-[120px] opacity-[0.15] pointer-events-none" />
          <div className="absolute bottom-[-20%] right-[-10%] w-[40%] h-[40%] bg-[#125f8f] rounded-full blur-[100px] opacity-[0.15] pointer-events-none" />
          
          <div className="relative z-10 h-full max-w-7xl mx-auto">
            {children}
          </div>
        </div>
      </main>
    </div>
  );
}
