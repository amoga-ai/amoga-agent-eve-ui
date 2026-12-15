import { Pool } from "pg";
import type { AgentConfig } from "@plugins/agents/registry/settings";

const pools = new Map<string, Pool>();

// One small connection pool per workflow database, reused across requests.
function workflowPool(agent: AgentConfig): Pool | null {
  if (!agent.workflowDbEnv) return null;
  const url = process.env[agent.workflowDbEnv]?.trim();
  if (!url) return null;
  let pool = pools.get(url);
  if (!pool) {
    pool = new Pool({ connectionString: url, max: 3 });
    pools.set(url, pool);
  }
  return pool;
}

export type RunSummary = {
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

export type RunStep = {
  stepId: string;
  name: string;
  status: string;
  attempt: number;
  startedAt: string | null;
  completedAt: string | null;
  error: string | null;
};

export type RunEvent = { type: string; createdAt: string; correlationId: string | null };

const RUN_SELECT = `
  select
    r.id,
    r.status::text as status,
    r.attributes->>'$eve.title' as title,
    r.attributes->>'$eve.trigger' as trigger,
    r.attributes->>'$eve.model' as model,
    r.created_at as "createdAt",
    r.updated_at as "updatedAt",
    r.completed_at as "completedAt",
    r.deployment_id as "deploymentId",
    coalesce((r.attributes->>'$eve.input_tokens')::int, 0) as "inputTokens",
    coalesce((r.attributes->>'$eve.output_tokens')::int, 0) as "outputTokens",
    r.error_code as "errorCode",
    (select count(*) from workflow.workflow_steps s
       where s.run_id = r.id and s.step_name like '%turnStep')::int as turns,
    (select count(*) from workflow.workflow_steps s
       where s.run_id = r.id and s.status::text = 'failed')::int as "failedSteps"
  from workflow.workflow_runs r`;

export async function listRuns(agent: AgentConfig, limit = 50): Promise<RunSummary[]> {
  const pool = workflowPool(agent);
  if (!pool) return [];
  const { rows } = await pool.query(
    `${RUN_SELECT} where r.name like '%workflowEntry' and ($2::text is null or r.app_prefix = $2)
     order by r.created_at desc limit $1`,
    [limit, agent.workflowPrefix ?? null],
  );
  return rows as RunSummary[];
}

// One session with its steps (in order) and its event timeline.
export async function getRunDetails(agent: AgentConfig, runId: string) {
  const pool = workflowPool(agent);
  if (!pool) return null;

  const runResult = await pool.query(
    `${RUN_SELECT} where r.id = $1 and ($2::text is null or r.app_prefix = $2)`,
    [runId, agent.workflowPrefix ?? null],
  );
  const run = runResult.rows[0] as RunSummary | undefined;
  if (!run) return null;

  const [steps, events] = await Promise.all([
    pool.query(
      `select step_id as "stepId", step_name as name, status::text as status, attempt,
              started_at as "startedAt", completed_at as "completedAt", error
         from workflow.workflow_steps where run_id = $1 order by created_at`,
      [runId],
    ),
    pool.query(
      `select type, created_at as "createdAt", correlation_id as "correlationId"
         from workflow.workflow_events where run_id = $1 order by created_at limit 500`,
      [runId],
    ),
  ]);

  return { run, steps: steps.rows as RunStep[], events: events.rows as RunEvent[] };
}