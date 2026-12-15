# template

Standard agent folder, created for every agent added to this chat.
Reference implementation: github.com/amoga-ai/amogaagentcore (amogaagentcore boilerplate).

agent.json, settings.json, models.json, welcome.json, channels.json, README.md, CHANGELOG.md, .env.example
flows/, ui/, skills/, mcp/, tools/, api/, memory/, ontology/, knowledge/, files/, sub-agents/, plugins/,
adapter/, policies/, users/, groups/, observability/, logs/, evals/, tests/

- Native agents (ai-sdk-agents, native eve-agents): full folder here.
- API agents (eve-agents running on their own): config only (URL, adapter, UI, users); code in their own repo.
- External agents: config only.