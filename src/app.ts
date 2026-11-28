import { createMcpHandler } from "@modelcontextprotocol/server";
import { Elysia } from "elysia";
import { createServer } from "./mcp/server";

export const mcpHandler = createMcpHandler(() => createServer(), {
  onerror: (err) => console.error("[mcp]", err),
});

export const app = new Elysia()
  .get("/", () => ({
    name: "shipkit-mcp",
    description: "MCP server for shipping rates, HS codes and landed cost (mock data)",
    mcpEndpoint: "/mcp",
  }))
  .get("/health", () => ({ status: "ok" }))
  // Hand the raw Request to the MCP SDK. `parse: "none"` stops Elysia from
  // consuming the body first.
  .all("/mcp", ({ request }) => mcpHandler.fetch(request), { parse: "none" });

export type App = typeof app;
