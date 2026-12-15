# auth

Login, users, roles.

| File | Purpose |
|---|---|
| auth.ts, auth-client.ts, auth-url.ts | Better Auth setup (production mode) |
| password-auth.ts | Password login (users from config/agent-settings.json) |
| session.ts | Current viewer and setup status |
| setup.ts | Which mode is configured (password / database) |
| require-session.ts | Session and admin checks for API routes |
| auth-hint.ts | Auth hint cookie |
| components/ | Sign-in modal, password form, user menu |
