# renderer

Draws agent messages: text, reasoning, tool steps, approvals, cards (fixed and AI UI modes).

| File | Purpose |
|---|---|
| message.tsx | One agent message and its parts |
| markdown.tsx | Markdown (Streamdown: code, math, mermaid, CJK) |

| agent-ui-registry.tsx | Agent UI registry: agent plugins register tool cards, AI-mode rules and wrappers |

Agent UIs are registered in apps/web/app/agent-uis.tsx (e.g. plugins/agents/eve-agents/flight-booking/ui/agent-ui.tsx).
