import type { Metadata } from "next";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeftRight,
  Boxes,
  Cpu,
  Package,
  Truck,
  Warehouse,
} from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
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
import { getDashboardStats } from "@/lib/data/dashboard";
import { CONDITION_LABELS, MOVEMENT_TYPE_LABELS } from "@/lib/constants";
import { formatDateTime, formatQuantity } from "@/lib/format";
import type { EquipmentCondition } from "@/types/database";

export const metadata: Metadata = {
  title: "Tableau de bord",
};

export default async function TableauDeBordPage() {
  const stats = await getDashboardStats();

  return (
    <div className="space-y-6">
      <PageHeader
        title="Tableau de bord"
        description="Vue d'ensemble du stock SRM-TTA : indicateurs, graphiques et alertes."
      />

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        <KpiCard
          title="Articles actifs"
          value={stats.totalArticles}
          icon={Boxes}
        />
        <KpiCard
          title="Unités équipement"
          value={stats.totalEquipmentUnits}
          icon={Cpu}
        />
        <KpiCard
          title="Dépôts actifs"
          value={stats.warehouseCount}
          icon={Warehouse}
        />
        <KpiCard
          title="Quantité totale"
          value={formatQuantity(stats.totalQuantity)}
          icon={Package}
        />
        <KpiCard
          title="Stock principal"
          value={formatQuantity(stats.primaryStock)}
          description="Dépôts de type principal"
        />
        <KpiCard
          title="Stock agences"
          value={formatQuantity(stats.agencyStock)}
          description="Dépôts rattachés aux agences"
        />
        <KpiCard
          title="Transferts en cours"
          value={stats.pendingTransferCount}
          icon={Truck}
        />
        <KpiCard
          title="Alertes stock bas"
          value={stats.lowStockAlertCount}
          icon={AlertTriangle}
          className={
            stats.lowStockAlertCount > 0 ? "border-destructive/40" : undefined
          }
        />
      </section>

      <div className="grid gap-3 sm:grid-cols-3 sm:gap-4">
        {(Object.keys(CONDITION_LABELS) as EquipmentCondition[]).map((key) => (
          <KpiCard
            key={key}
            title={CONDITION_LABELS[key]}
            value={formatQuantity(stats.byCondition[key] ?? 0)}
          />
        ))}
      </div>

      <section className="grid gap-4 lg:grid-cols-3">
        <Card className="min-w-0 overflow-hidden">
          <CardHeader>
            <CardTitle>Stock par catégorie</CardTitle>
            <CardDescription>Répartition des quantités en stock</CardDescription>
          </CardHeader>
          <CardContent className="min-w-0">
            <CategoryStockChart data={stats.byCategory} />
          </CardContent>
        </Card>
        <Card className="min-w-0 overflow-hidden">
          <CardHeader>
            <CardTitle>Stock par dépôt</CardTitle>
            <CardDescription>Quantités par entrepôt</CardDescription>
          </CardHeader>
          <CardContent className="min-w-0">
            <WarehouseStockBarChart data={stats.byWarehouse} />
          </CardContent>
        </Card>
        <Card className="min-w-0 overflow-hidden">
          <CardHeader>
            <CardTitle>Stock par état</CardTitle>
            <CardDescription>Neuf, occasion, endommagé</CardDescription>
          </CardHeader>
          <CardContent className="min-w-0">
            <ConditionStockChart data={stats.byCondition} />
          </CardContent>
        </Card>
      </section>

      <div className="grid gap-4 xl:grid-cols-2">
        <Card className="min-w-0 overflow-hidden">
          <CardHeader className="flex flex-col gap-3 space-y-0 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <CardTitle>Mouvements récents</CardTitle>
              <CardDescription>Dix derniers enregistrements</CardDescription>
            </div>
            <Button variant="outline" size="sm" className="w-full sm:w-auto" asChild>
              <Link href="/mouvements">Voir tout</Link>
            </Button>
          </CardHeader>
          <CardContent>
            {stats.recentMovements.length === 0 ? (
              <EmptyState
                title="Aucun mouvement"
                description="Les mouvements de stock apparaîtront ici."
                icon={ArrowLeftRight}
              />
            ) : (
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
                      <TableCell className="font-medium">{m.reference}</TableCell>
                      <TableCell className="text-sm">
                        {MOVEMENT_TYPE_LABELS[m.movement_type]}
                      </TableCell>
                      <TableCell>{m.warehouse_name}</TableCell>
                      <TableCell className="text-muted-foreground text-sm">
                        {formatDateTime(m.movement_date)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        <Card className="min-w-0 overflow-hidden">
          <CardHeader className="flex flex-col gap-3 space-y-0 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <CardTitle>Transferts en attente</CardTitle>
              <CardDescription>Demandes non finalisées</CardDescription>
            </div>
            <Button variant="outline" size="sm" className="w-full sm:w-auto" asChild>
              <Link href="/transferts">Voir tout</Link>
            </Button>
          </CardHeader>
          <CardContent>
            {stats.pendingTransfers.length === 0 ? (
              <EmptyState
                title="Aucun transfert en cours"
                description="Les demandes de transfert apparaîtront ici."
                icon={Truck}
              />
            ) : (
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
                      <TableCell className="text-muted-foreground text-sm">
                        {formatDateTime(t.created_at)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>

      <Card className="min-w-0 overflow-hidden">
        <CardHeader className="flex flex-col gap-3 space-y-0 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <CardTitle>Articles sous seuil minimum</CardTitle>
            <CardDescription>Alertes de réapprovisionnement</CardDescription>
          </div>
          <Button variant="outline" size="sm" className="w-full sm:w-auto" asChild>
            <Link href="/articles">Catalogue</Link>
          </Button>
        </CardHeader>
        <CardContent>
          {stats.lowStock.length === 0 ? (
            <EmptyState
              title="Aucune alerte"
              description="Tous les articles sont au-dessus du seuil minimum."
              icon={AlertTriangle}
            />
          ) : (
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
                    <TableCell className="font-medium">{row.designation}</TableCell>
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
          )}
        </CardContent>
      </Card>
    </div>
  );
}