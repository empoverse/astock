"use client";

import {
  Bar,
  BarChart,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { CONDITION_LABELS } from "@/lib/constants";
import type { EquipmentCondition } from "@/types/database";

const CHART_COLORS = [
  "hsl(var(--chart-1))",
  "hsl(var(--chart-2))",
  "hsl(var(--chart-3))",
  "hsl(var(--chart-4))",
  "hsl(var(--chart-5))",
  "#64748b",
  "#0ea5e9",
  "#22c55e",
];

const CONDITION_COLORS: Record<EquipmentCondition, string> = {
  NEW: "hsl(var(--chart-1))",
  USED_FUNCTIONAL: "hsl(var(--chart-2))",
  USED_DAMAGED: "hsl(var(--destructive))",
};

function toChartData(record: Record<string, number>) {
  return Object.entries(record)
    .filter(([, value]) => value > 0)
    .map(([name, value]) => ({ name, value }));
}

export function CategoryStockChart({
  data,
}: {
  data: Record<string, number>;
}) {
  const chartData = toChartData(data);
  if (chartData.length === 0) {
    return (
      <p className="flex h-[280px] items-center justify-center text-sm text-muted-foreground">
        Aucune donnée de catégorie
      </p>
    );
  }

  return (
    <ResponsiveContainer width="100%" height={280}>
      <PieChart>
        <Pie
          data={chartData}
          dataKey="value"
          nameKey="name"
          cx="50%"
          cy="50%"
          outerRadius={90}
          label={({ name, percent }) =>
            `${name} (${((percent ?? 0) * 100).toFixed(0)}%)`
          }
        >
          {chartData.map((_, index) => (
            <Cell
              key={`cell-cat-${index}`}
              fill={CHART_COLORS[index % CHART_COLORS.length]}
            />
          ))}
        </Pie>
        <Tooltip
          formatter={(value) =>
            new Intl.NumberFormat("fr-MA").format(Number(value ?? 0))
          }
        />
        <Legend />
      </PieChart>
    </ResponsiveContainer>
  );
}

export function WarehouseStockBarChart({
  data,
}: {
  data: Record<string, number>;
}) {
  const chartData = toChartData(data).sort((a, b) => b.value - a.value);

  if (chartData.length === 0) {
    return (
      <p className="flex h-[280px] items-center justify-center text-sm text-muted-foreground">
        Aucune donnée par dépôt
      </p>
    );
  }

  return (
    <ResponsiveContainer width="100%" height={280}>
      <BarChart data={chartData} margin={{ left: 8, right: 8, bottom: 48 }}>
        <XAxis
          dataKey="name"
          tick={{ fontSize: 11 }}
          interval={0}
          angle={-25}
          textAnchor="end"
          height={70}
        />
        <YAxis tick={{ fontSize: 11 }} />
        <Tooltip
          formatter={(value) =>
            new Intl.NumberFormat("fr-MA").format(Number(value ?? 0))
          }
        />
        <Bar dataKey="value" name="Quantité" fill="hsl(var(--chart-1))" radius={4} />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function ConditionStockChart({
  data,
}: {
  data: Record<EquipmentCondition, number>;
}) {
  const chartData = (
    Object.keys(CONDITION_LABELS) as EquipmentCondition[]
  ).map((key) => ({
    name: CONDITION_LABELS[key],
    value: data[key] ?? 0,
    key,
  }));

  const total = chartData.reduce((sum, item) => sum + item.value, 0);
  if (total === 0) {
    return (
      <p className="flex h-[280px] items-center justify-center text-sm text-muted-foreground">
        Aucune donnée par état
      </p>
    );
  }

  return (
    <ResponsiveContainer width="100%" height={280}>
      <PieChart>
        <Pie
          data={chartData}
          dataKey="value"
          nameKey="name"
          cx="50%"
          cy="50%"
          innerRadius={50}
          outerRadius={90}
          label={({ name, percent }) =>
            `${name} (${((percent ?? 0) * 100).toFixed(0)}%)`
          }
        >
          {chartData.map((entry) => (
            <Cell key={entry.key} fill={CONDITION_COLORS[entry.key]} />
          ))}
        </Pie>
        <Tooltip
          formatter={(value) =>
            new Intl.NumberFormat("fr-MA").format(Number(value ?? 0))
          }
        />
        <Legend />
      </PieChart>
    </ResponsiveContainer>
  );
}