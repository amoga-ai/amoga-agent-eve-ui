"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect } from "react";
import { setSelectedAgentId } from "@/lib/agents/selected-agent";

export default function AgentLinkPage() {
  const params = useParams<{ agentId: string }>();
  const router = useRouter();

  useEffect(() => {
    if (params.agentId) setSelectedAgentId(params.agentId);
    router.replace("/");
  }, [params.agentId, router]);

  return null;
}