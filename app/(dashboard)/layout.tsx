import { connection } from "next/server";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { AppSidebar } from "@/components/layout/app-sidebar";
import { AppHeader } from "@/components/layout/app-header";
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
    <SidebarProvider>
      <AppSidebar user={user} />
      <SidebarInset className="min-w-0 overflow-x-hidden">
        <AppHeader user={user} />
        <div className="safe-pb mx-auto w-full min-w-0 max-w-[1600px] flex-1 space-y-0 px-3 py-4 sm:px-4 md:p-6">
          {children}
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}
