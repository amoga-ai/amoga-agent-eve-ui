"use client";
// Flight agent UI: registers its cards and chat context with the core agent UI registry.
import { useMemo } from "react";
import type { AgentUi, AgentUiWrapperProps } from "../../../../../core/renderer/agent-ui-registry";
import { FlightToolCard, isFlightCard } from "./flight-cards";
import { FlightChatProvider, getFlightChatState } from "./flight-chat-context";

function FlightChatWrapper({ messages, busy, children }: AgentUiWrapperProps) {
  const value = useMemo(() => ({ ...getFlightChatState(messages), agentBusy: busy }), [messages, busy]);
  return <FlightChatProvider value={value}>{children}</FlightChatProvider>;
}

export const flightAgentUi: AgentUi = {
  id: "flight-booking",
  matchesTool: isFlightCard,
  ToolCard: FlightToolCard,
  // Keep Approve / Deny for a booking waiting on approval, even in AI UI mode.
  showInAiMode: (part) => part.name === "book_flight" && part.interaction?.status === "open",
  Wrapper: FlightChatWrapper,
};