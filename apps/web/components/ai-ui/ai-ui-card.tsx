// components/ai-ui/ai-ui-card.tsx: draws an AI-generated json-render spec (from the agent's render_ui tool) with UI SDK components and the theme.
"use client";

import { JSONUIProvider, Renderer, defineRegistry } from "@json-render/react";
import { defineCatalog } from "@json-render/core";
import { schema } from "@json-render/react/schema";
import { Button } from "@ui-sdk/react/button";
import { Separator } from "@ui-sdk/react/separator";
import { createContext, useContext, type ReactNode } from "react";
import { z } from "zod";
import "@/styles/ui-sdk/tokens.css";
import "@/styles/ui-sdk/base.css";
import "@/styles/ui-sdk/button.css";
import "@/styles/ui-sdk/separator.css";

// Same blocks as the agent's ui-catalog.ts.
const catalog = defineCatalog(schema, {
  components: {
    Card: { props: z.object({ title: z.string() }), description: "Card with a heading" },
    Text: { props: z.object({ text: z.string() }), description: "Short text" },
    Fields: { props: z.object({ items: z.array(z.object({ label: z.string(), value: z.string() })) }), description: "Label/value pairs" },
    Table: { props: z.object({ columns: z.array(z.string()), rows: z.array(z.array(z.string())) }), description: "Table" },
    Metric: { props: z.object({ label: z.string(), value: z.string() }), description: "One key number" },
    Buttons: { props: z.object({ items: z.array(z.object({ label: z.string(), message: z.string() })) }), description: "Next-step buttons" },
  },
  actions: {},
});

// Lets Buttons send a chat message without json-render actions.
const SendContext = createContext<((text: string) => void) | null>(null);

function ActionButtons({ items }: { items: { label: string; message: string }[] }) {
  const send = useContext(SendContext);
  return (
    <div className="flex flex-wrap gap-2">
      {items.map((item) => (
        <Button key={item.label} data-variant="solid" disabled={!send} onClick={() => send?.(item.message)}>
          {item.label}
        </Button>
      ))}
    </div>
  );
}

const { registry } = defineRegistry(catalog, {
  components: {
    Card: ({ props, children }: { props: { title: string }; children?: ReactNode }) => (
      <section className="flex w-full flex-col gap-3 rounded-lg border bg-card p-4 shadow-sm">
        <h3 className="font-semibold">{props.title}</h3>
        <Separator />
        {children}
      </section>
    ),
    Text: ({ props }: { props: { text: string } }) => <p className="text-sm">{props.text}</p>,
    Fields: ({ props }: { props: { items: { label: string; value: string }[] } }) => (
      <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-1 text-sm">
        {props.items.map((item) => (
          <div key={item.label} className="contents">
            <dt style={{ color: "var(--muted-foreground)" }}>{item.label}</dt>
            <dd>{item.value}</dd>
          </div>
        ))}
      </dl>
    ),
    Table: ({ props }: { props: { columns: string[]; rows: string[][] } }) => (
      <div className="overflow-x-auto rounded-md border">
        <table className="w-full text-sm">
          <thead style={{ color: "var(--muted-foreground)" }}>
            <tr>{props.columns.map((c) => <th key={c} className="px-3 py-2 text-left font-medium">{c}</th>)}</tr>
          </thead>
          <tbody>
            {props.rows.map((row, r) => (
              <tr key={r} className="border-t">
                {row.map((cell, i) => <td key={i} className="px-3 py-2">{cell}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    ),
    Metric: ({ props }: { props: { label: string; value: string } }) => (
      <div className="rounded-md border p-3">
        <div className="text-xs" style={{ color: "var(--muted-foreground)" }}>{props.label}</div>
        <div className="text-2xl font-semibold">{props.value}</div>
      </div>
    ),
    Buttons: ({ props }: { props: { items: { label: string; message: string }[] } }) => <ActionButtons items={props.items} />,
  },
});

export function AiUiCard({ spec, onSend }: { spec: unknown; onSend?: (text: string) => void }) {
  if (!spec || typeof spec !== "object") return null;
  return (
    <div data-example className="w-full max-w-2xl">
      <SendContext.Provider value={onSend ?? null}>
        <JSONUIProvider registry={registry}>
          <Renderer spec={spec as never} registry={registry} />
        </JSONUIProvider>
      </SendContext.Provider>
    </div>
  );
}