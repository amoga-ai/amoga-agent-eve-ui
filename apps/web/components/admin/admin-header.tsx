"use client";

import Link from "next/link";

export function AdminHeader({ title }: { readonly title: string }) {
  return (
    <header className="sticky top-0 z-10 border-b border-border/60 bg-background/95 backdrop-blur">
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-3 text-sm">
        <Link className="underline-offset-2 hover:underline" href="/">
          ← Back to chat
        </Link>
        <nav className="flex items-center gap-4" style={{ color: "var(--muted-foreground)" }}>
          <Link className="underline-offset-2 hover:underline" href="/runs">
            Agent runs
          </Link>
          <span aria-current="page" className="font-medium text-foreground">
            {title}
          </span>
        </nav>
      </div>
    </header>
  );
}