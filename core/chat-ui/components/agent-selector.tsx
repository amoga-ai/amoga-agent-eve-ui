"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { BotIcon, CheckIcon, ChevronDownIcon } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@core/theme/ui/dropdown-menu";
import { setSelectedAgentId, useSelectedAgentId, syncSelectedAgent } from "@plugins/agents/registry/selected-agent";
import type { AgentSummary } from "@plugins/agents/registry/registry";

export function AgentSelector() {
  const router = useRouter();
  const params = useParams<{ id?: string }>();
  const selectedAgentId = useSelectedAgentId();
  const [agents, setAgents] = useState<AgentSummary[]>([]);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/agents")
      .then((response) => (response.ok ? response.json() : []))
      .then((list: unknown) => {
        if (cancelled || !Array.isArray(list)) return;
        const agents = list as AgentSummary[];
        setAgents(agents);
        syncSelectedAgent(agents.map((agent) => agent.id));
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const selected = agents.find((agent) => agent.id === selectedAgentId);

  function choose(agentId: string) {
    if (agentId === selectedAgentId) return;
    setSelectedAgentId(agentId);
    // A chat stays with its agent, so switching agents starts a new chat.
    if (params?.id) router.push("/");
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          aria-label="Choose agent"
          className="inline-flex h-8 min-w-0 max-w-[14rem] cursor-pointer items-center gap-1.5 rounded-md px-2 text-sm text-muted-foreground transition-colors hover:bg-muted/60 hover:text-foreground focus-visible:bg-muted/60 focus-visible:outline-none"
          type="button"
        >
          <BotIcon className="size-4 shrink-0" />
          <span className="truncate">{selected?.name ?? "Choose agent"}</span>
          <ChevronDownIcon className="size-3.5 shrink-0" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="start"
        className="w-64 rounded-md border-border bg-popover p-1"
        sideOffset={4}
      >
        {agents.map((agent) => (
          <DropdownMenuItem
            className="cursor-pointer items-start gap-2 rounded-sm px-2 py-1.5 focus:bg-muted/70"
            key={agent.id}
            onSelect={() => choose(agent.id)}
          >
            <CheckIcon
              className={`mt-0.5 size-4 shrink-0 ${agent.id === selectedAgentId ? "opacity-100" : "opacity-0"}`}
            />
            <span className="min-w-0">
              <span className="block truncate text-sm">{agent.name}</span>
              {agent.description ? (
                <span className="block truncate text-xs text-muted-foreground">
                  {agent.description}
                </span>
              ) : null}
            </span>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}