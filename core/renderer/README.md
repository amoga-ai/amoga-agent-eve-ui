# renderer

Draws agent messages: text, reasoning, tool steps, approvals, cards (fixed and AI UI modes).

| File | Purpose |
|---|---|
| message.tsx | One agent message and its parts |
| markdown.tsx | Markdown (Streamdown: code, math, mermaid, CJK) |

Note: message.tsx still imports the flight cards directly; later an agent UI registry will let each agent plugin register its own cards.
