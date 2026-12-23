import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { buildMcpServer } from "@/lib/server/mcp";
import { actorFromBearer } from "@/lib/server/tokens";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

// Claude connects here (Model Context Protocol, Streamable HTTP). Stateless: every request carries
// its token and gets its own server, so it works on serverless. Tools live in lib/server/mcp.ts.
export async function POST(req: Request) {
  const actor = await actorFromBearer(req.headers.get("authorization"));
  if (!actor) {
    return Response.json(
      { jsonrpc: "2.0", id: null, error: { code: -32001, message: "Missing, expired or revoked token. Make one in the dashboard under My account." } },
      { status: 401, headers: { "WWW-Authenticate": 'Bearer realm="celebrate-men"' } }
    );
  }
  const server = buildMcpServer(actor);
  const transport = new WebStandardStreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true });
  await server.connect(transport);
  const res = await transport.handleRequest(req);
  res.headers.set("Cache-Control", "no-store");
  return res;
}

// No server-initiated streams and no sessions to end.
const notAllowed = () => new Response(null, { status: 405, headers: { Allow: "POST" } });
export { notAllowed as GET, notAllowed as DELETE };
