import { listAgents } from "@/lib/agents/registry";

export function GET() {
  return Response.json(listAgents());
}