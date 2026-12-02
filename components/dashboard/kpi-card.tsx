import type { LucideIcon } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";

export function KpiCard({
  title,
  value,
  description,
  icon: Icon,
  className,
}: {
  title: string;
  value: string | number;
  description?: string;
  icon?: LucideIcon;
  className?: string;
}) {
  return (
    <Card className={cn("min-w-0", className)}>
      <CardHeader className="flex flex-row items-start justify-between gap-2 space-y-0 pb-2">
        <CardTitle className="text-sm leading-snug font-medium text-balance">
          {title}
        </CardTitle>
        {Icon ? (
          <Icon className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
        ) : null}
      </CardHeader>
      <CardContent>
        <div className="text-xl font-bold tabular-nums sm:text-2xl">{value}</div>
        {description ? (
          <CardDescription className="mt-1 text-pretty">{description}</CardDescription>
        ) : null}
      </CardContent>
    </Card>
  );
}