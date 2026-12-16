"use client";
// Woo sales bot card: daily totals and top orders from the daily-sales botflow.
import type { EveToolPart } from "eve/react";
import type { AgentToolCardProps } from "../../../../../core/renderer/agent-ui-registry";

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

function Tile({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-md border border-border bg-muted/30 px-3 py-2">
      <p className="text-[11px] text-muted-foreground">{label}</p>
      <p className="text-base font-semibold">{value}</p>
    </div>
  );
}

export function DailySalesCard({ part }: AgentToolCardProps) {
  const data = unwrap(part.output);
  const s = data.summary;
  const orders = data.topOrders ?? [];

  return (
    <div className="my-2 w-full max-w-2xl space-y-3 rounded-lg border border-border bg-background p-4 shadow-sm">
      <p className="text-sm font-semibold">Daily sales · {data.date}</p>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Tile label="Revenue" value={money(s?.revenue, data.currency)} />
        <Tile label="Orders" value={s?.orders ?? 0} />
        <Tile label="Items" value={s?.items ?? 0} />
        <Tile label="Avg order" value={money(s?.averageOrder, data.currency)} />
      </div>

      {s?.refunds ? <p className="text-xs text-muted-foreground">Refunds: {money(s.refunds, data.currency)}</p> : null}

      {orders.length ? (
        <div className="overflow-x-auto">
          <p className="mb-1 text-xs font-medium text-muted-foreground">Top orders</p>
          <table className="w-full text-sm">
            <thead className="text-left text-xs text-muted-foreground">
              <tr>
                <th className="py-1 pr-3 font-medium">Order</th>
                <th className="py-1 pr-3 font-medium">Status</th>
                <th className="py-1 pr-3 font-medium">Payment</th>
                <th className="py-1 pr-3 text-right font-medium">Items</th>
                <th className="py-1 text-right font-medium">Total</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr className="border-t border-border/60" key={o.id}>
                  <td className="py-1 pr-3">#{o.id}</td>
                  <td className="py-1 pr-3 capitalize">{o.status}</td>
                  <td className="py-1 pr-3">{o.payment}</td>
                  <td className="py-1 pr-3 text-right">{o.items}</td>
                  <td className="py-1 text-right font-medium">{money(o.total, data.currency)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">No orders on this day.</p>
      )}
    </div>
  );
}