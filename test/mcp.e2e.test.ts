import { Client, StreamableHTTPClientTransport } from "@modelcontextprotocol/client";
import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { app } from "../src/app";

// Drive the real Elysia app through the MCP client, without opening a port.
const fetchViaApp = (input: string | URL | Request, init?: RequestInit) =>
  app.handle(new Request(String(input), init));

let client: Client;

beforeAll(async () => {
  client = new Client({ name: "e2e-test", version: "1.0.0" });
  await client.connect(
    new StreamableHTTPClientTransport(new URL("http://localhost/mcp"), { fetch: fetchViaApp }),
  );
});

afterAll(async () => {
  await client.close();
});

describe("MCP over Elysia", () => {
  test("lists all tools", async () => {
    const { tools } = await client.listTools();
    expect(tools.map((t) => t.name).sort()).toEqual([
      "calculate_chargeable_weight",
      "estimate_landed_cost",
      "quote_shipping_rates",
      "search_hs_codes",
    ]);
  });

  test("quotes rates with structured output", async () => {
    const res = await client.callTool({
      name: "quote_shipping_rates",
      arguments: { weightKg: 2, lengthCm: 30, widthCm: 20, heightCm: 15, destination: "jp" },
    });
    const data = res.structuredContent as { destination: string; quotes: { total: number }[] };
    expect(data.destination).toBe("JP");
    expect(data.quotes.length).toBe(3);
  });

  test("returns a tool error for unknown HS codes", async () => {
    const res = await client.callTool({
      name: "estimate_landed_cost",
      arguments: { hsCode: "000000", destination: "US", goodsValue: 10, shippingCost: 5 },
    });
    expect(res.isError).toBe(true);
  });

  test("reads the carriers resource", async () => {
    const res = await client.readResource({ uri: "shipkit://carriers" });
    const carriers = JSON.parse((res.contents[0] as { text: string }).text);
    expect(carriers).toHaveLength(3);
  });

  test("reads a zone through the resource template", async () => {
    const res = await client.readResource({ uri: "shipkit://zones/gb" });
    const zone = JSON.parse((res.contents[0] as { text: string }).text);
    expect(zone).toMatchObject({ country: "GB", zone: 4, listed: true });
    expect(zone.carriers).toHaveLength(3);
  });

  test("unknown countries fall back to zone 5", async () => {
    const res = await client.readResource({ uri: "shipkit://zones/ZZ" });
    expect(JSON.parse((res.contents[0] as { text: string }).text)).toMatchObject({ zone: 5, listed: false });
  });

  test("lists zone resources and completes country codes", async () => {
    const { resources } = await client.listResources();
    expect(resources.some((r) => r.uri === "shipkit://zones/TH")).toBe(true);
    const completion = await client.complete({
      ref: { type: "ref/resource", uri: "shipkit://zones/{country}" },
      argument: { name: "country", value: "s" },
    });
    expect(completion.completion.values).toEqual(expect.arrayContaining(["SG", "SA", "SE"]));
  });

  test("health endpoint responds", async () => {
    const res = await app.handle(new Request("http://localhost/health"));
    expect(await res.json()).toEqual({ status: "ok" });
  });
});
