"use client";
// Shared UI SDK card for agent plugin cards: a titled card with a separator, and label/value rows.
import { Separator } from "@ui-sdk/react/separator";
import type { ReactNode } from "react";
import "../theme/ui-sdk/tokens.css";
import "../theme/ui-sdk/base.css";
import "../theme/ui-sdk/separator.css";

export function Card({
  title,
  children,
  className = "my-3 max-w-md",
}: {
  readonly title: ReactNode;
  readonly children: ReactNode;
  readonly className?: string;
}) {
  return (
    <div data-example className={className}>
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

// Label/value rows; empty values are skipped.
export function Rows({ rows }: { readonly rows: readonly [string, ReactNode | undefined][] }) {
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