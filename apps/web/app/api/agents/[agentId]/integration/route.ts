import { NextResponse } from "next/server";
import { hasChatSession } from "@/lib/agents/require-session";
import { agentUrl, getAgentConfig } from "@plugins/agents/registry/settings";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ agentId: string }> },
) {
  if (!(await hasChatSession())) {
    return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  }

  const { agentId } = await params;
  const agent = getAgentConfig(agentId);
  if (!agent) {
    return NextResponse.json({ error: `Unknown agent "${agentId}".` }, { status: 404 });
  }

  const origin = publicOrigin(request);
  const base = agentUrl(agent);

  return NextResponse.json({
    id: agent.id,
    name: agent.name,
    description: agent.description ?? null,
    chatUrl: `${origin}/agent/${agent.id}`,
    api: {
      baseUrl: `${origin}/agents/${agent.id}/eve`,
      auth: "Authorization: Bearer <API key>, or a chat login session",
      keys: agent.apiKeys.map((key) => key.label),
    },
    agentUrl: base,
    channels: Object.fromEntries(
      agent.channels.map((channel) => [channel, channelSetup(channel, origin, agent.id, base)]),
    ),
    welcome: agent.welcome ?? null,
  });
}

// The chat's public address, also behind Coolify's proxy.
function publicOrigin(request: Request) {
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  const proto =
    request.headers.get("x-forwarded-proto") ?? new URL(request.url).protocol.replace(":", "");
  return host ? `${proto}://${host}` : new URL(request.url).origin;
}

// What each channel needs to connect to this agent.
function channelSetup(channel: string, origin: string, agentId: string, base: string) {
  switch (channel) {
    case "web":
      return { url: `${origin}/agent/${agentId}` };
    case "slack":
      return { eventsUrl: `${base}/eve/v1/slack`, interactivityUrl: `${base}/eve/v1/slack` };
    default:
      return { status: "not set up yet" };
  }
}