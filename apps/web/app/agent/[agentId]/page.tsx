"use client";

import { useParams, useRouter } from "next/navigation";
import { Suspense, useEffect } from "react";
import { setSelectedAgentId } from "@plugins/agents/registry/selected-agent";

export default function AgentLinkPage() {
  return (
    <Suspense fallback={null}>
      <OpenAgent />
    </Suspense>
  );
}

// Selects the agent from the URL, then opens the home page (which asks for login first if needed).
function OpenAgent() {
  const params = useParams<{ agentId: string }>();
  const router = useRouter();

  useEffect(() => {
    if (params.agentId) setSelectedAgentId(params.agentId);
    router.replace("/");
  }, [params.agentId, router]);

  return null;
}