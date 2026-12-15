import { NextResponse } from "next/server";
import { hasChatSession } from "@/lib/agents/require-session";
import { getAgentConfig } from "@plugins/agents/registry/settings";
import { getRunDetails } from "@/lib/runs/workflow-db";

export async function GET(request: Request, { params }: { params: Promise<{ runId: string }> }) {
  if (!(await hasChatSession())) {
    return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  }

  const { runId } = await params;
  const agentId = new URL(request.url).searchParams.get("agent") ?? "";
  const agent = getAgentConfig(agentId);
  if (!agent) {
    return NextResponse.json({ error: `Unknown agent "${agentId}".` }, { status: 404 });
  }

  try {
    const details = await getRunDetails(agent, runId);
    if (!details) return NextResponse.json({ error: "Run not found." }, { status: 404 });
    return NextResponse.json(details);
  } catch (error) {
    console.error(`[runs] ${agentId}/${runId} failed:`, error);
    return NextResponse.json({ error: "Could not read run." }, { status: 500 });
  }
}