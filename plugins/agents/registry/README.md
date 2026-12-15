# registry

Agent list (all types).

| File | Purpose |
|---|---|
| settings.ts | Loads and validates config/agent-settings.json (agents, users, auth env names, UI mode) |
| registry.ts | Agent lookups, auth headers, agent summaries for the selector |
| selected-agent.ts | Selected agent in the browser |
| use-agent-ui-mode.ts | Each agent's UI mode (fixed / ai) |

Data: config/agent-settings.json. API routes stay in apps/web/app/api/agents/*.
