# Deploy (Coolify)

- Coolify builds the Dockerfile: pnpm install, pnpm build:web, then next start on port 3000.
- Set env values in Coolify only (names in .env.example).
- Agents are separate Coolify apps; register each in apps/web/config/agent-settings.json.
- Local: pnpm install, copy .env.example to .env.local, pnpm dev.