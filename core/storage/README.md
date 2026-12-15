# storage

Chat history storage: browser local storage now, Postgres (production mode) later.

| File | Purpose |
|---|---|
| types.ts | Chat data model (ActiveChat, ChatListItem, Viewer, SetupStatus...) |
| title.ts | Chat titles |
| local-store.ts | Browser storage (key amogaaichat:chats, migrates the old key) |
| db/ | Postgres: client, schema, queries, migrations (drizzle) |

| actions.ts | Server actions: save, load, list, delete chats (database mode) |
| persistence-client.ts | Picks browser or database storage for the chat UI |
| rate-limit.ts | Rate limits for chat writes (Upstash Redis) |
