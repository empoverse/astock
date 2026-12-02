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
} from "@/components/ui/sidebar";
import { APP_NAME, NAV_ITEMS, ORG_SHORT, ROLE_LABELS } from "@/lib/constants";
import type { AppRole, CurrentUser } from "@/types/database";
import { Badge } from "@/components/ui/badge";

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
  Users,
  Settings,
};

export function AppSidebar({ user }: { user: CurrentUser }) {
  const pathname = usePathname();

  const items = NAV_ITEMS.filter((item) =>
    item.roles.some(
      (role) => user.roles.includes("ADMIN") || user.roles.includes(role as AppRole),
    ),
  );

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="border-b border-sidebar-border px-4 py-4">
        <Link href="/tableau-de-bord" className="flex flex-col gap-0.5">
          <span className="text-xs font-semibold tracking-[0.18em] text-sidebar-foreground/60 uppercase">
            {ORG_SHORT}
          </span>
          <span className="text-base font-semibold text-sidebar-foreground">
            {APP_NAME}
          </span>
        </Link>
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
                      <Link href={item.href}>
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
      <SidebarFooter className="border-t border-sidebar-border p-3">
        <div className="flex flex-col gap-1 px-1">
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
