"use client";
// Installed agent UIs. Add an agent plugin's UI here to register its cards.
import type { ReactNode } from "react";
import { AgentUiProvider } from "@core/renderer/agent-ui-registry";
import { flightAgentUi } from "@plugins/agents/eve-agents/flight-booking/ui/agent-ui";
import { botDemoUi } from "@plugins/agents/eve-agents/bot-demo/ui/agent-ui";

const agentUis = [flightAgentUi, botDemoUi];

export function AgentUis({ children }: { children: ReactNode }) {
  return <AgentUiProvider agentUis={agentUis}>{children}</AgentUiProvider>;
}