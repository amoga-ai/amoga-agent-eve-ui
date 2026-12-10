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
import { useState } from "react";
import "@/styles/ui-sdk/tokens.css";
import "@/styles/ui-sdk/base.css";
import "@/styles/ui-sdk/listbox.css";
import "@/styles/ui-sdk/button.css";
import "@/styles/ui-sdk/input.css";
import "@/styles/ui-sdk/segmented-control.css";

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
  canSend,
  onSend,
  output,
}: {
  readonly canSend: boolean;
  readonly onSend: (text: string) => void;
  readonly output: unknown;
}) {
  const { message, flights = [] } = readOutput(output);
  const [selected, setSelected] = useState<string | null>(flights[0]?.flightNumber ?? null);
  const [formOpen, setFormOpen] = useState(false);
  const [name, setName] = useState("");
  const [seat, setSeat] = useState<string | null>("window");
  const [sent, setSent] = useState(false);
  const chosen = flights.find((flight) => flight.flightNumber === selected);

  if (flights.length === 0) return null;

  const confirm = () => {
    if (!chosen || !name.trim()) return;
    setSent(true);
    onSend(`Book flight ${chosen.flightNumber} at $${chosen.price} for ${name.trim()}, ${seat ?? "any"} seat`);
  };

  return (
    <div data-example className="my-3 max-w-md">
      <Field>
        <FieldLabel>{message ?? "Flights"}</FieldLabel>
        <Listbox
          activation="automatic"
          aria-label="Flights"
          defaultValue={flights[0]?.flightNumber}
          onValueChange={(value) => setSelected((value as string | null) ?? null)}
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

      {!formOpen ? (
        <div className="mt-3">
          <Button disabled={!canSend || !chosen || sent} onClick={() => setFormOpen(true)}>
            {chosen ? `Book ${chosen.flightNumber}` : "Pick a flight"}
          </Button>
        </div>
      ) : (
        <div data-slot="stack" className="mt-3">
          <Field>
            <FieldLabel>Passenger name</FieldLabel>
            <Input
              disabled={sent}
              onValueChange={(value) => setName(value)}
              placeholder="Full name"
              value={name}
            />
          </Field>
          <Field>
            <FieldLabel>Seat</FieldLabel>
            <SegmentedControl disabled={sent} onValueChange={(value) => setSeat(value)} value={seat}>
              <SegmentedControlIndicator />
              <SegmentedControlItem value="window">Window</SegmentedControlItem>
              <SegmentedControlItem value="aisle">Aisle</SegmentedControlItem>
              <SegmentedControlItem value="middle">Middle</SegmentedControlItem>
            </SegmentedControl>
          </Field>
          <div className="flex gap-2">
            <Button data-variant="solid" disabled={!canSend || !name.trim() || sent} onClick={confirm}>
              {sent ? "Details sent" : "Confirm details"}
            </Button>
            {!sent ? (
              <Button data-variant="ghost" onClick={() => setFormOpen(false)}>
                Cancel
              </Button>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}