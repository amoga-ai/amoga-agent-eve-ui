FROM node:24-slim
RUN corepack enable
WORKDIR /app
COPY . .
ARG EVE_CHAT_PASSWORD=build-placeholder
RUN pnpm install --frozen-lockfile && pnpm build:web
ENV NODE_ENV=production
ENV PORT=3000
EXPOSE 3000
CMD ["pnpm", "exec", "next", "start", "apps/web", "--hostname", "0.0.0.0", "--port", "3000"]