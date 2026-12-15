"use client";

import type { EveMessage } from "eve/react";
import { createContext, useContext } from "react";

export type PendingBooking = {
  interactionId: string;
  denyOptionId: string;
  flightNumber?: string;
  passengerName?: string;
  seatPreference?: string;
};

export type FlightChatState = {
  pendingBooking: PendingBooking | null;
  latestSearchCallId: string | null;
  bookedFlights: readonly string[];
  agentBusy: boolean;
};

const FlightChatContext = createContext<FlightChatState>({
  pendingBooking: null,
  latestSearchCallId: null,
  bookedFlights: [],
  agentBusy: false,
});

export const FlightChatProvider = FlightChatContext.Provider;

export function useFlightChat() {
  return useContext(FlightChatContext);
}

// Tool input may arrive as the value itself or wrapped as { value }.
function unwrap(value: unknown): Record<string, unknown> {
  if (value && typeof value === "object" && "value" in value) {
    return ((value as { value: unknown }).value ?? {}) as Record<string, unknown>;
  }
  return (value ?? {}) as Record<string, unknown>;
}

function text(value: unknown) {
  return typeof value === "string" ? value : undefined;
}

export function getFlightChatState(messages: readonly EveMessage[]): Omit<FlightChatState, "agentBusy"> {
  let pendingBooking: PendingBooking | null = null;
  let latestSearchCallId: string | null = null;
  const bookedFlights: string[] = [];

  for (const message of messages) {
    for (const part of message.parts) {
      if (part.type !== "tool") continue;

      if (part.name === "search_flights" && part.state === "completed") {
        latestSearchCallId = part.callId;
      }

      if (part.name === "book_flight" && part.state === "completed") {
        const flightNumber = text(unwrap(part.input).flightNumber);
        if (flightNumber) bookedFlights.push(flightNumber.toUpperCase());
      }

      const interaction = part.interaction;
      if (part.name === "book_flight" && interaction?.status === "open") {
        const options = interaction.request.options ?? [];
        const deny = options.find((option) => option.id === "deny") ?? options.find((option) => option.style === "danger");
        if (!deny) continue;
        const input = unwrap(part.input);
        pendingBooking = {
          interactionId: interaction.interactionId,
          denyOptionId: deny.id,
          flightNumber: text(input.flightNumber),
          passengerName: text(input.passengerName),
          seatPreference: text(input.seatPreference),
        };
      }
    }
  }

  return { pendingBooking, latestSearchCallId, bookedFlights };
}