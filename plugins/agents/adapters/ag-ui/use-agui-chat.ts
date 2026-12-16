"use client";
// AG-UI runtime: sends AG-UI runs through /agents/<id>/agui and turns the events into EveMessage objects,
// so the core renderer and the agent UI registry draw AG-UI agents exactly like Eve agents.
import type { EveMessage } from "eve/react";
import { useCallback, useRef, useState } from "react";
import type { AgentAnswer } from "../../../../core/renderer/message";

type AgUiEvent = { type: string } & Record<string, any>;
type Part = Record<string, any>;
type Msg = { id: string; role: "user" | "assistant"; parts: Part[]; metadata?: Record<string, unknown> };
type UiMode = "fixed" | "ai";

const CALL_STATES = new Set(["requested", "approval", "running", "blocked", "completed", "failed", "rejected", "cancelled"]);

function newId() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`;
}

function parseJson(value: unknown) {
  if (typeof value !== "string") return value;
  try {
    return JSON.parse(value);
  } catch {
    return value;
  }
}

function copyMessages(messages: readonly Msg[]) {
  return messages.map((m) => ({ ...m, parts: m.parts.map((p) => ({ ...p })) }));
}

// Reads Server-Sent Events ("data: {...}" blocks) from a fetch response.
async function* readSse(response: Response): AsyncGenerator<AgUiEvent> {
  const reader = response.body!.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true }).replace(/\r\n/g, "\n");
    let end: number;
    while ((end = buffer.indexOf("\n\n")) !== -1) {
      const block = buffer.slice(0, end);
      buffer = buffer.slice(end + 2);
      const data = block
        .split("\n")
        .filter((line) => line.startsWith("data:"))
        .map((line) => line.slice(5).trimStart())
        .join("\n");
      if (data) yield JSON.parse(data) as AgUiEvent;
    }
  }
}

// Text of a message, for the AG-UI message history.
function messageText(message: Msg) {
  return message.parts.filter((p) => p.type === "text").map((p) => String(p.text ?? "")).join("");
}

export function useAgUiChat({
  agentId,
  threadId,
  uiMode,
  initialMessages,
  onMessagesChange,
}: {
  agentId: string;
  threadId: string;
  uiMode: UiMode;
  initialMessages?: readonly EveMessage[];
  onMessagesChange?: (messages: EveMessage[]) => void;
}) {
  const messagesRef = useRef<Msg[]>(copyMessages((initialMessages ?? []) as unknown as Msg[]));
  const [messages, setMessages] = useState<EveMessage[]>(() => [...(initialMessages ?? [])]);
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const onChangeRef = useRef(onMessagesChange);
  onChangeRef.current = onMessagesChange;
  const lastSentRef = useRef<{ text: string; at: number } | null>(null);

  // Publishes a fresh copy so React re-renders changed parts, and reports it for saving.
  const publish = useCallback(() => {
    const next = copyMessages(messagesRef.current) as unknown as EveMessage[];
    setMessages(next);
    onChangeRef.current?.(next);
  }, []);

  const findTool = useCallback((callId: string) => {
    for (const message of messagesRef.current) {
      const part = message.parts.find((p) => p.type === "tool" && p.callId === callId);
      if (part) return part;
    }
    return undefined;
  }, []);

  const run = useCallback(
    async (forwardedProps: Record<string, unknown>) => {
      setIsBusy(true);
      setError(null);
      const runId = newId();
      const history = messagesRef.current
        .map((m) => ({ id: m.id, role: m.role, content: messageText(m) }))
        .filter((m) => m.content.length > 0);
      const assistant: Msg = { id: `assistant-${runId}`, role: "assistant", parts: [], metadata: { status: "streaming" } };
      messagesRef.current.push(assistant);
      publish();
      const args = new Map<string, string>();

      const apply = (event: AgUiEvent) => {
        switch (event.type) {
          case "TEXT_MESSAGE_START":
            assistant.parts.push({ type: "text", id: event.messageId, text: "", state: "streaming" });
            break;
          case "TEXT_MESSAGE_CONTENT": {
            const part = assistant.parts.find((p) => p.type === "text" && p.id === event.messageId);
            if (part) part.text += event.delta ?? "";
            break;
          }
          case "TEXT_MESSAGE_END": {
            const part = assistant.parts.find((p) => p.type === "text" && p.id === event.messageId);
            if (part) part.state = "done";
            break;
          }
          case "TOOL_CALL_START":
            if (!findTool(event.toolCallId)) {
              assistant.parts.push({
                type: "tool",
                callId: event.toolCallId,
                name: event.toolCallName,
                label: event.toolCallName,
                kind: "tool",
                stepIndex: 0,
                state: "running",
              });
            }
            break;
          case "TOOL_CALL_ARGS":
            args.set(event.toolCallId, (args.get(event.toolCallId) ?? "") + (event.delta ?? ""));
            break;
          case "TOOL_CALL_END": {
            const part = findTool(event.toolCallId);
            const text = args.get(event.toolCallId);
            if (part && text) part.input = parseJson(text);
            break;
          }
          case "TOOL_CALL_RESULT": {
            const part = findTool(event.toolCallId);
            if (!part) break;
            const content = parseJson(event.content);
            const onlyOutcome =
              content && typeof content === "object" && Object.keys(content).length === 1 && "outcome" in content;
            if (onlyOutcome) {
              const outcome = String((content as { outcome: unknown }).outcome);
              part.state = CALL_STATES.has(outcome) ? outcome : "failed";
            } else {
              part.state = "completed";
              part.output = content;
            }
            if (part.interaction) part.interaction = { ...part.interaction, status: "settled" };
            break;
          }
          case "CUSTOM": {
            if (event.name !== "approval_request") break;
            const value = event.value ?? {};
            const interaction = {
              interactionId: value.interactionId,
              turnId: runId,
              stepIndex: 0,
              status: "open",
              request: {
                kind: "approval",
                prompt: value.prompt ?? "",
                title: value.title || undefined,
                options: value.options ?? [],
                display: value.input === "text" ? "text" : undefined,
              },
            };
            const part = value.toolCallId ? findTool(value.toolCallId) : undefined;
            if (part) {
              part.state = "approval";
              part.interaction = interaction;
            } else {
              assistant.parts.push({ type: "interaction", ...interaction });
            }
            break;
          }
          case "RUN_ERROR":
            assistant.parts.push({ type: "text", text: event.message ?? "Agent error.", state: "done" });
            break;
        }
      };

      try {
        const response = await fetch(`/agents/${encodeURIComponent(agentId)}/agui`, {
          method: "POST",
          headers: { "content-type": "application/json", accept: "text/event-stream" },
          body: JSON.stringify({ threadId, runId, state: {}, tools: [], context: [], messages: history, forwardedProps }),
        });
        if (!response.ok || !response.body) throw new Error(`Agent returned ${response.status}`);
        for await (const event of readSse(response)) {
          apply(event);
          publish();
        }
        assistant.metadata = { status: "complete" };
      } catch (err) {
        assistant.parts.push({ type: "text", text: "The agent could not be reached. Please try again.", state: "done" });
        assistant.metadata = { status: "failed" };
        setError(err instanceof Error ? err.message : String(err));
      } finally {
        if (assistant.parts.length === 0) messagesRef.current = messagesRef.current.filter((m) => m !== assistant);
        publish();
        setIsBusy(false);
      }
    },
    [agentId, threadId, publish, findTool],
  );

  // Sends a user message and streams the agent's reply. Ignores the same text sent twice within 3 seconds.
  const sendMessage = useCallback(
    async (text: string) => {
      const trimmed = text.trim();
      if (!trimmed) return;
      const now = Date.now();
      if (lastSentRef.current && lastSentRef.current.text === trimmed && now - lastSentRef.current.at < 3000) return;
      lastSentRef.current = { text: trimmed, at: now };
      messagesRef.current.push({ id: newId(), role: "user", parts: [{ type: "text", text: trimmed, state: "done" }] });
      publish();
      await run({ uiMode });
    },
    [run, publish, uiMode],
  );

  // Answers an approval (Approve / Deny) and streams the resumed run.
  const answer = useCallback(
    async (responses: readonly AgentAnswer[]) => {
      const response = responses.find((r) => r.optionId || r.text?.trim());
      if (!response) return;
      const reply = response.optionId ? { optionId: response.optionId } : { text: response.text!.trim() };
      for (const message of messagesRef.current) {
        for (const part of message.parts) {
          const interaction = part.type === "interaction" ? part : part.interaction;
          if (interaction?.interactionId !== response.interactionId) continue;
          const answered = { ...interaction, answer: reply };
          if (part.type === "interaction") Object.assign(part, answered);
          else part.interaction = answered;
        }
      }
      publish();
      await run({ uiMode, answer: { interactionId: response.interactionId, ...reply } });
    },
    [run, publish, uiMode],
  );

  return { messages, isBusy, error, sendMessage, answer };
}