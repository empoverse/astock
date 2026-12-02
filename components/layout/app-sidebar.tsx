"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowLeftRight,
  Award,
  Bell,
  Boxes,
  Building2,
  CalendarDays,
  Car,
  ClipboardCheck,
  Cpu,
  Factory,
  FileBarChart,
  FileCheck2,
  FileText,
  LayoutDashboard,
  Package,
  PlusCircle,
  Settings,
  Tags,
  Truck,
  Users,
  UsersRound,
  Wrench,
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
import { NAV_SECTIONS, ROLE_LABELS } from "@/lib/constants";
import type { AppRole, CurrentUser } from "@/types/database";
import { Badge } from "@/components/ui/badge";
import { AppLogo } from "@/components/layout/app-logo";
import { ThemeToggle } from "@/components/layout/theme-toggle";

const ICONS: Record<string, LucideIcon> = {
  LayoutDashboard,
  Bell,
  Package,
  Boxes,
  Tags,
  Award,
  Cpu,
  ArrowLeftRight,
  Truck,
  ClipboardCheck,
  Factory,
  FileBarChart,
  Wrench,
  CalendarDays,
  UsersRound,
  Car,
  FileCheck2,
  PlusCircle,
  FileText,
  Users,
  Building2,
  Settings,
};

function canSee(roles: AppRole[], allowed: AppRole[]) {
  if (roles.includes("ADMIN")) return true;
  return allowed.some((r) => roles.includes(r));
}

export function AppSidebar({ user }: { user: CurrentUser }) {
  const pathname = usePathname();
  const { isMobile, setOpenMobile } = useSidebar();

  const sections = NAV_SECTIONS.map((section) => ({
    ...section,
    items: section.items.filter((item) => canSee(user.roles, item.roles)),
  })).filter((section) => section.items.length > 0);

  function closeMobileNav() {
    if (isMobile) setOpenMobile(false);
  }

  return (
    <Sidebar collapsible="offcanvas">
      <SidebarHeader className="border-b border-sidebar-border px-3 py-3">
        <AppLogo onNavigate={closeMobileNav} />
      </SidebarHeader>
      <SidebarContent>
        {sections.map((section) => (
          <SidebarGroup key={section.id}>
            <SidebarGroupLabel>{section.label}</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {section.items.map((item) => {
                  const Icon = ICONS[item.icon] ?? Package;
                  const active =
                    pathname === item.href ||
                    (item.href !== "/tableau-de-bord" &&
                      pathname.startsWith(`${item.href}/`));
                  return (
                    <SidebarMenuItem key={`${section.id}-${item.href}`}>
                      <SidebarMenuButton
                        asChild
                        isActive={active}
                        tooltip={item.title}
                      >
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
        ))}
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
