"use client";

import { Button } from "@ui-sdk/react/button";
import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from "@ui-sdk/react/segmented-control";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { AdminHeader } from "@core/admin/components/admin-header";
import "@core/theme/ui-sdk/tokens.css";
import "@core/theme/ui-sdk/base.css";
import "@core/theme/ui-sdk/button.css";
import "@core/theme/ui-sdk/segmented-control.css";

type Run = {
  id: string;
  status: string;
  title: string | null;
  trigger: string | null;
  model: string | null;
  createdAt: string;
  updatedAt: string;
  completedAt: string | null;
  turns: number;
  failedSteps: number;
  inputTokens: number;
  outputTokens: number;
  errorCode: string | null;
  deploymentId: string;
};

type AgentRuns = { agentId: string; agentName: string; runs: Run[]; error?: string };
type Row = Run & { agentId: string; agentName: string };
type StatusFilter = "all" | "active" | "completed" | "failed";

const REFRESH_MS = 15_000;

// Groups a run into one of the filter buckets.
function bucket(run: Run): Exclude<StatusFilter, "all"> {
  if (run.status === "failed" || run.failedSteps > 0) return "failed";
  if (run.status === "running" || run.status === "pending") return "active";
  return "completed";
}

function statusLabel(run: Run) {
  const value = bucket(run);
  if (value === "active") return "Active";
  if (value === "failed") return "Failed";
  return run.status.charAt(0).toUpperCase() + run.status.slice(1);
}

function statusClass(run: Run) {
  const value = bucket(run);
  if (value === "failed") return "text-red-600";
  if (value === "active") return "text-amber-600";
  return "text-emerald-600";
}

function channel(trigger: string | null) {
  if (trigger === "http") return "Web / API";
  if (trigger?.includes("slack")) return "Slack";
  return trigger ?? "-";
}

function duration(from: string, to: string) {
  const seconds = Math.max(0, (new Date(to).getTime() - new Date(from).getTime()) / 1000);
  if (seconds < 60) return `${seconds.toFixed(1)}s`;
  if (seconds < 3600) return `${Math.round(seconds / 60)}m`;
  return `${(seconds / 3600).toFixed(1)}h`;
}

function buildLabel(deploymentId: string) {
  return deploymentId === "postgres" ? "unpinned" : deploymentId;
}

