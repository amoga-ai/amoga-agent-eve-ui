import fs from "node:fs";
import path from "node:path";
import { z } from "zod";
import defaultSettings from "../../../config/agent-settings.json";
import { createHash, timingSafeEqual } from "node:crypto";

const authSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("none") }),
  z.object({ type: z.literal("basic"), user: z.string().min(1), passwordEnv: z.string().min(1) }),
  z.object({ type: z.literal("bearer"), tokenEnv: z.string().min(1) }),
]);

const agentSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/, "use lowercase letters, numbers and dashes"),
  name: z.string().min(1),
  description: z.string().optional(),
  url: z.string().url(),
  urlEnv: z.string().optional(),
  auth: authSchema,
  channels: z.array(z.enum(["web", "slack", "teams", "whatsapp"])).min(1),
  welcome: z
    .object({ title: z.string().min(1), prompts: z.array(z.string().min(1)).max(6) })
    .optional(),
  ui: z
    .object({ mode: z.enum(["fixed", "ai"]).default("fixed") })
    .default({ mode: "fixed" }),
  backend: z.enum(["eve", "ag-ui"]).default("eve"),
  agui: z.object({ path: z.string().startsWith("/").default("/agui") }).default({ path: "/agui" }),
  allowedUsers: z.array(z.string().min(1)).min(1),
  apiKeys: z
    .array(z.object({ label: z.string().min(1), keyEnv: z.string().min(1) }))
    .default([]),
  workflowDbEnv: z.string().min(1).optional(),
  uuid: z.string().uuid().optional(),
  workflowPrefix: z.string().min(1).optional(),
});

const userSchema = z.object({
  id: z.string().regex(/^[a-z0-9._-]+$/, "use lowercase letters, numbers, dots, dashes"),
  name: z.string().min(1),
  passwordEnv: z.string().min(1),
  role: z.enum(["admin", "user"]).default("user"),
});

const settingsSchema = z
  .object({
    version: z.literal(1),
    defaultAgent: z.string().min(1),
    users: z.array(userSchema).min(1),
    agents: z.array(agentSchema).min(1),
  })
  .superRefine((settings, ctx) => {
    const agentIds = settings.agents.map((agent) => agent.id);
    const userIds = settings.users.map((user) => user.id);
    if (new Set(agentIds).size !== agentIds.length) {
      ctx.addIssue({ code: "custom", path: ["agents"], message: "agent ids must be unique" });
    }
    if (new Set(userIds).size !== userIds.length) {
      ctx.addIssue({ code: "custom", path: ["users"], message: "user ids must be unique" });
    }
    if (!agentIds.includes(settings.defaultAgent)) {
      ctx.addIssue({ code: "custom", path: ["defaultAgent"], message: "must match an agent id" });
    }
    settings.agents.forEach((agent, index) => {
      for (const userId of agent.allowedUsers) {
        if (userId !== "*" && !userIds.includes(userId)) {
          ctx.addIssue({
            code: "custom",
            path: ["agents", index, "allowedUsers"],
            message: `unknown user "${userId}"`,
          });
        }
      }
    });
  });

export type AgentSettings = z.infer<typeof settingsSchema>;
export type AgentConfig = AgentSettings["agents"][number];
export type UserConfig = AgentSettings["users"][number];

let cached: AgentSettings | undefined;

// Reads and checks the settings once; restart the app to pick up edits.
export function getAgentSettings(): AgentSettings {
  if (cached) return cached;

  const file = process.env.AGENT_SETTINGS_PATH?.trim();
  const raw: unknown = file
    ? JSON.parse(fs.readFileSync(path.resolve(file), "utf8"))
    : defaultSettings;

  const result = settingsSchema.safeParse(raw);
  if (!result.success) {
    const problems = result.error.issues
      .map((issue) => `- ${issue.path.join(".") || "(root)"}: ${issue.message}`)
      .join("\n");
    throw new Error(`Invalid agent settings${file ? ` in ${file}` : ""}:\n${problems}`);
  }

  cached = result.data;
  return cached;
}

export function getAgentConfig(agentId: string): AgentConfig | undefined {
  return getAgentSettings().agents.find((agent) => agent.id === agentId);
}

export function getDefaultAgent(): AgentConfig {
  const settings = getAgentSettings();
  return settings.agents.find((agent) => agent.id === settings.defaultAgent)!;
}

export function getUserConfig(userId: string): UserConfig | undefined {
  return getAgentSettings().users.find((user) => user.id === userId);
}

export function canUseAgent(userId: string, agent: AgentConfig): boolean {
  return agent.allowedUsers.includes("*") || agent.allowedUsers.includes(userId);
}

// The agent's address: the urlEnv override if set (e.g. local dev), otherwise the saved URL.
export function agentUrl(agent: AgentConfig): string {
  const override = agent.urlEnv ? process.env[agent.urlEnv]?.trim() : undefined;
  return (override || agent.url).replace(/\/+$/, "");
}

export function hasValidAgentKey(request: Request, agent: AgentConfig): boolean {
  const match = /^Bearer\s+(.+)$/i.exec(request.headers.get("authorization")?.trim() ?? "");
  if (!match) return false;
  const candidate = match[1]!.trim();
  return agent.apiKeys.some(({ keyEnv }) => {
    const expected = process.env[keyEnv]?.trim();
    return Boolean(expected) && sameText(candidate, expected!);
  });
}

function sameText(a: string, b: string) {
  const hash = (value: string) => createHash("sha256").update(value).digest();
  return timingSafeEqual(hash(a), hash(b));
}