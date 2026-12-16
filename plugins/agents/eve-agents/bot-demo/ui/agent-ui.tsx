"use client";
// Demo bot UI: registers the leave-request card with the core agent UI registry.
import type { AgentUi } from "../../../../../core/renderer/agent-ui-registry";
import { isLeaveRequestCard, LeaveRequestCard } from "./leave-request-card";

export const botDemoUi: AgentUi = {
  id: "bot-demo",
  matchesTool: isLeaveRequestCard,
  ToolCard: LeaveRequestCard,
};