'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { useAuth } from '../AuthProvider';
import { navItems, MenuItem } from './constants';
import { LogOut, ChevronDown } from 'lucide-react';
import {
  Sidebar as ShadcnSidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarMenuSub,
  SidebarMenuSubItem,
  SidebarMenuSubButton,
} from '@/components/ui/sidebar';

export function Sidebar() {
  const pathname = usePathname();
  const { logout, permissions } = useAuth();

  const filteredNavItems = navItems.reduce<MenuItem[]>((acc, item) => {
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

  // Initialise: auto-open the parent whose child matches the current path
  const [openMenus, setOpenMenus] = useState<Record<string, boolean>>(() => {
    return filteredNavItems.reduce<Record<string, boolean>>((acc, item) => {
      if (item.child?.some((c) => pathname.startsWith(c.path))) {
        acc[item.name] = true;
      }
      return acc;
    }, {});
  });

  const toggleMenu = (name: string) => {
    setOpenMenus((prev) => ({ ...prev, [name]: !prev[name] }));
  };

  const renderIcon = (icon: any) => {
    if (!icon) return null;
    if (typeof icon === 'string') return icon;
    const Icon = icon;
    return <Icon className="w-5 h-5" />;
  };

  const renderMenuItem = (item: MenuItem) => {
    const isActive = pathname === item.path || pathname.startsWith(item.path + '/');

    if (item.child && item.child.length > 0) {
      const isOpen = !!openMenus[item.name];

      return (
        <SidebarMenuItem key={item.name}>
          {/* Parent row — clicking toggles submenu, does NOT navigate */}
          <SidebarMenuButton
            tooltip={item.name}
            isActive={isActive && !isOpen}
            onClick={() => toggleMenu(item.name)}
            className="bg-on-primary !text-on-primary-fixed hover:bg-primary-container/80 hover:!text-white hover:[&_svg]:!text-white data-active:bg-primary-container data-active:!text-white data-active:font-semibold h-12 rounded-xl px-3 transition-all duration-200 cursor-pointer data-active:[&_svg]:!text-white"
          >
            <span>{renderIcon(item.icon)}</span>
            <span className="font-medium flex-1">{item.name}</span>
            <ChevronDown
              className={`w-4 h-4 flex-shrink-0 transition-transform duration-200 group-data-[collapsible=icon]:hidden ${isOpen ? 'rotate-180' : 'rotate-0'
                }`}
            />
          </SidebarMenuButton>

          {/* Animated submenu */}
          <div
            className="grid transition-all duration-200 ease-in-out group-data-[collapsible=icon]:hidden"
            style={{ gridTemplateRows: isOpen ? '1fr' : '0fr' }}
          >
            <div className="overflow-hidden">
              <SidebarMenuSub className="mt-1">
                {item.child.map((childItem) => {
                  const isChildActive = pathname === childItem.path;
                  return (
                    <SidebarMenuSubItem key={childItem.name}>
                      <SidebarMenuSubButton
                        render={<Link href={childItem.path} />}
                        isActive={isChildActive}
                        className="bg-on-primary !text-on-primary-fixed hover:bg-primary-container/80 hover:!text-white hover:[&_svg]:!text-white data-active:bg-primary-container data-active:!text-white data-active:font-semibold h-10 rounded-lg px-3 transition-all duration-200 data-active:[&_svg]:!text-white"
                      >
                        {childItem.icon && (
                          <span className="mr-1">{renderIcon(childItem.icon)}</span>
                        )}
                        <span className="font-medium">{childItem.name}</span>
                      </SidebarMenuSubButton>
                    </SidebarMenuSubItem>
                  );
                })}
              </SidebarMenuSub>
            </div>
          </div>
        </SidebarMenuItem>
      );
    }

    return (
      <SidebarMenuItem key={item.name}>
        <SidebarMenuButton
          render={<Link href={item.path} />}
          tooltip={item.name}
          isActive={isActive}
          className="bg-on-primary !text-on-primary-fixed hover:bg-primary-container/80 hover:!text-white hover:[&_svg]:!text-white data-active:bg-primary-container data-active:!text-white data-active:font-semibold data-active:shadow-none data-active:ring-0 h-12 rounded-xl px-3 transition-all duration-200 data-active:[&_svg]:!text-white"
        >
          <span>{renderIcon(item.icon)}</span>
          <span className="font-medium">{item.name}</span>
        </SidebarMenuButton>
      </SidebarMenuItem>
    );
  };

  return (
    <ShadcnSidebar collapsible="icon" className="border-r border-sidebar-border bg-sidebar text-sidebar-foreground">
      <SidebarHeader className="h-20 flex items-center justify-center px-4">
        <div className="font-semibold text-lg tracking-tight flex items-center overflow-hidden w-full">
          <span className="flex items-center justify-center w-6 h-6 text-[10px] rounded-md bg-gradient-to-br from-secondary to-primary shadow-sm mr-2 text-primary-foreground flex-shrink-0">K</span>
          <span className="truncate group-data-[collapsible=icon]:hidden">
            Digital Life
          </span>
        </div>
      </SidebarHeader>

      <SidebarContent className="pb-6 pt-2 px-2">
        <SidebarMenu className="space-y-1">
          {filteredNavItems.map(renderMenuItem)}
        </SidebarMenu>
      </SidebarContent>

      <SidebarFooter className="p-4 border-t border-sidebar-border">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              onClick={logout}
              tooltip="Đăng xuất"
              className="text-slate-500 hover:bg-destructive/10 hover:text-destructive h-12 rounded-xl px-3 transition-colors"
            >
              <LogOut className="w-5 h-5" />
              <span className="font-medium">Đăng xuất</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </ShadcnSidebar>
  );
}
