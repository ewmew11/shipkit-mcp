import { timingSafeEqual } from "node:crypto";

/**
 * Optional bearer-token auth for the MCP endpoint. When `token` is undefined
 * the endpoint stays open (local development); when set, every request must
 * send `Authorization: Bearer <token>`.
 */
export function checkBearer(request: Request, token: string | undefined): Response | null {
  if (!token) return null;

  const header = request.headers.get("authorization") ?? "";
  const [scheme, presented = ""] = header.split(" ", 2);
  const ok = scheme?.toLowerCase() === "bearer" && safeEqual(presented, token);
  if (ok) return null;

  return new Response(JSON.stringify({ error: "unauthorized", message: "Send Authorization: Bearer <token>." }), {
    status: 401,
    headers: {
      "content-type": "application/json",
      "www-authenticate": 'Bearer realm="shipkit-mcp"',
    },
  });
}

/** Constant-time comparison, so response timing doesn't leak the token. */
function safeEqual(a: string, b: string): boolean {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  return ab.length === bb.length && timingSafeEqual(ab, bb);
}
