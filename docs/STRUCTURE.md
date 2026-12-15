# amogaaichatcore boilerplate: file structure

Version: 0.1.0 · Updated: 2026-12-15

| File / folder | Purpose | Remarks | Revision | Change log |
|---|---|---|---|---|
| apps/web/ | Web app shell (Next.js) | Pages, routes, root layout, server actions; imports from core/ and plugins/ | 0.2.0 | Code moved to core/ and plugins/ |
| core/ | amogaaichat core | events, chat-ui, renderer, catalog, theme, storage, auth, admin, plugin-loader | 0.1.0 | Initial (docs) |
| plugins/agents/ | Core add-on: agents | registry, adapters, template, ai-sdk-agents, eve-agents, external-agents | 0.1.0 | Initial (docs) |
| plugins/agents/adapters/eve/ | Eve adapter | Active (server proxy) | 0.1.0 | Initial |
| plugins/agents/adapters/ai-sdk, ag-ui, ai-api/ | Other adapters | Planned | 0.1.0 | Initial |
| plugins/agents/eve-agents/flight-booking/ | Flight agent (API) | Code: eve-flight-agent repo; info: GET /info | 0.1.0 | Initial |
| plugins/agents/eve-agents/personal/ | Personal agent (API) | Registry entry in agent-settings.json | 0.1.0 | Initial |
| plugins/observability-signoz/ | Core add-on: SigNoz | Planned | 0.1.0 | Initial |
| plugins/mobile-apps/ | Core add-on: mobile | Planned | 0.1.0 | Initial |
| plugins/*/plugin.json | Plugin manifest | name, type, version, status | 0.1.0 | Initial |
| agent-plugins/ | Skills and tools packs | Agent Plugins spec v1 | 0.1.0 | Initial |
| config/agent-settings.json | Agent registry and users | No secrets (env names only) | 0.1.0 | Existing |
| config/plugins.json | Installed plugins and status | Points to the agent registry | 0.1.0 | Initial |
| docs/deploy.md | Coolify deploy guide | Replaces the Vercel guide | 0.1.0 | Initial |
| docs/STRUCTURE.md | This file | Update with every structure change | 0.1.0 | Initial |
| CHANGELOG.md | Version history | One entry per release | 0.1.0 | Initial |

## Change log

| Version | Date | Change |
|---|---|---|
| 0.1.0 | 2026-12-15 | amogaaichat structure added (docs, manifests); AI UI mode switch; removed template leftovers (demo agent, Vercel files and docs) |