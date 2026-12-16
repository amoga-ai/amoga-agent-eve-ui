"use client";
// Woo sales bot UI: registers the daily-sales card with the core agent UI registry.
import type { AgentUi } from "../../../../../core/renderer/agent-ui-registry";
import { DailySalesCard, isDailySalesCard } from "./daily-sales-card";

export const wooSalesUi: AgentUi = {
  id: "woo-sales",
  matchesTool: isDailySalesCard,
  ToolCard: DailySalesCard,
};