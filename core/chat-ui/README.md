# chat-ui

Chat screen, agent selector, sidebar, welcome, composer.

| Path | Purpose |
|---|---|
| agent-chat*.tsx, chat-shell-context.tsx | Chat shell, chat state, sync with routes |
| home-chat-page.tsx, session-chat-page.tsx | Home and chat pages (used by app/(chat)) |
| components/ | Selector, welcome, composer, conversation, sidebar, integrations menu |
| lib/ | Message limits, provisional chats, sidebar state |

Still in apps/web: lib/chat/persistence-client.ts and app/actions/chat.ts (server actions).
