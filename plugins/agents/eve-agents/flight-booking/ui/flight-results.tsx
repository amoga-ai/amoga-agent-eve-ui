"use client";

import { Button } from "@ui-sdk/react/button";
import { Field, FieldLabel } from "@ui-sdk/react/field";
import { Input } from "@ui-sdk/react/input";
import { Listbox, ListboxItem, ListboxItemIndicator } from "@ui-sdk/react/listbox";
import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from "@ui-sdk/react/segmented-control";
import { CheckIcon } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import type { AgentAnswer } from "../../../../../core/renderer/message";
import { useFlightChat } from "./flight-chat-context";
import "../../../../../core/theme/ui-sdk/tokens.css";
import "../../../../../core/theme/ui-sdk/base.css";
import "../../../../../core/theme/ui-sdk/listbox.css";
import "../../../../../core/theme/ui-sdk/button.css";
import "../../../../../core/theme/ui-sdk/input.css";
import "../../../../../core/theme/ui-sdk/segmented-control.css";

type Flight = {
  flightNumber: string;
  airline: string;
  from: string;
  to: string;
  departure: string;
  arrival: string;
  price: number;
  status: string;
};

type SearchOutput = { message?: string; flights?: Flight[] };

// Tool output may arrive as the value itself or wrapped as { value }.
function readOutput(output: unknown): SearchOutput {
  if (output && typeof output === "object" && "value" in output) {
    return (output as { value: SearchOutput }).value;
  }
  return (output ?? {}) as SearchOutput;
}

function time(iso: string) {
  return new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", timeZone: "UTC" });
}

export function FlightResults({
  callId,
  canSend,
  onAnswers,
  onSend,
  output,
}: {
  readonly callId: string;
  readonly canSend: boolean;
  readonly onAnswers: (responses: readonly AgentAnswer[]) => void | Promise<void>;
  readonly onSend: (text: string) => void;
  readonly output: unknown;
}) {
  const { message, flights = [] } = readOutput(output);
  const { pendingBooking, latestSearchCallId, bookedFlights, agentBusy } = useFlightChat();
  const [selected, setSelected] = useState<string | null>(flights[0]?.flightNumber ?? null);
  const [formOpen, setFormOpen] = useState(false);
  const [name, setName] = useState("");
  const [seat, setSeat] = useState<string | null>("window");
  const [busy, setBusy] = useState(false);
  const [queued, setQueued] = useState<string | null>(null);
  const chosen = flights.find((flight) => flight.flightNumber === selected);
  const isLatest = callId === latestSearchCallId;

  // A booking request opened or ended: close the form and allow new clicks.
  useEffect(() => {
    setBusy(false);
    setFormOpen(false);
  }, [pendingBooking?.interactionId]);

  // The agent finished replying without asking for approval: allow new clicks.
  useEffect(() => {
    if (canSend) setBusy(false);
  }, [canSend]);

  useEffect(() => {
    if (queued && !pendingBooking && !agentBusy) {
      onSend(queued);
      setQueued(null);
    }
  }, [queued, pendingBooking, agentBusy, onSend]);

  if (flights.length === 0) return null;

  const confirmDetails = () => {
    if (!chosen || !name.trim()) return;
    setBusy(true);
    onSend(`Book flight ${chosen.flightNumber} at $${chosen.price} for ${name.trim()}, ${seat ?? "any"} seat`);
  };

  // Deny the waiting booking, then ask for the newly selected flight with the same name and seat.
  const switchBooking = async () => {
    if (!chosen || !pendingBooking) return;
    setBusy(true);
    const passenger = pendingBooking.passengerName ?? "the same passenger";
    const seatText = pendingBooking.seatPreference ?? "any";
    setQueued(`Book flight ${chosen.flightNumber} at $${chosen.price} instead, for ${passenger}, ${seatText} seat`);
    await onAnswers([{ interactionId: pendingBooking.interactionId, optionId: pendingBooking.denyOptionId }]);
  };

  const sameAsPending = Boolean(
    pendingBooking &&
      chosen &&
      pendingBooking.flightNumber?.toUpperCase() === chosen.flightNumber.toUpperCase(),
  );
  const alreadyBooked = Boolean(chosen && bookedFlights.includes(chosen.flightNumber.toUpperCase()));
  let actions: ReactNode = null;
  if (isLatest && pendingBooking) {
    actions = (
      <div className="mt-3">
        <Button disabled={!canSend || !chosen || sameAsPending || busy} onClick={() => void switchBooking()}>
          {sameAsPending ? "Waiting for approval" : busy || queued ? "Switching..." : `Book ${chosen?.flightNumber} instead`}
        </Button>
      </div>
    );
  } else if (isLatest && !formOpen) {
    actions = (
      <div className="mt-3">
        <Button disabled={!canSend || !chosen || busy || alreadyBooked} onClick={() => setFormOpen(true)}>
          {alreadyBooked ? "Booked ✓" : busy ? "Details sent" : chosen ? `Book ${chosen.flightNumber}` : "Pick a flight"}
        </Button>
      </div>
    );
  } else if (isLatest && formOpen) {
    actions = (
      <div data-slot="stack" className="mt-3">
        <Field>
          <FieldLabel>Passenger name</FieldLabel>
          <Input disabled={busy} onValueChange={(value) => setName(value)} placeholder="Full name" value={name} />
        </Field>
        <Field>
          <FieldLabel>Seat</FieldLabel>
          <SegmentedControl disabled={busy} onValueChange={(value) => setSeat(value)} value={seat}>
            <SegmentedControlIndicator />
            <SegmentedControlItem value="window">Window</SegmentedControlItem>
            <SegmentedControlItem value="aisle">Aisle</SegmentedControlItem>
            <SegmentedControlItem value="middle">Middle</SegmentedControlItem>
          </SegmentedControl>
        </Field>
        <div className="flex gap-2">
          <Button data-variant="solid" disabled={!canSend || !name.trim() || busy} onClick={confirmDetails}>
            {busy ? "Details sent" : "Confirm details"}
          </Button>
          {!busy ? (
            <Button data-variant="ghost" onClick={() => setFormOpen(false)}>
              Cancel
            </Button>
          ) : null}
        </div>
      </div>
    );
  }

  return (
    <div data-example className="my-3 max-w-md">
      <Field>
        <FieldLabel>{message ?? "Flights"}</FieldLabel>
        <Listbox
          activation="automatic"
          aria-label="Flights"
          defaultValue={flights[0]?.flightNumber}
          onValueChange={(value) => setSelected((value as string | null) ?? null)}
          readOnly={!isLatest || !canSend}
        >
          {flights.map((flight) => (
            <ListboxItem key={flight.flightNumber} value={flight.flightNumber}>
              <span className="flex w-full items-center justify-between gap-3">
                <span>
                  <strong>{flight.airline}</strong> {flight.flightNumber}
                  <br />
                  {flight.from} {time(flight.departure)} → {flight.to} {time(flight.arrival)} · {flight.status}
                </span>
                <strong>${flight.price}</strong>
              </span>
              <ListboxItemIndicator>
                <CheckIcon aria-hidden="true" />
              </ListboxItemIndicator>
            </ListboxItem>
          ))}
        </Listbox>
      </Field>
      {actions}
    </div>
  );
}