"use client";

import { useSyncExternalStore } from "react";

const SELECTED_KEY = "amoga-agent-ui:selected-agent";
const CHAT_AGENTS_KEY = "amoga-agent-ui:chat-agents";
export const DEFAULT_AGENT_ID = "data-analyst";

const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function readSelected(): string {
  try {
    return localStorage.getItem(SELECTED_KEY) || DEFAULT_AGENT_ID;
  } catch {
    return DEFAULT_AGENT_ID;
  }
}

export function useSelectedAgentId(): string {
  return useSyncExternalStore(subscribe, readSelected, () => DEFAULT_AGENT_ID);
}

export function setSelectedAgentId(agentId: string) {
  try {
    localStorage.setItem(SELECTED_KEY, agentId);
  } catch {}
  for (const listener of listeners) listener();
}

function readChatAgents(): Record<string, string> {
  try {
    return JSON.parse(localStorage.getItem(CHAT_AGENTS_KEY) || "{}");
  } catch {
    return {};
  }
}

export function getChatAgentId(chatId: string): string | null {
  if (typeof window === "undefined") return null;
  return readChatAgents()[chatId] ?? null;
}

export function setChatAgentId(chatId: string, agentId: string) {
  const map = readChatAgents();
  if (map[chatId] === agentId) return;
  map[chatId] = agentId;
  try {
    localStorage.setItem(CHAT_AGENTS_KEY, JSON.stringify(map));
  } catch {}
}

function readStored(): string | null {
  try {
    return localStorage.getItem(SELECTED_KEY);
  } catch {
    return null;
  }
}

// Keeps the selection valid: if the saved agent isn't in the settings, pick the first (default) agent.
export function syncSelectedAgent(agentIds: readonly string[]) {
  if (agentIds.length === 0) return;
  const current = readStored();
  if (!current || !agentIds.includes(current)) setSelectedAgentId(agentIds[0]!);
}