"use client";
// Woo sales bot card (UI SDK): daily totals and top orders from the daily-sales botflow.
import type { EveToolPart } from "eve/react";
import type { AgentToolCardProps } from "../../../../../core/renderer/agent-ui-registry";
import { Card, Rows } from "../../../../../core/renderer/ui-sdk-card";

type TopOrder = { id: number; status: string; total: number; payment: string; items: number };
type DailySales = {
  date?: string;
  currency?: string;
  summary?: { revenue: number; orders: number; items: number; averageOrder: number; refunds: number };
  topOrders?: TopOrder[];
};

// Card data may arrive as the value itself or wrapped as { value }.
function unwrap(value: unknown): DailySales {
  if (value && typeof value === "object" && "value" in value) return (value as { value: DailySales }).value;
  return (value ?? {}) as DailySales;
}

export function isDailySalesCard(part: EveToolPart) {
  return part.name === "daily-sales" && part.state === "completed";
}

function money(amount: number | undefined, currency?: string) {
  const n = amount ?? 0;
  if (!currency) return n.toFixed(2);
  try {
    return new Intl.NumberFormat(undefined, { style: "currency", currency }).format(n);
  } catch {
    return `${currency} ${n.toFixed(2)}`;
  }
}

const capitalize = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s);

export function DailySalesCard({ part }: AgentToolCardProps) {
  const data = unwrap(part.output);
  const s = data.summary;
  const orders = data.topOrders ?? [];

  return (
    <>
      <Card title={`Daily sales · ${data.date ?? ""}`}>
        <Rows
          rows={[
            ["Revenue", money(s?.revenue, data.currency)],
            ["Orders", String(s?.orders ?? 0)],
            ["Items", String(s?.items ?? 0)],
            ["Avg order", money(s?.averageOrder, data.currency)],
            ["Refunds", s?.refunds ? money(s.refunds, data.currency) : undefined],
          ]}
        />
      </Card>

      <Card title="Top orders">
        {orders.length ? (
          <Rows
            rows={orders.map((o) => [
              `#${o.id} · ${capitalize(o.status)} · ${o.payment} · ${o.items} item${o.items === 1 ? "" : "s"}`,
              money(o.total, data.currency),
            ])}
          />
        ) : (
          <p style={{ color: "var(--muted-foreground)" }}>No orders on this day.</p>
        )}
      </Card>
    </>
  );
}