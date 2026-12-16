// AG-UI adapter: proxies POST /agents/<id>/agui to the agent's AG-UI endpoint, adding its auth, and streams the events back.
import { hasChatSession } from "../../../../core/auth/require-session";
import { agentAuthHeader, agentBaseUrl, getAgent } from "../../registry/registry";
import { hasValidAgentKey } from "../../registry/settings";

type Context = { params: Promise<{ agentId: string }> };

export async function POST(request: Request, { params }: Context) {
  const { agentId } = await params;
  const agent = getAgent(agentId);
  if (!agent) return Response.json({ error: `Unknown agent "${agentId}"` }, { status: 404 });
  if (agent.backend !== "ag-ui") return Response.json({ error: `Agent "${agentId}" does not use AG-UI` }, { status: 400 });

  // Allowed: a logged-in chat user, or another app with one of this agent's API keys.
  if (!(await hasChatSession()) && !hasValidAgentKey(request, agent)) {
    return Response.json({ error: "Sign in required." }, { status: 401 });
  }

  const target = `${agentBaseUrl(agent)}${agent.agui.path}`;
  try {
    const headers = new Headers({ "content-type": "application/json", accept: "text/event-stream" });
    const authorization = agentAuthHeader(agent);
    if (authorization) headers.set("authorization", authorization);

    const upstream = await fetch(target, {
      method: "POST",
      headers,
      body: await request.text(),
      signal: request.signal,
      cache: "no-store",
    });

    const responseHeaders = new Headers(upstream.headers);
    responseHeaders.delete("content-encoding");
    responseHeaders.delete("content-length");
    responseHeaders.delete("www-authenticate");
    return new Response(upstream.body, { status: upstream.status, statusText: upstream.statusText, headers: responseHeaders });
  } catch (error) {
    const cause = error instanceof Error ? (error.cause ?? error.message) : error;
    console.error(`[agui proxy] ${agentId} -> ${target} failed:`, cause);
    return Response.json({ error: `Agent "${agentId}" is unreachable.` }, { status: 502 });
  }
}