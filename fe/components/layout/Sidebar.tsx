'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState, useMemo, createElement, useEffect } from 'react';
import { useAuth } from '../provider/AuthProvider';
import { navItems, MenuItem as AppMenuItem } from '../../constants/menu';
import { LogOut } from 'lucide-react';
import { Layout, Menu, type MenuProps, Drawer, ConfigProvider } from 'antd';

const { Sider } = Layout;
type AntMenuItem = Required<MenuProps>['items'][number];

export interface SidebarProps {
  collapsed: boolean;
  setCollapsed: (collapsed: boolean) => void;
  mobileSidebarOpen: boolean;
  setMobileSidebarOpen: (open: boolean) => void;
}

export function Sidebar({ collapsed, setCollapsed, mobileSidebarOpen, setMobileSidebarOpen }: SidebarProps) {
  const pathname = usePathname();
  const { logout, permissions } = useAuth();

  // Optimistic selected key: updates immediately on click, syncs with pathname after navigation
  const [optimisticKey, setOptimisticKey] = useState(pathname);
  useEffect(() => { setOptimisticKey(pathname); }, [pathname]);

  // Filter items based on permissions
  const filteredNavItems = useMemo(() => {
    return navItems.reduce<AppMenuItem[]>((acc, item) => {
      if (item.permission && !permissions.includes(item.permission)) {
        return acc;
      }

      if (item.child) {
        const filteredChild = item.child.filter(c => !c.permission || permissions.includes(c.permission));
        acc.push({ ...item, child: filteredChild.length > 0 ? filteredChild : undefined });
      } else {
        acc.push(item);
      }
      return acc;
    }, []);
  }, [permissions]);

  // Convert to antd Menu items format
  const menuItems: AntMenuItem[] = useMemo(() => {
    return filteredNavItems.map(item => {
      if (item.child && item.child.length > 0) {
        const isParentActive = item.child.some(c => optimisticKey === c.path || optimisticKey.startsWith(c.path + '/'));
        const Icon = typeof item.icon === 'string' ? undefined : item.icon;

        return {
          key: item.name,
          icon: Icon ? createElement(Icon, { className: `w-5 h-5 ${isParentActive ? '!text-primary font-semibold' : ''}` }) : undefined,
          label: <span className={isParentActive ? "!text-primary font-semibold" : ""}>{item.name}</span>,
          children: item.child.map(child => ({
            key: child.path,
            label: <Link href={child.path}>{child.name}</Link>,
            icon: child.icon && typeof child.icon !== 'string' ? createElement(child.icon, { className: "w-4 h-4" }) : undefined,
          }))
        };
      }

      const Icon = typeof item.icon === 'string' ? undefined : item.icon;
      return {
        key: item.path,
        icon: Icon ? createElement(Icon, { className: "w-5 h-5" }) : undefined,
        label: <Link href={item.path}>{item.name}</Link>,
      };
    });
  }, [filteredNavItems, optimisticKey]);

  const activeKey = optimisticKey;
  const activeOpenKeys = filteredNavItems
    .filter(item => item.child?.some(c => pathname.startsWith(c.path)))
    .map(item => item.name);

  const sidebarContent = (isMobile: boolean) => (
    <>
      <div className="h-20 flex items-center justify-center px-4 border-b border-slate-200/70">
        <div className="font-bold text-lg tracking-tight flex items-center justify-center overflow-hidden w-full text-slate-900">
          <span className="flex items-center justify-center w-7 h-7 text-xs font-extrabold rounded-lg bg-gradient-to-br from-emerald-500 to-emerald-700 shadow-xs mr-2.5 text-white flex-shrink-0">K</span>
          {(!collapsed || isMobile) && <span className="truncate font-bold">Digital Life</span>}
        </div>
      </div>

      <div className="flex flex-col h-[calc(100vh-80px)]">
        <div className="flex-1 overflow-y-auto py-4">
          <ConfigProvider
            theme={{
              components: {
                Menu: {
                  itemSelectedBg: '#16A34A',         // Brand Emerald (#16A34A)
                  itemSelectedColor: '#FFFFFF',      // Text trắng trên nền Emerald
                  itemColor: '#475569',              // Slate-600
                  itemHoverColor: '#0F172A',         // Slate-900
                  itemHoverBg: '#F0FDF4',            // Emerald-50
                  subMenuItemBg: 'transparent',
                  itemActiveBg: '#15803D',
                  itemBorderRadius: 8,
                },
              },
            }}
          >
            <Menu
              mode="inline"
              selectedKeys={[activeKey]}
              defaultOpenKeys={activeOpenKeys}
              items={menuItems}
              className="border-none !bg-transparent px-2"
              onClick={(e) => {
                setOptimisticKey(e.key);
                if (isMobile) {
                  setMobileSidebarOpen(false);
                }
              }}
            />
          </ConfigProvider>
        </div>

        <div className="p-4 border-t border-slate-200/70">
          <button
            onClick={logout}
            className="flex items-center justify-center w-full gap-2 text-slate-500 hover:bg-rose-50 hover:text-rose-600 h-10 rounded-xl transition-colors font-medium active:scale-95"
          >
            <LogOut className="w-5 h-5" />
            {(!collapsed || isMobile) && <span>Đăng xuất</span>}
          </button>
        </div>
      </div>
    </>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <Sider
        collapsible
        collapsed={collapsed}
        onCollapse={(value) => setCollapsed(value)}
        width={260}
        theme="light"
        className="hidden md:block border-r border-slate-200/80 !bg-white shadow-xs"
      >
        {sidebarContent(false)}
      </Sider>

      {/* Mobile Sidebar */}
      <Drawer
        placement="left"
        onClose={() => setMobileSidebarOpen(false)}
        open={mobileSidebarOpen}
        closable={false}
        styles={{
          body: { padding: 0 },
          wrapper: { background: 'var(--surface-container-lowest)', width: 260 }
        }}
        className="md:hidden"
      >
        <div className="h-full bg-surface-container-lowest">
          {sidebarContent(true)}
        </div>
      </Drawer>
    </>
  );
}
