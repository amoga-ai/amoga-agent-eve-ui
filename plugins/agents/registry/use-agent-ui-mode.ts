// plugins/agents/registry/use-agent-ui-mode.ts: looks up each agent's UI mode ("fixed" or "ai") and backend ("eve" or "ag-ui") once, shared across the page.
"use client";

import { createContext, useEffect, useState } from "react";

export type AgentUiMode = "fixed" | "ai";
export type AgentBackend = "eve" | "ag-ui";
type AgentInfo = { mode: AgentUiMode; backend: AgentBackend };

let agentsPromise: Promise<Record<string, AgentInfo>> | null = null;

function loadAgents(): Promise<Record<string, AgentInfo>> {
  if (!agentsPromise) {
    agentsPromise = fetch("/api/agents")
      .then((res) => (res.ok ? res.json() : []))
      .then((agents: { id: string; ui?: { mode?: AgentUiMode }; backend?: AgentBackend }[]) => {
        const info: Record<string, AgentInfo> = {};
        for (const a of Array.isArray(agents) ? agents : []) {
          info[a.id] = { mode: a.ui?.mode === "ai" ? "ai" : "fixed", backend: a.backend === "ag-ui" ? "ag-ui" : "eve" };
        }
        return info;
      })
      .catch((): Record<string, AgentInfo> => {
        agentsPromise = null; // try again next time
        return {};
      });
  }
  return agentsPromise;
}

// Waits for the agent's UI mode. Use before sending a message.
export async function getAgentUiMode(agentId: string): Promise<AgentUiMode> {
  return (await loadAgents())[agentId]?.mode ?? "fixed";
}

// The agent's UI mode for rendering; "fixed" until loaded.
export function useAgentUiMode(agentId: string): AgentUiMode {
  const [mode, setMode] = useState<AgentUiMode>("fixed");
  useEffect(() => {
    let cancelled = false;
    void getAgentUiMode(agentId).then((m) => {
      if (!cancelled) setMode(m);
    });
    return () => {
      cancelled = true;
    };
  }, [agentId]);
  return mode;
}

// The agent's backend; null until loaded, so nothing is sent to the wrong adapter.
export function useAgentBackend(agentId: string): AgentBackend | null {
  const [backend, setBackend] = useState<AgentBackend | null>(null);
  useEffect(() => {
    let cancelled = false;
    setBackend(null);
    void loadAgents().then((info) => {
      if (!cancelled) setBackend(info[agentId]?.backend ?? "eve");
    });
    return () => {
      cancelled = true;
    };
  }, [agentId]);
  return backend;
}

export const AgentUiModeContext = createContext<AgentUiMode>("fixed");