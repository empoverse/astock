import type { Metadata } from "next";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeftRight,
  Boxes,
  Package,
  Truck,
} from "lucide-react";
import { QuickActions } from "@/components/dashboard/quick-actions";
import { KpiCard } from "@/components/dashboard/kpi-card";
import {
  CategoryStockChart,
  ConditionStockChart,
  WarehouseStockBarChart,
} from "@/components/dashboard/charts";
import { EmptyState } from "@/components/shared/empty-state";
import { TransferStatusBadge } from "@/components/shared/status-badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { getCurrentUser } from "@/lib/auth";
import { getDashboardStats } from "@/lib/data/dashboard";
import { MOVEMENT_TYPE_LABELS } from "@/lib/constants";
import { formatDateTime, formatQuantity } from "@/lib/format";

export const metadata: Metadata = {
  title: "Accueil",
};

function greetingLabel(date: Date) {
  const h = date.getHours();
  if (h < 12) return "Bonjour";
  if (h < 18) return "Bon après-midi";
  return "Bonsoir";
}

export default async function TableauDeBordPage() {
  const [user, stats] = await Promise.all([
    getCurrentUser(),
    getDashboardStats(),
  ]);

  const now = new Date();
  const dateLabel = new Intl.DateTimeFormat("fr-FR", {
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(now);
  const firstName =
    user?.profile?.full_name?.trim().split(/\s+/)[0] ??
    user?.email?.split("@")[0] ??
    "";

  return (
    <div className="space-y-5 md:space-y-6">
      <section className="space-y-1">
        <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
          {dateLabel}
        </p>
        <h2 className="text-xl font-semibold tracking-tight sm:text-2xl">
          {`${greetingLabel(now)}${firstName ? `, ${firstName}` : ""}`}
        </h2>
        <p className="text-sm text-muted-foreground">
          Vue globale — stock et interventions restent dans des modules séparés.
        </p>
      </section>

      <QuickActions roles={user?.roles ?? []} />

      <section className="grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-4">
        <KpiCard
          title="Quantité"
          value={formatQuantity(stats.totalQuantity)}
          icon={Package}
          className="gap-0 py-3 **:data-[slot=card-header]:pb-1"
        />
        <KpiCard
          title="Articles"
          value={stats.totalArticles}
          icon={Boxes}
          className="gap-0 py-3 **:data-[slot=card-header]:pb-1"
        />
        <KpiCard
          title="Transferts"
          value={stats.pendingTransferCount}
          icon={Truck}
          className="gap-0 py-3 **:data-[slot=card-header]:pb-1"
        />
        <KpiCard
          title="Alertes"
          value={stats.lowStockAlertCount}
          icon={AlertTriangle}
          className={
            stats.lowStockAlertCount > 0
              ? "gap-0 border-destructive/40 py-3 **:data-[slot=card-header]:pb-1"
              : "gap-0 py-3 **:data-[slot=card-header]:pb-1"
          }
        />
      </section>

      {(stats.pendingTransferCount > 0 || stats.lowStockAlertCount > 0) && (
        <section className="space-y-2">
          <h2 className="text-sm font-semibold tracking-tight">À traiter</h2>
          <div className="space-y-2">
            {stats.pendingTransferCount > 0 ? (
              <Link
                href="/transferts"
                className="flex items-center gap-3 rounded-xl border bg-card p-3 touch-manipulation hover:bg-muted/50"
              >
                <Truck className="size-5 shrink-0 text-muted-foreground" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium">
                    {stats.pendingTransferCount} transfert
                    {stats.pendingTransferCount > 1 ? "s" : ""} en cours
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Approbation, transit ou réception
                  </p>
                </div>
              </Link>
            ) : null}
            {stats.lowStockAlertCount > 0 ? (
              <Link
                href="/articles"
                className="flex items-center gap-3 rounded-xl border border-destructive/30 bg-card p-3 touch-manipulation hover:bg-muted/50"
              >
                <AlertTriangle className="size-5 shrink-0 text-destructive" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium">
                    {stats.lowStockAlertCount} alerte
                    {stats.lowStockAlertCount > 1 ? "s" : ""} stock bas
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Articles sous le seuil minimum
                  </p>
                </div>
              </Link>
            ) : null}
          </div>
        </section>
      )}

      <section className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold tracking-tight">
            Activité récente
          </h2>
          <Button variant="ghost" size="sm" asChild>
            <Link href="/mouvements">Tout voir</Link>
          </Button>
        </div>
        {stats.recentMovements.length === 0 ? (
          <EmptyState
            title="Aucun mouvement"
            description="Les mouvements de stock apparaîtront ici."
            icon={ArrowLeftRight}
          />
        ) : (
          <>
            <ul className="divide-y rounded-xl border md:hidden">
              {stats.recentMovements.slice(0, 6).map((m) => (
                <li key={m.id}>
                  <Link
                    href={`/mouvements/${m.id}`}
                    className="flex flex-col gap-0.5 px-3 py-3 touch-manipulation active:bg-muted/50"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-sm font-medium">
                        {m.reference}
                      </span>
                      <span className="shrink-0 text-[11px] text-muted-foreground">
                        {formatDateTime(m.movement_date)}
                      </span>
                    </div>
                    <p className="truncate text-xs text-muted-foreground">
                      {MOVEMENT_TYPE_LABELS[m.movement_type]} ·{" "}
                      {m.warehouse_name}
                    </p>
                  </Link>
                </li>
              ))}
            </ul>
            <Card className="hidden min-w-0 overflow-hidden md:block">
              <CardContent className="pt-4">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Réf.</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Dépôt</TableHead>
                      <TableHead>Date</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {stats.recentMovements.map((m) => (
                      <TableRow key={m.id}>
                        <TableCell className="font-medium">
                          <Link
                            href={`/mouvements/${m.id}`}
                            className="hover:underline"
                          >
                            {m.reference}
                          </Link>
                        </TableCell>
                        <TableCell className="text-sm">
                          {MOVEMENT_TYPE_LABELS[m.movement_type]}
                        </TableCell>
                        <TableCell>{m.warehouse_name}</TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {formatDateTime(m.movement_date)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </>
        )}
      </section>

      <section className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold tracking-tight">
            Transferts en attente
          </h2>
          <Button variant="ghost" size="sm" asChild>
            <Link href="/transferts">Tout voir</Link>
          </Button>
        </div>
        {stats.pendingTransfers.length === 0 ? (
          <EmptyState
            title="Aucun transfert en cours"
            description="Les demandes de transfert apparaîtront ici."
            icon={Truck}
          />
        ) : (
          <>
            <ul className="divide-y rounded-xl border md:hidden">
              {stats.pendingTransfers.slice(0, 5).map((t) => (
                <li key={t.id}>
                  <Link
                    href={`/transferts/${t.id}`}
                    className="flex items-center justify-between gap-3 px-3 py-3 touch-manipulation active:bg-muted/50"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">
                        {t.reference}
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        {formatDateTime(t.created_at)}
                      </p>
                    </div>
                    <TransferStatusBadge status={t.status} />
                  </Link>
                </li>
              ))}
            </ul>
            <Card className="hidden min-w-0 overflow-hidden md:block">
              <CardContent className="pt-4">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Réf.</TableHead>
                      <TableHead>Statut</TableHead>
                      <TableHead>Créé le</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {stats.pendingTransfers.map((t) => (
                      <TableRow key={t.id}>
                        <TableCell>
                          <Link
                            href={`/transferts/${t.id}`}
                            className="font-medium hover:underline"
                          >
                            {t.reference}
                          </Link>
                        </TableCell>
                        <TableCell>
                          <TransferStatusBadge status={t.status} />
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {formatDateTime(t.created_at)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </>
        )}
      </section>

      <details className="group rounded-xl border bg-card open:pb-2">
        <summary className="cursor-pointer list-none px-4 py-3 text-sm font-semibold tracking-tight marker:content-none [&::-webkit-details-marker]:hidden">
          Graphiques{" "}
          <span className="font-normal text-muted-foreground group-open:hidden">
            (afficher)
          </span>
          <span className="hidden font-normal text-muted-foreground group-open:inline">
            (masquer)
          </span>
        </summary>
        <div className="grid gap-4 border-t p-3 lg:grid-cols-3">
          <Card className="min-w-0 overflow-hidden border-0 shadow-none">
            <CardHeader className="px-1 pt-1">
              <CardTitle className="text-sm">Par catégorie</CardTitle>
              <CardDescription>Répartition des quantités</CardDescription>
            </CardHeader>
            <CardContent className="min-w-0 px-0">
              <CategoryStockChart data={stats.byCategory} />
            </CardContent>
          </Card>
          <Card className="min-w-0 overflow-hidden border-0 shadow-none">
            <CardHeader className="px-1 pt-1">
              <CardTitle className="text-sm">Par dépôt</CardTitle>
              <CardDescription>Quantités par entrepôt</CardDescription>
            </CardHeader>
            <CardContent className="min-w-0 px-0">
              <WarehouseStockBarChart data={stats.byWarehouse} />
            </CardContent>
          </Card>
          <Card className="min-w-0 overflow-hidden border-0 shadow-none">
            <CardHeader className="px-1 pt-1">
              <CardTitle className="text-sm">Par état</CardTitle>
              <CardDescription>Neuf, occasion, endommagé</CardDescription>
            </CardHeader>
            <CardContent className="min-w-0 px-0">
              <ConditionStockChart data={stats.byCondition} />
            </CardContent>
          </Card>
        </div>
      </details>

      {stats.lowStock.length > 0 ? (
        <Card className="min-w-0 overflow-hidden">
          <CardHeader className="flex flex-col gap-3 space-y-0 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <CardTitle className="text-base">Stock bas</CardTitle>
              <CardDescription>Sous le seuil minimum</CardDescription>
            </div>
            <Button
              variant="outline"
              size="sm"
              className="w-full sm:w-auto"
              asChild
            >
              <Link href="/articles">Catalogue</Link>
            </Button>
          </CardHeader>
          <CardContent>
            <ul className="divide-y md:hidden">
              {stats.lowStock.map((row, i) => (
                <li
                  key={`${row.designation}-${i}`}
                  className="flex items-center justify-between gap-3 py-2.5"
                >
                  <span className="min-w-0 truncate text-sm font-medium">
                    {row.designation}
                  </span>
                  <span className="shrink-0 text-sm tabular-nums text-destructive">
                    {formatQuantity(row.quantity)} / {formatQuantity(row.min)}
                  </span>
                </li>
              ))}
            </ul>
            <div className="hidden md:block">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Article</TableHead>
                    <TableHead className="text-right">Quantité</TableHead>
                    <TableHead className="text-right">Seuil min.</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {stats.lowStock.map((row, i) => (
                    <TableRow key={`${row.designation}-${i}`}>
                      <TableCell className="font-medium">
                        {row.designation}
                      </TableCell>
                      <TableCell className="text-right text-destructive">
                        {formatQuantity(row.quantity)}
                      </TableCell>
                      <TableCell className="text-right text-muted-foreground">
                        {formatQuantity(row.min)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
