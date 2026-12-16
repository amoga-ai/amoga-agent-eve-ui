"use client";
// AG-UI chat session: the same chat UI as Eve agents, driven by the AG-UI runtime. Messages are saved per chat in the browser.
import type { EveMessage } from "eve/react";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  BlankChatBody,
  EmptyChatBody,
  SessionHeader,
  ThinkingMessage,
  type AgentChatSessionProps,
} from "../../../../core/chat-ui/agent-chat";
import { useChatShell } from "../../../../core/chat-ui/chat-shell-context";
import { AgentWelcome } from "../../../../core/chat-ui/components/agent-welcome";
import {
  ChatConversation,
  ChatConversationContent,
  ChatScrollButton,
} from "../../../../core/chat-ui/components/conversation";
import { AgentUiWrappers } from "../../../../core/renderer/agent-ui-registry";
import { AgentMessage } from "../../../../core/renderer/message";
import { clearClientChatPendingMessage } from "../../../../core/storage/persistence-client";
import { AgentUiModeContext, useAgentUiMode } from "../../registry/use-agent-ui-mode";
import { useAgUiChat } from "./use-agui-chat";

const STORAGE_PREFIX = "amogaaichat:agui:";
const MAX_SAVED_MESSAGES = 200;

function loadMessages(threadId: string): EveMessage[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_PREFIX + threadId);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveMessages(threadId: string, messages: EveMessage[]) {
  try {
    window.localStorage.setItem(STORAGE_PREFIX + threadId, JSON.stringify(messages.slice(-MAX_SAVED_MESSAGES)));
  } catch {
    // Storage full or blocked: the chat keeps working, just not saved.
  }
}

function hasUserText(messages: readonly EveMessage[], text: string) {
  return messages.some((m) => m.role === "user" && m.parts.some((p) => p.type === "text" && p.text.trim() === text.trim()));
}

export function AgUiChatSession({
  agentId,
  chatId,
  emptyComposer,
  onControllerChange,
  onPendingUserMessageSettled,
  pendingUserMessage,
}: AgentChatSessionProps) {
  const { setupStatus, viewer } = useChatShell();
  const uiMode = useAgentUiMode(agentId);
  const [fallbackThreadId] = useState(() => crypto.randomUUID());
  const threadId = chatId ?? fallbackThreadId;
  const [savedMessages] = useState(() => (chatId ? loadMessages(chatId) : []));
  const onMessagesChange = useCallback(
    (messages: EveMessage[]) => {
      if (chatId) saveMessages(chatId, messages);
    },
    [chatId],
  );
  const { messages, isBusy, sendMessage, answer } = useAgUiChat({
    agentId,
    threadId,
    uiMode,
    initialMessages: savedMessages,
    onMessagesChange,
  });
  const isEmpty = messages.length === 0;
  const isChatRoute = Boolean(chatId);
  const canRespond = Boolean(viewer) && !isBusy;
  const last = messages[messages.length - 1];
  const showThinking = isBusy && (!last || last.role !== "assistant" || last.parts.length === 0);

  // Sends the message typed on the home page once, then clears it from the chat so a revisit doesn't resend it.
  const sentPending = useRef(false);
  useEffect(() => {
    if (!pendingUserMessage || sentPending.current) return;
    sentPending.current = true;
    const settle = () => {
      onPendingUserMessageSettled?.(pendingUserMessage);
      if (chatId) void clearClientChatPendingMessage(setupStatus.storageMode, chatId).catch(() => {});
    };
    if (hasUserText(savedMessages, pendingUserMessage)) {
      settle();
      return;
    }
    void sendMessage(pendingUserMessage).finally(settle);
  }, [pendingUserMessage, sendMessage, onPendingUserMessageSettled, chatId, setupStatus.storageMode, savedMessages]);

  // Gives the composer the same controller the Eve session provides.
  useEffect(() => {
    onControllerChange(
      {
        reset: () => {},
        stop: () => {},
        sendMessage: async (text, draft) => {
          draft.clearDraft();
          await sendMessage(text);
        },
      },
      { isBusy, isDisabled: !viewer, disabledReason: viewer ? undefined : "Sign in to chat.", isEmpty },
    );
  }, [onControllerChange, sendMessage, isBusy, isEmpty, viewer]);

  useEffect(() => () => onControllerChange(null, { isBusy: false, isDisabled: false, isEmpty: true }), [onControllerChange]);

  if (isEmpty && !isChatRoute && emptyComposer) {
    return (
      <EmptyChatBody
        composer={emptyComposer}
        header={<AgentWelcome agentId={agentId} name={viewer?.name} onPick={(text) => void sendMessage(text)} />}
      />
    );
  }

  return (
    <>
      {isChatRoute ? <SessionHeader /> : null}
      {isEmpty ? (
        <BlankChatBody />
      ) : (
        <AgentUiWrappers busy={isBusy} messages={messages}>
          <AgentUiModeContext.Provider value={uiMode}>
            <ChatConversation>
              <ChatConversationContent>
                {messages.map((message) => (
                  <AgentMessage
                    canRespond={canRespond}
                    key={message.id}
                    message={message}
                    onAnswers={answer}
                    onSend={(text) => void sendMessage(text)}
                  />
                ))}
                {showThinking ? <ThinkingMessage isVisible /> : null}
              </ChatConversationContent>
              <ChatScrollButton />
            </ChatConversation>
          </AgentUiModeContext.Provider>
        </AgentUiWrappers>
      )}
    </>
  );
}