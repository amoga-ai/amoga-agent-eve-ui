"use client";
// Agent UI registry: agent plugins register their own tool cards and wrappers; core never imports agent code.
import type { EveMessage, EveToolPart } from "eve/react";
import { createContext, useContext, type ComponentType, type ReactNode } from "react";
import type { AgentAnswer } from "./message";

export type AgentToolCardProps = {
  part: EveToolPart;
  canRespond: boolean;
  onAnswers: (responses: readonly AgentAnswer[]) => void | Promise<void>;
  onSend: (text: string) => void;
};

export type AgentUiWrapperProps = { messages: readonly EveMessage[]; busy: boolean; children: ReactNode };

export type AgentUi = {
  id: string;
  /** Tools this agent UI draws as cards. */
  matchesTool: (part: EveToolPart) => boolean;
  ToolCard: ComponentType<AgentToolCardProps>;
  /** In AI UI mode, AI cards replace these cards unless this returns true (e.g. an open approval). */
  showInAiMode?: (part: EveToolPart) => boolean;
  /** Optional wrapper around the conversation (shared state for the cards). */
  Wrapper?: ComponentType<AgentUiWrapperProps>;
};

const AgentUiContext = createContext<readonly AgentUi[]>([]);

export function AgentUiProvider({ agentUis, children }: { agentUis: readonly AgentUi[]; children: ReactNode }) {
  return <AgentUiContext.Provider value={agentUis}>{children}</AgentUiContext.Provider>;
}

export function useAgentUis() {
  return useContext(AgentUiContext);
}

/** Wraps children with every registered agent UI wrapper. */
export function AgentUiWrappers({ messages, busy, children }: AgentUiWrapperProps) {
  const agentUis = useAgentUis();
  return agentUis.reduceRight<ReactNode>(
    (inner, ui) => (ui.Wrapper ? <ui.Wrapper busy={busy} messages={messages}>{inner}</ui.Wrapper> : inner),
    children,
  );
}