"use client";

import { Button } from "@ui-sdk/react/button";
import { useEffect, useState } from "react";
import "@core/theme/ui-sdk/tokens.css";
import "@core/theme/ui-sdk/base.css";
import "@core/theme/ui-sdk/button.css";
import { syncSelectedAgent } from "@plugins/agents/registry/selected-agent";

type AgentSummary = {
  id: string;
  name: string;
  description?: string;
  welcome?: { title: string; prompts: string[] };
};

export function AgentWelcome({
  agentId,
  name,
  onPick,
}: {
  readonly agentId?: string;
  readonly name?: string | null;
  readonly onPick: (text: string) => void;
}) {
  const [agent, setAgent] = useState<AgentSummary | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/agents")
      .then((response) => (response.ok ? response.json() : []))
      .then((list: unknown) => {
        if (!active || !Array.isArray(list)) return;
        const agents = list as AgentSummary[];
        syncSelectedAgent(agents.map((item) => item.id));
        setAgent(agents.find((item) => item.id === agentId) ?? agents[0] ?? null);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [agentId]);

  const prompts = agent?.welcome?.prompts ?? [];

  return (
    <div data-example className="flex flex-col items-center gap-3 text-center">
      <h1 className="text-2xl font-semibold">{name ? `Welcome, ${name}` : "Welcome"}</h1>
      {agent ? (
        <p style={{ color: "var(--muted-foreground)" }}>
          {agent.welcome?.title ?? agent.name}
          {agent.description ? ` · ${agent.description}` : ""}
        </p>
      ) : null}
      {prompts.length > 0 ? (
        <div className="flex flex-wrap justify-center gap-2">
          {prompts.map((prompt) => (
            <Button data-variant="secondary" key={prompt} onClick={() => onPick(prompt)}>
              {prompt}
            </Button>
          ))}
        </div>
      ) : null}
    </div>
  );
}