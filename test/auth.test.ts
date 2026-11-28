import { Client, StreamableHTTPClientTransport } from "@modelcontextprotocol/client";
import { describe, expect, test } from "bun:test";
import { createApp } from "../src/app";

const initialize = (headers: Record<string, string> = {}) =>
  new Request("http://localhost/mcp", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      accept: "application/json, text/event-stream",
      "mcp-protocol-version": "2025-06-18",
      ...headers,
    },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method: "initialize",
      params: { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "t", version: "1" } },
    }),
  });

describe("bearer auth on /mcp", () => {
  test("is open when no token is configured", async () => {
    const res = await createApp({ token: undefined }).handle(initialize());
    expect(res.status).toBe(200);
  });

  test("rejects a missing token with 401 and a WWW-Authenticate header", async () => {
    const res = await createApp({ token: "s3cret" }).handle(initialize());
    expect(res.status).toBe(401);
    expect(res.headers.get("www-authenticate")).toContain("Bearer");
  });

  test("rejects a wrong token", async () => {
    const res = await createApp({ token: "s3cret" }).handle(initialize({ authorization: "Bearer nope" }));
    expect(res.status).toBe(401);
  });

  test("accepts the right token through the real MCP client", async () => {
    const app = createApp({ token: "s3cret" });
    const client = new Client({ name: "auth-test", version: "1.0.0" });
    await client.connect(
      new StreamableHTTPClientTransport(new URL("http://localhost/mcp"), {
        fetch: (input, init) => app.handle(new Request(String(input), init)),
        requestInit: { headers: { authorization: "Bearer s3cret" } },
      }),
    );
    const { tools } = await client.listTools();
    expect(tools.length).toBe(4);
    await client.close();
  });

  test("health stays public", async () => {
    const res = await createApp({ token: "s3cret" }).handle(new Request("http://localhost/health"));
    expect(res.status).toBe(200);
  });
});
