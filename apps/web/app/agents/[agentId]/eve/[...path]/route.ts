import { agentAuthHeader, agentBaseUrl, getAgent } from "@/lib/agents/registry";

type Context = { params: Promise<{ agentId: string; path: string[] }> };

// Headers that must not be passed through to the agent.
const DROP_REQUEST_HEADERS = ["host", "connection", "content-length", "cookie", "authorization", "accept-encoding"];

async function proxy(request: Request, { params }: Context) {
  const { agentId, path } = await params;
  const agent = getAgent(agentId);
  if (!agent) {
    return Response.json({ error: `Unknown agent "${agentId}"` }, { status: 404 });
  }

  const search = new URL(request.url).search;
  const target = `${agentBaseUrl(agent)}/eve/${path.map(encodeURIComponent).join("/")}${search}`;

  const headers = new Headers(request.headers);
  for (const name of DROP_REQUEST_HEADERS) headers.delete(name);
  const authorization = agentAuthHeader(agent);
  if (authorization) headers.set("authorization", authorization);

  const hasBody = request.method !== "GET" && request.method !== "HEAD";
  const upstream = await fetch(target, {
    method: request.method,
    headers,
    body: hasBody ? request.body : undefined,
    ...(hasBody ? { duplex: "half" } : {}),
    signal: request.signal,
    redirect: "manual",
    cache: "no-store",
  } as RequestInit);

  const responseHeaders = new Headers(upstream.headers);
  responseHeaders.delete("content-encoding");
  responseHeaders.delete("content-length");

  return new Response(upstream.body, {
    status: upstream.status,
    statusText: upstream.statusText,
    headers: responseHeaders,
  });
}

export { proxy as GET, proxy as POST, proxy as PUT, proxy as PATCH, proxy as DELETE };