# storage

Chat history storage: browser local storage now, Postgres (production mode) later.

| File | Purpose |
|---|---|
| types.ts | Chat data model (ActiveChat, ChatListItem, Viewer, SetupStatus...) |
| title.ts | Chat titles |
| local-store.ts | Browser storage (key amogaaichat:chats, migrates the old key) |
| db/ | Postgres: client, schema, queries, migrations (drizzle) |

Still in apps/web: lib/chat/persistence-client.ts (calls the server actions in app/actions/chat.ts).
