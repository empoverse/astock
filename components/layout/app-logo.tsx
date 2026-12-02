import Link from "next/link";
import { APP_NAME, ORG_SHORT } from "@/lib/constants";
import { cn } from "@/lib/utils";

export function AppLogoMark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "flex size-8 shrink-0 items-center justify-center rounded-lg bg-sidebar-primary text-[10px] font-bold tracking-wide text-sidebar-primary-foreground",
        className,
      )}
      aria-hidden
    >
      SRM
    </span>
  );
}

export function AppLogo({
  href = "/tableau-de-bord",
  onNavigate,
  className,
  showOrg = true,
}: {
  href?: string;
  onNavigate?: () => void;
  className?: string;
  showOrg?: boolean;
}) {
  return (
    <Link
      href={href}
      onClick={onNavigate}
      className={cn(
        "flex min-w-0 items-center gap-2.5 outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring group-data-[collapsible=icon]:size-8 group-data-[collapsible=icon]:justify-center",
        className,
      )}
      aria-label={APP_NAME}
    >
      <AppLogoMark />
      <span className="flex min-w-0 flex-col group-data-[collapsible=icon]:hidden">
        {showOrg ? (
          <span className="truncate text-[10px] font-semibold tracking-[0.16em] text-sidebar-foreground/55 uppercase">
            {ORG_SHORT}
          </span>
        ) : null}
        <span className="truncate text-sm font-semibold leading-tight text-sidebar-foreground">
          Stock
        </span>
      </span>
    </Link>
  );
}