export default function RunsPage() {
  const [data, setData] = useState<AgentRuns[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null);
  const [agentFilter, setAgentFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");

  const load = useCallback(async () => {
    try {
      const response = await fetch("/api/runs", { cache: "no-store" });
      if (!response.ok) {
        throw new Error(response.status === 403 ? "Admins only." : "Could not load runs.");
      }
      setData((await response.json()) as AgentRuns[]);
      setUpdatedAt(new Date());
      setError(null);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Could not load runs.");
    }
  }, []);

  // Load now, then refresh every 15 seconds for live monitoring.
  useEffect(() => {
    void load();
    const timer = window.setInterval(() => void load(), REFRESH_MS);
    return () => window.clearInterval(timer);
  }, [load]);

  const rows = useMemo<Row[]>(
    () =>
      (data ?? [])
        .flatMap((agent) =>
          agent.runs.map((run) => ({ ...run, agentId: agent.agentId, agentName: agent.agentName })),
        )
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()),
    [data],
  );

  const visible = rows.filter(
    (row) =>
      (agentFilter === "all" || row.agentId === agentFilter) &&
      (statusFilter === "all" || bucket(row) === statusFilter),
  );

  return (
    <div className="flex h-full min-h-0 w-full flex-col overflow-y-auto">
      <AdminHeader title="All runs" />
      <div data-example className="mx-auto w-full max-w-6xl p-6">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-xl font-semibold">Agent runs</h1>
            <p className="text-sm" style={{ color: "var(--muted-foreground)" }}>
              {updatedAt ? `Updated ${updatedAt.toLocaleTimeString()} · refreshes every 15s` : "Loading…"}
            </p>
          </div>
          <Button onClick={() => void load()}>Refresh</Button>
        </div>

        {error ? <p className="mb-4 text-red-600">{error}</p> : null}

        {/* One summary card per agent */}
        <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {(data ?? []).map((agent) => {
            const active = agent.runs.filter((run) => bucket(run) === "active").length;
            const failed = agent.runs.filter((run) => bucket(run) === "failed").length;
            const tokens = agent.runs.reduce((sum, run) => sum + run.inputTokens + run.outputTokens, 0);
            const activeByBuild = Object.entries(
              agent.runs
                .filter((run) => bucket(run) === "active")
                .reduce<Record<string, number>>((counts, run) => {
                  const build = buildLabel(run.deploymentId);
                  counts[build] = (counts[build] ?? 0) + 1;
                  return counts;
                }, {}),
            );
            return (
              <div className="rounded-lg border border-border/60 p-4" key={agent.agentId}>
                <div className="mb-2 font-medium">{agent.agentName}</div>
                {agent.error ? (
                  <p className="text-sm text-red-600">{agent.error}</p>
                ) : (
                  <>
                    <div className="grid grid-cols-2 gap-1 text-sm">
                      <span style={{ color: "var(--muted-foreground)" }}>Active</span>
                      <span className="text-amber-600">{active}</span>
                      <span style={{ color: "var(--muted-foreground)" }}>Failed</span>
                      <span className={failed > 0 ? "text-red-600" : ""}>{failed}</span>
                      <span style={{ color: "var(--muted-foreground)" }}>Sessions</span>
                      <span>{agent.runs.length}</span>
                      <span style={{ color: "var(--muted-foreground)" }}>Tokens</span>
                      <span>{tokens.toLocaleString()}</span>
                    </div>
                    {activeByBuild.length > 0 ? (
                      <div className="mt-3 border-t border-border/40 pt-2 text-xs">
                        <div className="mb-1" style={{ color: "var(--muted-foreground)" }}>Active by build</div>
                        {activeByBuild.map(([build, count]) => (
                          <div className="flex justify-between gap-2" key={build}>
                            <span className="truncate font-mono">{build}</span>
                            <span className="text-amber-600">{count}</span>
                          </div>
                        ))}
                      </div>
                    ) : null}
                  </>
                )}
              </div>
            );
          })}
        </div>

        {/* Filters */}
        <div className="mb-4 flex flex-wrap items-center gap-4">
          <SegmentedControl onValueChange={(value) => setAgentFilter(value ?? "all")} value={agentFilter}>
            <SegmentedControlIndicator />
            <SegmentedControlItem value="all">All agents</SegmentedControlItem>
            {(data ?? []).map((agent) => (
              <SegmentedControlItem key={agent.agentId} value={agent.agentId}>
                {agent.agentName}
              </SegmentedControlItem>
            ))}
          </SegmentedControl>
          <SegmentedControl
            onValueChange={(value) => setStatusFilter((value as StatusFilter | null) ?? "all")}
            value={statusFilter}
          >
            <SegmentedControlIndicator />
            <SegmentedControlItem value="all">All</SegmentedControlItem>
            <SegmentedControlItem value="active">Active</SegmentedControlItem>
            <SegmentedControlItem value="completed">Completed</SegmentedControlItem>
            <SegmentedControlItem value="failed">Failed</SegmentedControlItem>
          </SegmentedControl>
        </div>

        {/* One table for all agents */}
        {visible.length === 0 ? (
          <p style={{ color: "var(--muted-foreground)" }}>{data ? "No runs match these filters." : ""}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead style={{ color: "var(--muted-foreground)" }}>
                <tr className="border-b border-border/60">
                  <th className="py-2 pr-4 font-normal">Agent</th>
                  <th className="py-2 pr-4 font-normal">Build</th>
                  <th className="py-2 pr-4 font-normal">Session</th>
                  <th className="py-2 pr-4 font-normal">Channel</th>
                  <th className="py-2 pr-4 font-normal">Status</th>
                  <th className="py-2 pr-4 font-normal">Turns</th>
                  <th className="py-2 pr-4 font-normal">Failed</th>
                  <th className="py-2 pr-4 font-normal">Duration</th>
                  <th className="py-2 pr-4 font-normal">Tokens (in / out)</th>
                  <th className="py-2 font-normal">Started</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((run) => (
                  <tr className="border-b border-border/30" key={`${run.agentId}:${run.id}`}>
                    <td className="py-2 pr-4 whitespace-nowrap">{run.agentName}</td>
                    <td className="py-2 pr-4 font-mono text-xs whitespace-nowrap">{buildLabel(run.deploymentId)}</td>
                    <td className="max-w-xs truncate py-2 pr-4">
                      <Link
                        className="underline-offset-2 hover:underline"
                        href={`/runs/${run.id}?agent=${run.agentId}`}
                      >
                        {run.title ?? run.id}
                      </Link>
                    </td>
                    <td className="py-2 pr-4">{channel(run.trigger)}</td>
                    <td className={`py-2 pr-4 ${statusClass(run)}`}>{statusLabel(run)}</td>
                    <td className="py-2 pr-4">{run.turns}</td>
                    <td className="py-2 pr-4">{run.failedSteps}</td>
                    <td className="py-2 pr-4">{duration(run.createdAt, run.completedAt ?? run.updatedAt)}</td>
                    <td className="py-2 pr-4">
                      {run.inputTokens.toLocaleString()} / {run.outputTokens.toLocaleString()}
                    </td>
                    <td className="py-2 whitespace-nowrap">{new Date(run.createdAt).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}