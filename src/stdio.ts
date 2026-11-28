import { StdioServerTransport } from "@modelcontextprotocol/server/stdio";
import { createServer } from "./mcp/server";

// For MCP clients that launch the server as a subprocess (e.g. Claude Desktop).
await createServer().connect(new StdioServerTransport());
