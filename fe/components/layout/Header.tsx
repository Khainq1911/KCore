'use client';

import { useMemo } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { navItems, MenuItem } from '../../constants/menu';
import { Layout, Avatar, Badge, Button, Dropdown, Breadcrumb } from 'antd';
import { MenuOutlined, BellOutlined, LogoutOutlined, UserOutlined } from '@ant-design/icons';
import { useAuth } from '../provider/AuthProvider';

const { Header: AntHeader } = Layout;

export interface HeaderProps {
  collapsed: boolean;
  setCollapsed: (collapsed: boolean) => void;
  mobileSidebarOpen: boolean;
  setMobileSidebarOpen: (open: boolean) => void;
}

interface BreadcrumbNode {
  name: string;
  path: string;
}

function findBreadcrumbs(items: MenuItem[], pathname: string): BreadcrumbNode[] | null {
  for (const item of items) {
    if (item.child && item.child.length > 0) {
      const childResult = findBreadcrumbs(item.child, pathname);
      if (childResult) {
        return [{ name: item.name, path: item.path }, ...childResult];
      }
    }

    if (pathname === item.path || (pathname.startsWith(item.path + '/') && item.path !== '/')) {
      return [{ name: item.name, path: item.path }];
    }
  }
  return null;
}

export function Header({ collapsed, setCollapsed, mobileSidebarOpen, setMobileSidebarOpen }: HeaderProps) {
  const pathname = usePathname();
  const { logout, user } = useAuth();

  const breadcrumbNodes = useMemo(() => {
    const matched = findBreadcrumbs(navItems, pathname);
    if (matched && matched.length > 0) {
      return matched;
    }

    const segments = pathname.split('/').filter(Boolean);
    if (segments.length === 0) {
      return [{ name: 'Tổng quan', path: '/dashboard' }];
    }

    return segments.map((seg, idx) => ({
      name: seg.charAt(0).toUpperCase() + seg.slice(1).replace(/-/g, ' '),
      path: '/' + segments.slice(0, idx + 1).join('/'),
    }));
  }, [pathname]);

  const breadcrumbItems = useMemo(() => {
    return breadcrumbNodes.map((node, index) => {
      const isLast = index === breadcrumbNodes.length - 1;
      return {
        title: (
          <span
            className={
              isLast
                ? 'font-semibold text-foreground !text-[12px] sm:text-base'
                : 'text-on-surface-variant !text-[12px] sm:text-base'
            }
          >
            {node.name}
          </span>
        ),
        key: `${node.path}-${index}`,
      };
    });
  }, [breadcrumbNodes]);

  const router = useRouter();

  const userMenu = {
    items: [
      {
        key: 'profile',
        icon: <UserOutlined />,
        label: 'Thông tin tài khoản',
        onClick: () => router.push('/settings/account'),
      },
      {
        type: 'divider' as const,
      },
      {
        key: 'logout',
        icon: <LogoutOutlined />,
        label: 'Đăng xuất',
        danger: true,
        onClick: () => logout(),
      }
    ]
  };

  return (
    <AntHeader className="fixed inset-x-0 top-0 z-30 flex shrink-0 items-center justify-between !px-3 !md:px-6 border-b border-outline-variant/30 md:sticky md:inset-x-auto" style={{ background: '#fff', height: 56, lineHeight: '56px' }}>
      <div className="flex items-center gap-2 md:gap-3 text-sm font-medium text-slate-500 min-w-0">
        <Button
          type="text"
          icon={<MenuOutlined className="text-base" />}
          onClick={() => {
            // If on mobile, toggle mobileSidebarOpen, else toggle collapsed
            if (window.innerWidth < 768) {
              setMobileSidebarOpen(!mobileSidebarOpen);
            } else {
              setCollapsed(!collapsed);
            }
          }}
          className="md:mr-2 flex-shrink-0"
        />
        <Breadcrumb items={breadcrumbItems} className="flex items-center flex-wrap" />
      </div>
      <div className="flex items-center gap-4 flex-shrink-0">
        <Badge dot>
          <Button type="text" icon={<BellOutlined />} className="text-slate-500 hover:text-primary transition-colors" />
        </Badge>
        <Dropdown menu={userMenu} placement="bottomRight" trigger={['click']}>
          <Avatar className="bg-primary text-primary-foreground cursor-pointer transition-transform hover:scale-105 ring-2 ring-ring/30" size="default">
            {user?.name ? user.name.charAt(0).toUpperCase() : 'K'}
          </Avatar>
        </Dropdown>
      </div>
    </AntHeader>
  );
}
