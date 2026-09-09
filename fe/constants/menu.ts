import { ElementType } from 'react';
import {
  LayoutDashboard,
  CheckSquare,
  Wallet,
  CalendarDays,
  Settings,
  Tag,
  BarChart3,
  User,
  Users,
  Bell,
  Lock,
  PiggyBank,
  Target,
  CreditCard,
  Landmark
  ,FileText
} from 'lucide-react';

export interface MenuItem {
  name: string;
  icon?: ElementType | string;
  path: string;
  child?: MenuItem[];
  permission?: string;
}

export const navItems: MenuItem[] = [
  { name: 'Tổng quan', path: '/dashboard', icon: LayoutDashboard, permission: "user:get_all" },

  //Access Management
  {
    name: 'Quản lý truy cập',
    path: '/access-management',
    icon: User,
    permission: "user:get_all",
    child: [
      { name: 'Người dùng', path: '/user', icon: User, permission: "user:get_all" },
      { name: 'Vai trò', path: '/role', icon: Lock, permission: "user:get_all" },
      { name: 'Quyền', path: '/permission', icon: Lock, permission: "user:get_all" },
    ],
  },
  
  {
    name: 'Quản lý nhóm',
    path: '/group-management',
    icon: Users,
    permission: "group:view_all",
    child: [
      { name: 'Danh sách nhóm', path: '/group', icon: Users, permission: "group:view_all" },
      { name: 'Lời mời tham gia', path: '/invitations', icon: Bell, permission: "group:view_all" },
    ],
  },

  {
    name: 'Danh mục',
    path: '/category',
    icon: Tag,
    permission: "category:view_all",
  },

  {
    name: 'Giao dịch',
    path: '/transaction',
    icon: Wallet,
    permission: "transaction:view_all",
  },

  {
    name: 'Ngân sách',
    path: '/budget',
    icon: PiggyBank,
    permission: "budget:view_all",
  },

  {
    name: 'Mục tiêu tài chính',
    path: '/goal',
    icon: Target,
    permission: "goal:view_all",
  },

  {
    name: 'Tài khoản & Thẻ',
    path: '/account-hub',
    icon: CreditCard,
    permission: "account:view_all",
    child: [
      { name: 'Tài khoản', path: '/account', icon: Wallet, permission: "account:view_all" },
      { name: 'Thẻ ngân hàng', path: '/card', icon: CreditCard, permission: "card:view_all" },
      { name: 'Tổ chức tài chính', path: '/institution', icon: Landmark, permission: "institution:view_all" },
    ],
  },

  { name: 'Công việc', path: '/tasks', icon: CheckSquare, permission: "user:get_all" },
  { name: 'Loại tài liệu', path: '/document-types', icon: FileText, permission: "document_type:view_all" },
  {
    name: 'Tài chính',
    path: '/finance',
    icon: Wallet, permission: "finance:get_all",
    child: [
      { name: 'Giao dịch', path: '/finance', icon: Wallet, permission: "finance:get_all" },
      { name: 'Danh mục', path: '/finance/categories', icon: Tag, permission: "finance:get_all" },
      { name: 'Báo cáo', path: '/finance/reports', icon: BarChart3, permission: "finance:get_all" },
    ],
  },
  { name: 'Lịch trình', path: '/calendar', icon: CalendarDays, permission: "user:get_all" },
  {
    name: 'Cài đặt',
    path: '/settings',
    icon: Settings,
    permission: "user:get_all",
    child: [
      { name: 'Tài khoản', path: '/settings/account', icon: User, permission: "user:get_all" },
      { name: 'Thông báo', path: '/settings/notifications', icon: Bell, permission: "user:get_all" },
      { name: 'Bảo mật', path: '/settings/security', icon: Lock, permission: "user:get_all" },
    ],
  },
];
