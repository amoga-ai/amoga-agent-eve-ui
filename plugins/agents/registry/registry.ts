import {
  agentUrl,
  getAgentConfig,
  getAgentSettings,
  getDefaultAgent,
  type AgentConfig,
} from "./settings";

export type { AgentConfig } from "./settings";

export type AgentSummary = Pick<AgentConfig, "id" | "name" | "description" | "welcome" | "ui" | "backend">;

// All agents from the settings JSON, default agent first.
export function listAgents(): AgentSummary[] {
  const { agents, defaultAgent } = getAgentSettings();
  return [...agents]
    .sort((a, b) => Number(b.id === defaultAgent) - Number(a.id === defaultAgent))
    .map(({ id, name, description, welcome, ui, backend }) => ({ id, name, description, welcome, ui, backend }));
}

export function getAgent(id: string): AgentConfig | null {
  return getAgentConfig(id) ?? null;
}

export function defaultAgentId(): string {
  return getDefaultAgent().id;
}

export function agentBaseUrl(agent: AgentConfig): string {
  return agentUrl(agent);
}

// Header the proxy sends to the agent: username from the JSON, password or token from env.
export function agentAuthHeader(agent: AgentConfig): string | null {
  const { auth } = agent;
  if (auth.type === "basic") {
    const password = process.env[auth.passwordEnv] ?? "";
    return `Basic ${Buffer.from(`${auth.user}:${password}`).toString("base64")}`;
  }
  if (auth.type === "bearer") {
    return `Bearer ${process.env[auth.tokenEnv] ?? ""}`;
  }
  return null;
}