"use client";
// Demo bot card: shows the leave request created by the leave-approval botflow.
import type { EveToolPart } from "eve/react";
import type { AgentToolCardProps } from "../../../../../core/renderer/agent-ui-registry";

type LeaveRequest = { id?: string; type?: string; from?: string; days?: number; status?: string };

// Card data may arrive as the value itself or wrapped as { value }.
function unwrap(value: unknown): LeaveRequest {
  if (value && typeof value === "object" && "value" in value) return (value as { value: LeaveRequest }).value;
  return (value ?? {}) as LeaveRequest;
}

export function isLeaveRequestCard(part: EveToolPart) {
  return part.name === "leave-request" && part.state === "completed";
}

function Row({ label, value }: { label: string; value?: string | number }) {
  return (
    <div className="flex justify-between gap-4 text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-medium">{value ?? "-"}</span>
    </div>
  );
}

export function LeaveRequestCard({ part }: AgentToolCardProps) {
  const leave = unwrap(part.output);
  return (
    <div className="my-2 w-full max-w-sm space-y-2 rounded-lg border border-border bg-background p-4 shadow-sm">
      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold">Leave request {leave.id}</p>
        <span className="rounded-full bg-amber-500/10 px-2 py-0.5 text-xs font-medium capitalize text-amber-700">
          {leave.status ?? "pending"}
        </span>
      </div>
      <Row label="Type" value={leave.type} />
      <Row label="From" value={leave.from} />
      <Row label="Days" value={leave.days} />
    </div>
  );
}