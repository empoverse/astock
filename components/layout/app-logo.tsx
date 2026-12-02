import Image from "next/image";
import Link from "next/link";
import { APP_NAME, ORG_SHORT } from "@/lib/constants";
import { cn } from "@/lib/utils";

export function AppLogoMark({
  className,
  size = 32,
}: {
  className?: string;
  size?: number;
}) {
  return (
    <Image
      src="/brand/srm-pilot.png"
      alt=""
      width={size}
      height={size}
      className={cn(
        "size-8 shrink-0 rounded-lg bg-black object-contain",
        className,
      )}
      priority
      aria-hidden
    />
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
          Pilot
        </span>
      </span>
    </Link>
  );
}
