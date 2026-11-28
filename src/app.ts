import { createMcpHandler } from "@modelcontextprotocol/server";
import { Elysia } from "elysia";
import { checkBearer } from "./auth";
import { createServer } from "./mcp/server";

export interface AppOptions {
  /** Require `Authorization: Bearer <token>` on /mcp. Defaults to `SHIPKIT_TOKEN`. */
  token?: string;
}

export function createApp({ token = process.env.SHIPKIT_TOKEN || undefined }: AppOptions = {}) {
  const mcpHandler = createMcpHandler(() => createServer(), {
    onerror: (err) => console.error("[mcp]", err),
  });

  return new Elysia()
    .get("/", () => ({
      name: "shipkit-mcp",
      description: "MCP server for shipping rates, HS codes and landed cost (mock data)",
      mcpEndpoint: "/mcp",
      auth: token ? "bearer" : "none",
    }))
    .get("/health", () => ({ status: "ok" }))
    // Hand the raw Request to the MCP SDK. `parse: "none"` stops Elysia from
    // consuming the body first.
    .all("/mcp", ({ request }) => checkBearer(request, token) ?? mcpHandler.fetch(request), { parse: "none" });
}

export const app = createApp();
export type App = ReturnType<typeof createApp>;
