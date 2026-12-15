# Changelog

## 0.2.0 - 2026-12-15
- Moved code into the structure: core/events, core/storage, core/theme, core/auth, core/catalog, core/renderer, core/chat-ui, core/admin; plugins/agents/registry, plugins/agents/adapters/eve, plugins/agents/eve-agents/flight-booking/ui; config/agent-settings.json.
- apps/web is now the Next.js shell (pages, routes, layout, server actions).
- Renamed to amogaaichatcore (repo, package); chat history key migrated.
- Removed unused eve-auth.ts and the template footer.
- core is independent of apps/web: server actions, persistence client and rate limit moved to core/storage.
- Agent UI registry: agent plugins register their own cards and wrappers (flight agent first); core has no agent-specific code.

## 0.1.0 - 2026-12-15
- AI UI mode switch: ui.mode (fixed / ai) per agent in agent-settings.json; AI cards with json-render.
- amogaaichat structure added: core/, plugins/ (agents, observability-signoz, mobile-apps), agent-plugins/, docs/STRUCTURE.md.
- Each folder has a README pointing to where the code lives today. No code moved yet.
- Removed template leftovers: demo agent (agent/), old agents.json, vercel.ts, .vercelignore, Eve and Vercel scripts.
- Package renamed to amogaaichat (0.1.0).