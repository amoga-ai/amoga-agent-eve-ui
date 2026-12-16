"use client";
// Demo bot card (UI SDK): shows the leave request created by the leave-approval botflow.
import type { EveToolPart } from "eve/react";
import type { AgentToolCardProps } from "../../../../../core/renderer/agent-ui-registry";
import { Card, Rows } from "../../../../../core/renderer/ui-sdk-card";

type LeaveRequest = { id?: string; type?: string; from?: string; days?: number; status?: string };

// Card data may arrive as the value itself or wrapped as { value }.
function unwrap(value: unknown): LeaveRequest {
  if (value && typeof value === "object" && "value" in value) return (value as { value: LeaveRequest }).value;
  return (value ?? {}) as LeaveRequest;
}

export function isLeaveRequestCard(part: EveToolPart) {
  return part.name === "leave-request" && part.state === "completed";
}

export function LeaveRequestCard({ part }: AgentToolCardProps) {
  const leave = unwrap(part.output);
  return (
    <Card title={`Leave request ${leave.id ?? ""}`}>
      <Rows
        rows={[
          ["Type", leave.type],
          ["From", leave.from],
          ["Days", leave.days !== undefined ? String(leave.days) : undefined],
          ["Status", leave.status ? leave.status[0].toUpperCase() + leave.status.slice(1) : undefined],
        ]}
      />
    </Card>
  );
}