"use client";

import { Button } from "@ui-sdk/react/button";
import { Separator } from "@ui-sdk/react/separator";
import type { EveToolPart } from "eve/react";
import type { ReactNode } from "react";
import type { AgentAnswer } from "../../../../../core/renderer/message";
import { FlightResults } from "./flight-results";
import "../../../../../core/theme/ui-sdk/tokens.css";
import "../../../../../core/theme/ui-sdk/base.css";
import "../../../../../core/theme/ui-sdk/button.css";
import "../../../../../core/theme/ui-sdk/separator.css";

type Answer = (responses: readonly AgentAnswer[]) => void | Promise<void>;

const FLIGHT_TOOLS = new Set([
  "search_flights",
  "book_flight",
  "check_flight_status",
  "get_airport_info",
  "check_baggage_allowance",
]);

// Which tool steps get a card instead of the default tool step.
export function isFlightCard(part: EveToolPart) {
  if (!FLIGHT_TOOLS.has(part.name)) return false;
  if (part.name === "book_flight") {
    return part.interaction?.status === "open" || part.state === "completed" || part.state === "rejected";
  }
  return part.state === "completed";
}

// Tool input/output may arrive as the value itself or wrapped as { value }.
function unwrap<T>(value: unknown): Partial<T> {
  if (value && typeof value === "object" && "value" in value) return (value as { value: T }).value;
  return (value ?? {}) as Partial<T>;
}

function time(iso?: string) {
  if (!iso) return undefined;
  return `${new Date(iso).toLocaleString([], { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "UTC" })} UTC`;
}

function seatLabel(seat?: string) {
  return seat ? seat[0].toUpperCase() + seat.slice(1) : undefined;
}

function Card({ title, children }: { readonly title: string; readonly children: ReactNode }) {
  return (
    <div data-example className="my-3 max-w-md">
      <div data-slot="card">
        <div data-slot="stack" className="w-full">
          <strong>{title}</strong>
          <Separator />
          {children}
        </div>
      </div>
    </div>
  );
}

function Rows({ rows }: { readonly rows: readonly [string, ReactNode | undefined][] }) {
  return (
    <dl>
      {rows
        .filter(([, value]) => value !== undefined && value !== null && value !== "")
        .map(([label, value]) => (
          <div key={label}>
            <dt style={{ color: "var(--muted-foreground)" }}>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
    </dl>
  );
}

type BookingInput = { flightNumber: string; passengerName: string; price: number; seatPreference: string };
type BookingOutput = { confirmationNumber: string; flightNumber: string; passengerName: string; seatNumber: string };

function BookingCard({ canRespond, onAnswers, part }: { readonly canRespond: boolean; readonly onAnswers: Answer; readonly part: EveToolPart }) {
  const input = unwrap<BookingInput>(part.input);

  if (part.state === "completed") {
    const out = unwrap<BookingOutput>(part.output);
    return (
      <Card title="Booking confirmed">
        <Rows
          rows={[
            ["Confirmation", out.confirmationNumber],
            ["Flight", out.flightNumber ?? input.flightNumber],
            ["Passenger", out.passengerName ?? input.passengerName],
            ["Seat", out.seatNumber ?? seatLabel(input.seatPreference)],
            ["Price", input.price !== undefined ? `$${input.price}` : undefined],
          ]}
        />
      </Card>
    );
  }

  const details = (
    <Rows
      rows={[
        ["Flight", input.flightNumber],
        ["Passenger", input.passengerName],
        ["Seat", seatLabel(input.seatPreference) ?? "Any"],
        ["Price", input.price !== undefined ? `$${input.price}` : undefined],
      ]}
    />
  );

  if (part.state === "rejected") return <Card title="Booking cancelled">{details}</Card>;

  const interaction = part.interaction;
  return (
    <Card title="Confirm booking">
      {details}
      {interaction ? (
        <div className="flex gap-2">
          {interaction.request.options?.map((option) => (
            <Button
              data-variant={option.style === "danger" ? "destructive" : "solid"}
              disabled={!canRespond}
              key={option.id}
              onClick={() => void onAnswers([{ interactionId: interaction.interactionId, optionId: option.id }])}
            >
              {option.label}
            </Button>
          ))}
        </div>
      ) : null}
    </Card>
  );
}

type StatusOutput = {
  flightNumber: string; airline: string; from: string; to: string; status: string;
  departure: string; arrival: string; actualDeparture: string; actualArrival: string; gate: string; terminal: number;
};

function StatusCard({ output }: { readonly output: unknown }) {
  const out = unwrap<StatusOutput>(output);
  return (
    <Card title={`Flight ${out.flightNumber ?? ""} · ${out.status ?? ""}`}>
      <Rows
        rows={[
          ["Airline", out.airline],
          ["Route", out.from && out.to ? `${out.from} → ${out.to}` : undefined],
          ["Departs", time(out.departure)],
          ["Arrives", time(out.arrival)],
          ["Actual departure", time(out.actualDeparture)],
          ["Actual arrival", time(out.actualArrival)],
          ["Terminal", out.terminal],
          ["Gate", out.gate],
        ]}
      />
    </Card>
  );
}

type AirportOutput = {
  code: string; name: string; city: string; timezone: string; terminals: number; averageDelay: string;
  error: string; suggestion: string;
};

function AirportCard({ output }: { readonly output: unknown }) {
  const out = unwrap<AirportOutput>(output);
  if (out.error) {
    return (
      <Card title="Airport not found">
        <Rows rows={[["Error", out.error], ["Try", out.suggestion]]} />
      </Card>
    );
  }
  return (
    <Card title={`${out.code ?? ""} · ${out.name ?? ""}`}>
      <Rows
        rows={[
          ["City", out.city],
          ["Time zone", out.timezone],
          ["Terminals", out.terminals],
          ["Average delay", out.averageDelay],
        ]}
      />
    </Card>
  );
}

type BaggageOutput = {
  airline: string; class: string; carryOnBags: number; checkedBags: number; maxWeightPerBag: string; oversizeFee: string;
};

function BaggageCard({ output }: { readonly output: unknown }) {
  const out = unwrap<BaggageOutput>(output);
  return (
    <Card title={`Baggage · ${out.airline ?? ""} ${out.class ?? ""}`}>
      <Rows
        rows={[
          ["Carry-on bags", out.carryOnBags],
          ["Checked bags", out.checkedBags],
          ["Max weight per bag", out.maxWeightPerBag],
          ["Oversize fee", out.oversizeFee],
        ]}
      />
    </Card>
  );
}

export function FlightToolCard({
  canRespond,
  onAnswers,
  onSend,
  part,
}: {
  readonly canRespond: boolean;
  readonly onAnswers: Answer;
  readonly onSend: (text: string) => void;
  readonly part: EveToolPart;
}) {
  switch (part.name) {
    case "search_flights":
      return <FlightResults callId={part.callId} canSend={canRespond} onAnswers={onAnswers} onSend={onSend} output={part.output} />;
    case "book_flight":
      return <BookingCard canRespond={canRespond} onAnswers={onAnswers} part={part} />;
    case "check_flight_status":
      return <StatusCard output={part.output} />;
    case "get_airport_info":
      return <AirportCard output={part.output} />;
    case "check_baggage_allowance":
      return <BaggageCard output={part.output} />;
    default:
      return null;
  }
}