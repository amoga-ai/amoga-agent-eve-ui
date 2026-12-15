"use client";

import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import "@core/theme/ui-sdk/tokens.css";
import "@core/theme/ui-sdk/base.css";
import { AdminHeader } from "@core/admin/components/admin-header";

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
};
type Step = {
  stepId: string;
  name: string;
  status: string;
  attempt: number;
  startedAt: string | null;
  completedAt: string | null;
  error: string | null;
};
type Event = { type: string; createdAt: string; correlationId: string | null };
type Details = { run: Run; steps: Step[]; events: Event[] };

// Turns Eve's internal step names into plain words.
function stepLabel(name: string) {
  if (name.endsWith("turnStep")) return "Agent turn";
  if (name.endsWith("startSessionTimeoutStep")) return "Start session timer";
  return name.split("//").pop() ?? name;
}

const EVENT_LABELS: Record<string, string> = {
  run_created: "Session created",
  run_started: "Session started",
  run_completed: "Session ended",
  run_failed: "Session failed",
  run_cancelled: "Session cancelled",
  hook_created: "Waiting for input",
  hook_received: "Input received (message or answer)",
  step_started: "Step started",
  step_completed: "Step finished",
  step_failed: "Step failed",
  step_retrying: "Step retrying",
  wait_created: "Timer set",
  wait_completed: "Timer done",
  attr_set: "Session info updated",
};

function seconds(from: string | null, to: string | null) {
  if (!from || !to) return "-";
  return `${((new Date(to).getTime() - new Date(from).getTime()) / 1000).toFixed(2)}s`;
}

function time(value: string) {
  return new Date(value).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
}

export default function RunDetailsPage() {
  return (
    <Suspense fallback={null}>
      <RunDetails />
    </Suspense>
  );
}

function RunDetails() {
  const { runId } = useParams<{ runId: string }>();
  const agentId = useSearchParams().get("agent") ?? "";
  const [details, setDetails] = useState<Details | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch(`/api/runs/${runId}?agent=${encodeURIComponent(agentId)}`, { cache: "no-store" })
      .then(async (response) => {
        const body = await response.json();
        if (!response.ok) throw new Error(body.error ?? "Could not load run.");
        setDetails(body as Details);
      })
      .catch((loadError: unknown) =>
        setError(loadError instanceof Error ? loadError.message : "Could not load run."),
      );
  }, [runId, agentId]);

  if (error) return <p className="p-6 text-red-600">{error}</p>;
  if (!details) return <p className="p-6">Loading…</p>;

  const { run, steps, events } = details;

  return (
    <div className="flex h-full min-h-0 w-full flex-col overflow-y-auto">
      <AdminHeader title="Session details" />
      <div data-example className="mx-auto w-full max-w-5xl overflow-y-auto p-6">
        {/* <Link className="text-sm underline-offset-2 hover:underline" href="/runs">
          ← All runs
        </Link> */}

        <h1 className="mt-3 mb-1 text-xl font-semibold">{run.title ?? run.id}</h1>
        <p className="mb-6 text-sm" style={{ color: "var(--muted-foreground)" }}>
          {run.status === "running" ? "Active" : run.status} · {run.model ?? "-"} ·{" "}
          {run.trigger === "http" ? "Web / API" : (run.trigger ?? "-")} · {run.turns} turns ·{" "}
          {run.inputTokens.toLocaleString()} in / {run.outputTokens.toLocaleString()} out tokens · started{" "}
          {new Date(run.createdAt).toLocaleString()} · last activity {new Date(run.updatedAt).toLocaleString()}
        </p>

        <h2 className="mb-2 font-medium">Steps</h2>
        <table className="mb-8 w-full text-left text-sm">
          <thead style={{ color: "var(--muted-foreground)" }}>
            <tr className="border-b border-border/60">
              <th className="py-2 pr-4 font-normal">#</th>
              <th className="py-2 pr-4 font-normal">Step</th>
              <th className="py-2 pr-4 font-normal">Status</th>
              <th className="py-2 pr-4 font-normal">Attempt</th>
              <th className="py-2 pr-4 font-normal">Duration</th>
              <th className="py-2 pr-4 font-normal">Started</th>
              <th className="py-2 font-normal">Error</th>
            </tr>
          </thead>
          <tbody>
            {steps.map((step, index) => (
              <tr className="border-b border-border/30" key={step.stepId}>
                <td className="py-2 pr-4">{index + 1}</td>
                <td className="py-2 pr-4">{stepLabel(step.name)}</td>
                <td className={`py-2 pr-4 ${step.status === "failed" ? "text-red-600" : ""}`}>{step.status}</td>
                <td className="py-2 pr-4">{step.attempt}</td>
                <td className="py-2 pr-4">{seconds(step.startedAt, step.completedAt)}</td>
                <td className="py-2 pr-4">{step.startedAt ? time(step.startedAt) : "-"}</td>
                <td className="max-w-xs truncate py-2 text-red-600">{step.error ?? ""}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <h2 className="mb-2 font-medium">Timeline</h2>
        <ol className="space-y-1 text-sm">
          {events.map((event, index) => (
            <li className="flex gap-4" key={`${event.createdAt}-${index}`}>
              <span className="w-24 shrink-0" style={{ color: "var(--muted-foreground)" }}>
                {time(event.createdAt)}
              </span>
              <span>{EVENT_LABELS[event.type] ?? event.type}</span>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}