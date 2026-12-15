// plugins/agents/registry/use-agent-ui-mode.ts: looks up each agent's UI mode ("fixed" or "ai") once, shared across the page; send code can await it.
"use client";

import { useEffect, useState } from "react";
import { createContext } from "react";

export type AgentUiMode = "fixed" | "ai";

let modesPromise: Promise<Record<string, AgentUiMode>> | null = null;

function loadModes(): Promise<Record<string, AgentUiMode>> {
  if (!modesPromise) {
    modesPromise = fetch("/api/agents")
      .then((res) => (res.ok ? res.json() : []))
      .then((agents: { id: string; ui?: { mode?: AgentUiMode } }[]) => {
        const modes: Record<string, AgentUiMode> = {};
        for (const a of Array.isArray(agents) ? agents : []) {
          modes[a.id] = a.ui?.mode === "ai" ? "ai" : "fixed";
        }
        return modes;
      })
      .catch((): Record<string, AgentUiMode> => {
        modesPromise = null; // try again next time
        return {};
      });
  }
  return modesPromise;
}

// Waits for the agent's UI mode. Use before sending a message.
export async function getAgentUiMode(agentId: string): Promise<AgentUiMode> {
  const modes = await loadModes();
  return modes[agentId] ?? "fixed";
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

export const AgentUiModeContext = createContext<AgentUiMode>("fixed");