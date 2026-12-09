import { hasChatSession } from "@/lib/agents/require-session";
import { listAgents } from "@/lib/agents/registry";

export async function GET() {
  if (!(await hasChatSession())) {
    return Response.json({ error: "Sign in required." }, { status: 401 });
  }
  return Response.json(listAgents());
}