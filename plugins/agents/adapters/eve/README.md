# eve

Connects Eve agents.

| File | Purpose |
|---|---|
| proxy.ts | Proxies /agents/<id>/eve/* to the agent: checks chat session or API key, adds agent auth, streams the response |

Route (Next.js needs it in app/): apps/web/app/agents/[agentId]/eve/[...path]/route.ts re-exports proxy.ts.
