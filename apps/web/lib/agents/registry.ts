import agents from "./agents.json";

export type AgentAuth =
  | { type: "none" }
  | { type: "basic"; userEnv: string; passwordEnv: string }
  | { type: "bearer"; tokenEnv: string };

export type AgentConfig = {
  id: string;
  name: string;
  description?: string;
  url: string;
  urlEnv?: string;
  auth: AgentAuth;
};

export type AgentSummary = Pick<AgentConfig, "id" | "name" | "description">;

const registry = agents as AgentConfig[];

export function listAgents(): AgentSummary[] {
  return registry.map(({ id, name, description }) => ({ id, name, description }));
}

export function getAgent(id: string): AgentConfig | null {
  return registry.find((agent) => agent.id === id) ?? null;
}

export function agentBaseUrl(agent: AgentConfig): string {
  const fromEnv = agent.urlEnv ? process.env[agent.urlEnv]?.trim() : undefined;
  return (fromEnv || agent.url).replace(/\/$/, "");
}

export function agentAuthHeader(agent: AgentConfig): string | null {
  const { auth } = agent;
  if (auth.type === "basic") {
    const user = process.env[auth.userEnv] ?? "";
    const password = process.env[auth.passwordEnv] ?? "";
    return `Basic ${Buffer.from(`${user}:${password}`).toString("base64")}`;
  }
  if (auth.type === "bearer") {
    return `Bearer ${process.env[auth.tokenEnv] ?? ""}`;
  }
  return null;
}