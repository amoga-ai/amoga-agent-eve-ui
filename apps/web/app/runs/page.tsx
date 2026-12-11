"use client";

import { Button } from "@ui-sdk/react/button";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import "@/styles/ui-sdk/tokens.css";
import "@/styles/ui-sdk/base.css";
import "@/styles/ui-sdk/button.css";
import { AdminHeader } from "@/components/admin/admin-header";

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

type AgentRuns = { agentId: string; agentName: string; runs: Run[]; error?: string };

// A session run stays "running" while it waits for the next message, so show that as Active.
function statusLabel(run: Run) {
    if (run.status === "running") return "Active";
    return run.status.charAt(0).toUpperCase() + run.status.slice(1);
}

function statusClass(run: Run) {
    if (run.status === "failed" || run.failedSteps > 0) return "text-red-600";
    if (run.status === "running") return "text-amber-600";
    return "text-emerald-600";
}

function channel(trigger: string | null) {
    if (trigger === "http") return "Web / API";
    return trigger ?? "-";
}

function duration(from: string, to: string) {
    const seconds = Math.max(0, (new Date(to).getTime() - new Date(from).getTime()) / 1000);
    if (seconds < 60) return `${seconds.toFixed(1)}s`;
    if (seconds < 3600) return `${Math.round(seconds / 60)}m`;
    return `${(seconds / 3600).toFixed(1)}h`;
}

export default function RunsPage() {
    const [data, setData] = useState<AgentRuns[] | null>(null);
    const [error, setError] = useState<string | null>(null);

    const load = useCallback(async () => {
        setError(null);
        try {
            const response = await fetch("/api/runs", { cache: "no-store" });
            if (!response.ok) {
                throw new Error(response.status === 401 ? "Sign in to view runs." : "Could not load runs.");
            }
            setData((await response.json()) as AgentRuns[]);
        } catch (loadError) {
            setError(loadError instanceof Error ? loadError.message : "Could not load runs.");
        }
    }, []);

    useEffect(() => {
        void load();
    }, [load]);

    return (
        <div className="flex h-full min-h-0 w-full flex-col overflow-y-auto">
            <AdminHeader title="All runs" />
            <div data-example className="mx-auto w-full max-w-6xl overflow-y-auto p-6">
                <div className="mb-6 flex items-center justify-between">
                    <h1 className="text-xl font-semibold">Agent runs</h1>
                    <Button onClick={() => void load()}>Refresh</Button>
                </div>

                {error ? <p style={{ color: "var(--muted)" }}>{error}</p> : null}
                {!data && !error ? <p style={{ color: "var(--muted)" }}>Loading…</p> : null}

                {data?.map((agent) => (
                    <section className="mb-10" key={agent.agentId}>
                        <h2 className="mb-3 font-medium">{agent.agentName}</h2>

                        {agent.error ? (
                            <p className="text-red-600">{agent.error}</p>
                        ) : agent.runs.length === 0 ? (
                            <p style={{ color: "var(--muted)" }}>No runs yet.</p>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-sm">
                                    <thead style={{ color: "var(--muted)" }}>
                                        <tr className="border-b border-border/60">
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
                                        {agent.runs.map((run) => (
                                            <tr className="border-b border-border/30" key={run.id}>
                                                <td className="max-w-xs truncate py-2 pr-4">
                                                    <Link className="underline-offset-2 hover:underline" href={`/runs/${run.id}?agent=${agent.agentId}`}>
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
                                                <td className="py-2">{new Date(run.createdAt).toLocaleString()}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </section>
                ))}
            </div>
        </div>
    );
}