"use client";

import { useEffect } from "react";
import { CHAT_ROUTE_SYNC_EVENT } from "@core/events/chat-ui-events";
import type { ActiveChat } from "@core/storage/types";

export function AgentChatRouteSync({
  activeChat,
  chatId,
}: {
  readonly activeChat: ActiveChat | null;
  readonly chatId: string | null;
}) {
  useEffect(() => {
    const detail = { activeChat, chatId };
    const target = window as Window & {
      __eveChatRouteSync?: typeof detail;
    };

    target.__eveChatRouteSync = detail;
    window.dispatchEvent(
      new CustomEvent(CHAT_ROUTE_SYNC_EVENT, {
        detail,
      }),
    );
  }, [activeChat, chatId]);

  return null;
}
