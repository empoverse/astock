"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowLeftRight,
  Boxes,
  Building2,
  ClipboardList,
  Cpu,
  Factory,
  FileBarChart,
  FileText,
  LayoutDashboard,
  Package,
  Settings,
  Tags,
  Truck,
  Users,
  type LucideIcon,
} from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  useSidebar,
} from "@/components/ui/sidebar";
import { NAV_ITEMS, ROLE_LABELS } from "@/lib/constants";
import type { AppRole, CurrentUser } from "@/types/database";
import { Badge } from "@/components/ui/badge";
import { AppLogo } from "@/components/layout/app-logo";
import { ThemeToggle } from "@/components/layout/theme-toggle";

const ICONS: Record<string, LucideIcon> = {
  LayoutDashboard,
  Package,
  Boxes,
  Tags,
  Cpu,
  ArrowLeftRight,
  Truck,
  Building2,
  Factory,
  ClipboardList,
  FileBarChart,
  FileText,
  Users,
  Settings,
};

export function AppSidebar({ user }: { user: CurrentUser }) {
  const pathname = usePathname();
  const { isMobile, setOpenMobile } = useSidebar();

  const items = NAV_ITEMS.filter((item) =>
    item.roles.some(
      (role) => user.roles.includes("ADMIN") || user.roles.includes(role as AppRole),
    ),
  );

  function closeMobileNav() {
    if (isMobile) setOpenMobile(false);
  }

  return (
    <Sidebar collapsible="offcanvas">
      <SidebarHeader className="border-b border-sidebar-border px-3 py-3">
        <AppLogo onNavigate={closeMobileNav} />
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Navigation</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {items.map((item) => {
                const Icon = ICONS[item.icon] ?? Package;
                const active =
                  pathname === item.href || pathname.startsWith(`${item.href}/`);
                return (
                  <SidebarMenuItem key={item.href}>
                    <SidebarMenuButton asChild isActive={active} tooltip={item.title}>
                      <Link href={item.href} onClick={closeMobileNav}>
                        <Icon />
                        <span>{item.title}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter className="safe-pb border-t border-sidebar-border p-3">
        <ThemeToggle />
        <div className="flex min-w-0 flex-col gap-1 px-1">
          <p className="truncate text-sm font-medium">
            {user.profile?.full_name ?? user.email}
          </p>
          <div className="flex flex-wrap gap-1">
            {user.roles.map((role) => (
              <Badge key={role} variant="secondary" className="text-[10px]">
                {ROLE_LABELS[role]}
              </Badge>
            ))}
          </div>
        </div>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}
