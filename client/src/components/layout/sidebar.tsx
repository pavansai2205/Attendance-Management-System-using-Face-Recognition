'use client';

import {
  SidebarContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarSeparator,
} from '@/components/ui/sidebar';
import {
  LayoutDashboard,
  Users,
  BarChart3,
  Settings,
  CheckCircle,
  Camera,
  CalendarDays,
  GraduationCap,
  QrCode
} from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';


const allMenuItems = [
  { href: '/', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/attendance', label: 'Attendance', icon: Camera, roles: ['instructor'] },
  { href: '/qr', label: 'QR Generator', icon: QrCode, roles: ['instructor'] },
  { href: '/timetable', label: 'Timetable', icon: CalendarDays, roles: ['instructor', 'student'] },
  { href: '/students', label: 'Students', icon: Users, roles: ['instructor'] },
  { href: '/reports', label: 'Reports', icon: BarChart3, roles: ['instructor'] },
  { href: '/marks', label: 'Marks', icon: GraduationCap, roles: ['instructor'] },
  { href: '/settings', label: 'Settings', icon: Settings },
];

export function AppSidebar() {
  const pathname = usePathname();
  const { user } = useAuth();

  const role = user?.role;

  if (!user || !role) return null; // Don't render sidebar if user or role is not loaded

  const menuItems = allMenuItems.filter(item => {
    if (!item.roles) return true; // Item is for all roles
    return item.roles.includes(role);
  });

  return (
    <>
      <SidebarHeader>
        <div className="flex items-center gap-2 p-2">
          <CheckCircle className="size-8 text-primary" />
          <h1 className="text-xl font-semibold text-sidebar-foreground">
            AttendX
          </h1>
        </div>
      </SidebarHeader>
      <SidebarSeparator />
      <SidebarContent>
        <SidebarMenu>
          {menuItems.map((item) => {
            const href = item.href;
            return (
              <SidebarMenuItem key={item.label}>
                <SidebarMenuButton
                  asChild
                  isActive={pathname === href || (href !== '/' && pathname.startsWith(href))}
                  tooltip={item.label}
                >
                  <Link href={href}>
                    <item.icon />
                    <span>{item.label}</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            );
          })}
        </SidebarMenu>
      </SidebarContent>
    </>
  );
}
