import { connection } from "next/server";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { AppSidebar } from "@/components/layout/app-sidebar";
import { AppHeader } from "@/components/layout/app-header";
import { MobileBottomNav } from "@/components/layout/mobile-bottom-nav";
import { ModuleContextBar } from "@/components/layout/module-context-bar";
import { NotificationRealtimeProvider } from "@/components/notifications/notification-realtime-provider";
import { PushEnableBanner } from "@/components/notifications/push-enable-banner";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Force request-time rendering for cookies/auth + live inventory data.
  await connection();

  const user = await getCurrentUser();
  if (!user) redirect("/connexion");

  if (user.profile && !user.profile.is_active) {
    redirect("/connexion");
  }

  return (
    <NotificationRealtimeProvider userId={user.id}>
      <SidebarProvider>
        <AppSidebar user={user} />
        <SidebarInset className="min-w-0 overflow-x-hidden">
          <AppHeader user={user} />
          <div className="mx-auto w-full min-w-0 max-w-[1600px] flex-1 px-3 py-4 pb-[calc(5.5rem+env(safe-area-inset-bottom))] sm:px-4 md:p-6 md:pb-6">
            <ModuleContextBar />
            <PushEnableBanner />
            {children}
          </div>
          <MobileBottomNav roles={user.roles} />
        </SidebarInset>
      </SidebarProvider>
    </NotificationRealtimeProvider>
  );
}
