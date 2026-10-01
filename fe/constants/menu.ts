import { ElementType } from "react";
import {
  LayoutDashboard,
  ArrowLeftRight,
  Database,
  Tag,
  Wallet,
  Filter,
  CalendarDays,
  Users,
  CreditCard,
  Landmark,
  FileText,
  User,
  Lock,
  Bell,
  Settings,
  ShieldCheck,
  BookOpen,
  MessageCircle,
} from "lucide-react";

export interface MenuItem {
  name: string;
  icon?: ElementType | string;
  path: string;
  child?: MenuItem[];
  permission?: string;
}

export interface NavSection {
  title?: string;
  items: MenuItem[];
}

export const navSections: NavSection[] = [
  {
    items: [
      {
        name: "Tổng quan",
        path: "/dashboard",
        icon: LayoutDashboard,
        permission: "user:get_all",
      },
    ],
  },
  {
    title: "TÀI CHÍNH",
    items: [
      {
        name: "Tất cả giao dịch",
        path: "/transaction",
        icon: ArrowLeftRight,
        permission: "transaction:view_all",
      },
      {
        name: "Hạn mức & Quỹ tiền",
        path: "/goal",
        icon: Database,
        permission: "goal:view_all",
      },
      {
        name: "Danh mục chi tiêu",
        path: "/category",
        icon: Tag,
        permission: "category:view_all",
      },
      {
        name: "Ngân sách",
        path: "/budget",
        icon: Wallet,
        permission: "budget:view_all",
      },
      {
        name: "Tài khoản & Thẻ",
        path: "/account-hub",
        icon: CreditCard,
        permission: "account:view_all",
        child: [
          {
            name: "Tài khoản",
            path: "/account",
            icon: Wallet,
            permission: "account:view_all",
          },
          {
            name: "Thẻ ngân hàng",
            path: "/card",
            icon: CreditCard,
            permission: "card:view_all",
          },
          {
            name: "Tổ chức tài chính",
            path: "/institution",
            icon: Landmark,
            permission: "institution:view_all",
          },
        ],
      },
      {
        name: "Tài chính nhóm",
        path: "/group-management",
        icon: Users,
        permission: "group:view_all",
        child: [
          {
            name: "Danh sách nhóm",
            path: "/group",
            icon: Users,
            permission: "group:view_all",
          },
          {
            name: "Lời mời tham gia",
            path: "/invitations",
            icon: Bell,
            permission: "group:view_all",
          },
        ],
      },
    ],
  },
  {
    title: "CÔNG VIỆC",
    items: [
      {
        name: "Công việc",
        path: "/tasks",
        icon: Filter,
        permission: "user:get_all",
      },
      {
        name: "Kế hoạch",
        path: "/calendar",
        icon: CalendarDays,
        permission: "user:get_all",
      },
    ],
  },
  {
    title: "HỆ THỐNG",
    items: [
      {
        name: "Hướng dẫn sử dụng",
        path: "/instructions",
        icon: BookOpen,
      },
      {
        name: "Quản lý truy cập",
        path: "/access-management",
        icon: ShieldCheck,
        permission: "user:get_all",
        child: [
          {
            name: "Người dùng",
            path: "/user",
            icon: User,
            permission: "user:get_all",
          },
          {
            name: "Vai trò",
            path: "/role",
            icon: Lock,
            permission: "user:get_all",
          },
          {
            name: "Quyền",
            path: "/permission",
            icon: Lock,
            permission: "user:get_all",
          },
        ],
      },
      {
        name: "Loại tài liệu",
        path: "/document-types",
        icon: FileText,
        permission: "document_type:view_all",
      },
      {
        name: "Nhận xét của tôi",
        path: "/comments",
        icon: MessageCircle,
        permission: "comment:view_all",
      },
      {
        name: "Cài đặt",
        path: "/settings",
        icon: Settings,
        permission: "user:get_all",
        child: [
          {
            name: "Tài khoản",
            path: "/settings/account",
            icon: User,
            permission: "user:get_all",
          },
          {
            name: "Thông báo",
            path: "/settings/notifications",
            icon: Bell,
            permission: "user:get_all",
          },
          {
            name: "Bảo mật",
            path: "/settings/security",
            icon: Lock,
            permission: "user:get_all",
          },
        ],
      },
    ],
  },
];

// Flatten for backwards compatibility (e.g. Header breadcrumbs)
export const navItems: MenuItem[] = navSections.flatMap(
  (section) => section.items,
);
