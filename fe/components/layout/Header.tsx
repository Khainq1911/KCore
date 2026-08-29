'use client';

import { usePathname } from 'next/navigation';
import { navItems } from '../../constants/menu';
import { Layout, Avatar, Badge, Button, Dropdown } from 'antd';
import { MenuOutlined, BellOutlined, LogoutOutlined, UserOutlined } from '@ant-design/icons';
import { useAuth } from '../provider/AuthProvider';

const { Header: AntHeader } = Layout;

export interface HeaderProps {
  collapsed: boolean;
  setCollapsed: (collapsed: boolean) => void;
  mobileSidebarOpen: boolean;
  setMobileSidebarOpen: (open: boolean) => void;
}

export function Header({ collapsed, setCollapsed, mobileSidebarOpen, setMobileSidebarOpen }: HeaderProps) {
  const pathname = usePathname();
  const { logout, user } = useAuth();

  const currentNav = navItems.find(i => pathname.startsWith(i.path))?.name || 'KhaiOS Dashboard';

  const userMenu = {
    items: [
      {
        key: 'profile',
        icon: <UserOutlined />,
        label: 'Thông tin tài khoản',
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
    <AntHeader className="flex items-center justify-between px-4 md:px-6 border-b border-outline-variant/30 z-10 sticky top-0" style={{ background: '#fff', height: 56, lineHeight: '56px' }}>
      <div className="flex items-center gap-3 text-sm font-medium text-slate-500">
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
          className="md:mr-2"
        />
        <span className="text-foreground text-base font-semibold hidden sm:inline-block">{currentNav}</span>
      </div>
      <div className="flex items-center gap-4">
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
