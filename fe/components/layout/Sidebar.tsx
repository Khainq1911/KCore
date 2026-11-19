'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState, useMemo, createElement, useEffect } from 'react';
import { useAuth } from '../provider/AuthProvider';
import { navSections, MenuItem as AppMenuItem } from '../../constants/menu';
import { LogOut, ChevronDown } from 'lucide-react';
import { Layout, Drawer, Dropdown, Tooltip } from 'antd';
import type { MenuProps } from 'antd';
import styles from './Sidebar.module.css';

const { Sider } = Layout;

export interface SidebarProps {
  collapsed: boolean;
  setCollapsed: (collapsed: boolean) => void;
  mobileSidebarOpen: boolean;
  setMobileSidebarOpen: (open: boolean) => void;
}

export function Sidebar({ collapsed, setCollapsed, mobileSidebarOpen, setMobileSidebarOpen }: SidebarProps) {
  const pathname = usePathname();
  const { logout, permissions } = useAuth();

  // Optimistic selected key
  const [optimisticKey, setOptimisticKey] = useState(pathname);
  useEffect(() => {
    setOptimisticKey(pathname);
  }, [pathname]);

  // Track expanded parent items
  const [expandedKeys, setExpandedKeys] = useState<Record<string, boolean>>({});

  // Auto-expand sections that have the active child
  useEffect(() => {
    const newExpanded: Record<string, boolean> = { ...expandedKeys };
    navSections.forEach((section) => {
      section.items.forEach((item) => {
        if (item.child?.some((c) => pathname === c.path || pathname.startsWith(c.path + '/'))) {
          newExpanded[item.name] = true;
        }
      });
    });
    setExpandedKeys(newExpanded);
  }, [pathname]);

  const toggleExpand = (name: string) => {
    setExpandedKeys((prev) => ({
      ...prev,
      [name]: !prev[name],
    }));
  };

  // Filter sections and items based on permissions
  const filteredNavSections = useMemo(() => {
    return navSections
      .map((section) => {
        const filteredItems = section.items.reduce<AppMenuItem[]>((acc, item) => {
          if (item.permission && !permissions.includes(item.permission)) {
            return acc;
          }

          if (item.child) {
            const filteredChild = item.child.filter(
              (c) => !c.permission || permissions.includes(c.permission)
            );
            if (filteredChild.length > 0) {
              acc.push({ ...item, child: filteredChild });
            }
          } else {
            acc.push(item);
          }
          return acc;
        }, []);

        return {
          ...section,
          items: filteredItems,
        };
      })
      .filter((section) => section.items.length > 0);
  }, [permissions]);

  const isItemActive = (path: string) => {
    if (path === '/dashboard') {
      return optimisticKey === '/dashboard';
    }
    return optimisticKey === path || optimisticKey.startsWith(path + '/');
  };

  const renderMenuItem = (item: AppMenuItem, isMobile: boolean) => {
    const hasChild = item.child && item.child.length > 0;
    const isChildActive = hasChild && item.child!.some((c) => isItemActive(c.path));
    const active = isItemActive(item.path) || isChildActive;
    const isExpanded = expandedKeys[item.name];
    const Icon = typeof item.icon === 'string' ? undefined : item.icon;

    if (hasChild && (!collapsed || isMobile)) {
      return (
        <div key={item.name} className="space-y-1 my-0.5">
          <button
            type="button"
            onClick={() => toggleExpand(item.name)}
            className={`hover-lift w-full flex items-center justify-between px-3 py-2 rounded-[6px] text-[13px] transition-all duration-150 group select-none active:scale-[0.98] cursor-pointer hover:!bg-[#F0FDF4] ${
              active
                ? '!text-[#16A34A] font-semibold'
                : '!text-slate-900 hover:!text-[#16A34A] font-medium'
            }`}
          >
            <div className="flex items-center gap-3 min-w-0">
              {Icon && (
                <span
                  className={`shrink-0 transition-colors ${
                    active ? '!text-[#16A34A]' : '!text-slate-700 group-hover:!text-[#16A34A]'
                  }`}
                >
                  {createElement(Icon, { className: 'w-[18px] h-[18px]' })}
                </span>
              )}
              <span className="truncate">{item.name}</span>
            </div>
            <div className="flex items-center gap-2">
              <ChevronDown
                className={`w-4 h-4 transition-transform duration-200 ${
                  isExpanded ? 'rotate-180' : ''
                } ${active ? '!text-[#16A34A]' : '!text-slate-500 group-hover:!text-[#16A34A]'}`}
              />
            </div>
          </button>

          {isExpanded && (
            <div className="pl-4 pr-1 py-1 space-y-1 border-l-2 border-emerald-100 ml-5">
              {item.child!.map((child) => {
                const childActive = isItemActive(child.path);
                const ChildIcon = typeof child.icon === 'string' ? undefined : child.icon;

                return (
                  <Link
                    key={child.path}
                    href={child.path}
                    onClick={() => {
                      setOptimisticKey(child.path);
                      if (isMobile) setMobileSidebarOpen(false);
                    }}
                    className={`flex items-center justify-between px-2.5 py-1.5 rounded-[6px] text-[11px] transition-all duration-150 group select-none active:scale-[0.98] ${
                      childActive
                        ? '!bg-[#16A34A] !text-white font-semibold shadow-xs'
                        : '!text-slate-900 hover:!text-black hover:!bg-[#F0FDF4] border border-transparent font-medium'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      {ChildIcon && (
                        <span
                          className={`shrink-0 transition-colors ${
                            childActive ? '!text-white' : '!text-slate-600 group-hover:!text-black'
                          }`}
                        >
                          {createElement(ChildIcon, { className: 'w-3.5 h-3.5' })}
                        </span>
                      )}
                      <span className="truncate">{child.name}</span>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      );
    }

    const itemContent = (
      <Link
        href={item.path}
        onClick={(event) => {
          if (hasChild && collapsed && !isMobile) {
            event.preventDefault();
            return;
          }

          setOptimisticKey(item.path);
          if (isMobile) setMobileSidebarOpen(false);
        }}
        className={`w-full flex items-center justify-between px-3 py-2 rounded-[6px] text-[13px] transition-all duration-150 group select-none active:scale-[0.98] ${
          collapsed && !isMobile ? 'justify-center px-0' : ''
        } ${
          active
            ? '!bg-[#16A34A] !text-white font-semibold shadow-xs'
            : '!text-slate-900 hover:!text-black hover:!bg-[#F0FDF4] border border-transparent font-medium'
        }`}
      >
        <div className={`flex items-center gap-3 min-w-0 ${collapsed && !isMobile ? 'justify-center' : ''}`}>
          {Icon && (
            <span
              className={`shrink-0 transition-colors ${
                active ? '!text-white' : '!text-slate-700 group-hover:!text-black'
              }`}
            >
              {createElement(Icon, { className: 'w-[18px] h-[18px]' })}
            </span>
          )}
          {(!collapsed || isMobile) && <span className="truncate">{item.name}</span>}
        </div>
      </Link>
    );

    if (hasChild && collapsed && !isMobile) {
      const childItems: MenuProps['items'] = item.child!.map((child) => {
        const childActive = isItemActive(child.path);
        const ChildIcon = typeof child.icon === 'string' ? undefined : child.icon;

        return {
          key: child.path,
          title: '',
          label: (
            <Link
              href={child.path}
              onClick={() => setOptimisticKey(child.path)}
              className={`flex items-center gap-2.5 min-w-[170px] py-0.5 ${
                childActive ? 'font-semibold !text-[#16A34A]' : '!text-slate-900'
              }`}
            >
              {ChildIcon && createElement(ChildIcon, { className: 'w-3.5 h-3.5 shrink-0' })}
              <span className="truncate">{child.name}</span>
            </Link>
          ),
        };
      });

      return (
        <Dropdown
          key={item.path}
          menu={{ items: childItems }}
          trigger={['hover']}
          placement="rightTop"
        >
          <div className="my-0.5">
            {itemContent}
          </div>
        </Dropdown>
      );
    }

    // Collapsed leaf items use a tooltip; parent items use the submenu above.
    if (collapsed && !isMobile) {
      return (
        <Tooltip key={item.path} title={item.name} placement="right">
          <div className="my-0.5">{itemContent}</div>
        </Tooltip>
      );
    }

    return (
      <div key={item.path} className="my-0.5">
        {itemContent}
      </div>
    );
  };

  const sidebarContent = (isMobile: boolean) => (
    <div className={`${styles.sidebar} flex flex-col h-full bg-white select-none`}>
      {/* Brand Header */}
      <div className={`h-20 flex items-center border-b border-slate-200/70 shrink-0 ${collapsed && !isMobile ? 'px-3' : 'px-5'}`}>
        <div
          className={`font-bold text-lg tracking-tight flex items-center overflow-hidden w-full text-slate-900 ${
            collapsed && !isMobile ? 'justify-center' : ''
          }`}
        >
          <span className={`flex items-center justify-center w-7 h-7 text-xs font-extrabold rounded-lg bg-gradient-to-br from-emerald-500 to-emerald-700 shadow-xs text-white flex-shrink-0 ${collapsed && !isMobile ? '' : 'mr-2.5'}`}>
            K
          </span>
          {(!collapsed || isMobile) && (
            <span className="truncate font-bold text-slate-900">Digital Life</span>
          )}
        </div>
      </div>

      {/* Nav List */}
      <div className={`${styles.scrollArea} min-h-0 flex-1 overflow-y-auto overscroll-y-contain px-3 py-4 space-y-4`}>
        {filteredNavSections.map((section, idx) => (
          <div key={section.title || idx} className="space-y-1">
            {section.title && (!collapsed || isMobile) && (
              <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider px-3.5 pt-2 pb-1 select-none">
                {section.title}
              </div>
            )}
            {section.title && collapsed && !isMobile && idx > 0 && (
              <div className="my-2 border-t border-slate-200/60" />
            )}
            <div className="space-y-0.5">
              {section.items.map((item) => renderMenuItem(item, isMobile))}
            </div>
          </div>
        ))}
      </div>

      {/* Bottom Actions */}
      <div className="p-3 border-t border-slate-200/70 shrink-0">
        {collapsed && !isMobile ? (
          <Tooltip title="Đăng xuất" placement="right">
            <button
              onClick={logout}
              className="flex items-center justify-center w-full h-10 !text-slate-700 hover:!bg-rose-50 hover:!text-rose-600 rounded-xl transition-colors font-medium active:scale-95 cursor-pointer"
            >
              <LogOut className="w-[18px] h-[18px]" />
            </button>
          </Tooltip>
        ) : (
          <button
            onClick={logout}
            className="flex items-center justify-center w-full gap-2 !text-slate-700 hover:!bg-rose-50 hover:!text-rose-600 h-10 rounded-xl transition-colors font-medium active:scale-95 cursor-pointer text-sm"
          >
            <LogOut className="w-[18px] h-[18px]" />
            <span>Đăng xuất</span>
          </button>
        )}
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <Sider
        collapsible
        collapsed={collapsed}
        onCollapse={(value) => setCollapsed(value)}
        width={260}
        collapsedWidth={76}
        trigger={null}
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
          wrapper: { background: '#ffffff', width: 260 },
        }}
        className="md:hidden"
      >
        <div className="h-full bg-white">{sidebarContent(true)}</div>
      </Drawer>
    </>
  );
}
