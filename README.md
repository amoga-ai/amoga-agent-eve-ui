# amogaaichatcore boilerplate

One chat UI for any agent: Eve agents, AI SDK agents and external agents, with our components and theme.
Started from the Eve chat template.

## Structure
- apps/web/ — Next.js shell: pages, routes, layout, server actions (imports core/ and plugins/)
- core/ — chat core: events, chat-ui, renderer, catalog, theme, storage, auth, admin, plugin-loader
- plugins/ — app plugins: agents (registry, adapters, agent types), observability-signoz, mobile-apps
- agent-plugins/ — skills and tools packs (Agent Plugins spec)
- docs/STRUCTURE.md — file table with purpose, remarks, revision, change log

## Agents
Registered in config/agent-settings.json (URL, auth env names, welcome, UI mode, channels, users).
Agent template: github.com/amoga-ai/amogaagentcore (amogaagentcore boilerplate).

## Run locally
1. pnpm install
2. Copy .env.example to .env.local and fill in the values
3. pnpm dev

## Deploy
Coolify (Dockerfile). Env values only in Coolify.