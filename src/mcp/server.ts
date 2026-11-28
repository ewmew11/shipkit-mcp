import { McpServer, ResourceTemplate } from "@modelcontextprotocol/server";
import { z } from "zod";
import { CARRIERS, ZONES } from "../data/carriers";
import { estimateLandedCost, searchHsCodes } from "../lib/customs";
import { chargeableWeight, quoteAll, zoneFor } from "../lib/shipping";

const country = z
  .string()
  .regex(/^[A-Za-z]{2}$/, "Use an ISO 3166-1 alpha-2 code, e.g. US, GB, JP")
  .transform((s) => s.toUpperCase())
  .describe("Destination country as an ISO 3166-1 alpha-2 code (e.g. US, GB, JP)");

const parcelShape = {
  weightKg: z.number().positive().max(1000).describe("Actual weight in kilograms"),
  lengthCm: z.number().positive().max(300).describe("Length in centimetres"),
  widthCm: z.number().positive().max(300).describe("Width in centimetres"),
  heightCm: z.number().positive().max(300).describe("Height in centimetres"),
};

const rateQuote = z.object({
  carrierId: z.string(),
  carrierName: z.string(),
  service: z.enum(["express", "standard", "economy"]),
  zone: z.number(),
  chargeableKg: z.number(),
  weightBasis: z.enum(["actual", "volumetric"]),
  freight: z.number(),
  fuelSurcharge: z.number(),
  total: z.number(),
  currency: z.literal("USD"),
  transitDays: z.object({ min: z.number(), max: z.number() }),
});

/** Wrap a structured result as both text and structuredContent. */
const result = <T extends Record<string, unknown>>(data: T) => ({
  content: [{ type: "text" as const, text: JSON.stringify(data, null, 2) }],
  structuredContent: data,
});

export function createServer(): McpServer {
  const server = new McpServer({ name: "shipkit-mcp", version: "0.1.0" });

  server.registerTool(
    "calculate_chargeable_weight",
    {
      title: "Calculate chargeable weight",
      description:
        "Compare actual and volumetric weight for a parcel and return the billable weight, rounded up to the next 0.5 kg.",
      inputSchema: z.object({
        ...parcelShape,
        divisor: z
          .number()
          .int()
          .positive()
          .default(5000)
          .describe("Volumetric divisor in cm³/kg. 5000 is common for express, 6000 for standard."),
      }),
      outputSchema: z.object({
        actualKg: z.number(),
        volumetricKg: z.number(),
        chargeableKg: z.number(),
        basis: z.enum(["actual", "volumetric"]),
      }),
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async ({ divisor, ...parcel }) => result({ ...chargeableWeight(parcel, divisor) }),
  );

  server.registerTool(
    "quote_shipping_rates",
    {
      title: "Quote shipping rates",
      description:
        "Get rate quotes from all mock carriers for a parcel to a destination country, sorted by price or speed. Carriers that cannot take the parcel's weight are left out.",
      inputSchema: z.object({
        ...parcelShape,
        destination: country,
        service: z.enum(["express", "standard", "economy"]).optional().describe("Only quote this service level"),
        sortBy: z.enum(["price", "speed"]).default("price"),
      }),
      outputSchema: z.object({ destination: z.string(), quotes: z.array(rateQuote) }),
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async ({ destination, service, sortBy, ...parcel }) =>
      result({ destination, quotes: quoteAll(parcel, destination, { service, sortBy }) }),
  );

  server.registerTool(
    "search_hs_codes",
    {
      title: "Search HS codes",
      description:
        "Find likely 6-digit HS (Harmonized System) codes for a product description, or look up codes by numeric prefix (e.g. '6109'). Searches a small sample dataset.",
      inputSchema: z.object({
        query: z.string().min(1).max(200).describe("Product description or HS code prefix"),
        limit: z.number().int().min(1).max(15).default(5),
      }),
      outputSchema: z.object({
        query: z.string(),
        matches: z.array(
          z.object({ code: z.string(), description: z.string(), chapter: z.string(), score: z.number() }),
        ),
      }),
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async ({ query, limit }) =>
      result({
        query,
        matches: searchHsCodes(query, limit).map(({ code, description, chapter, score }) => ({
          code,
          description,
          chapter,
          score,
        })),
      }),
  );

  server.registerTool(
    "estimate_landed_cost",
    {
      title: "Estimate landed cost",
      description:
        "Estimate duty, VAT/GST and the total landed cost for goods shipped to a destination, using sample rates. Get the HS code from search_hs_codes and the shipping cost from quote_shipping_rates.",
      inputSchema: z.object({
        hsCode: z.string().regex(/^\d{6}$/).describe("6-digit HS code"),
        destination: country,
        goodsValue: z.number().nonnegative().describe("Value of the goods in USD"),
        shippingCost: z.number().nonnegative().describe("Shipping cost in USD"),
      }),
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async (input) => {
      try {
        return result({ ...estimateLandedCost(input) });
      } catch (err) {
        return { isError: true, content: [{ type: "text" as const, text: (err as Error).message }] };
      }
    },
  );

  server.registerResource(
    "carriers",
    "shipkit://carriers",
    {
      title: "Carrier catalogue",
      description: "The mock carriers, their pricing by zone and transit times.",
      mimeType: "application/json",
    },
    async (uri) => ({
      contents: [{ uri: uri.href, mimeType: "application/json", text: JSON.stringify(CARRIERS, null, 2) }],
    }),
  );

  server.registerResource(
    "zone",
    new ResourceTemplate("shipkit://zones/{country}", {
      list: async () => ({
        resources: Object.keys(ZONES).map((code) => ({
          uri: `shipkit://zones/${code}`,
          name: `Zone for ${code}`,
          mimeType: "application/json",
        })),
      }),
      complete: {
        country: (value) =>
          Object.keys(ZONES).filter((code) => code.startsWith(String(value ?? "").toUpperCase())),
      },
    }),
    {
      title: "Destination zone",
      description: "The pricing zone for a destination country and the carriers that serve it, with per-kg rates.",
      mimeType: "application/json",
    },
    async (uri, { country }) => {
      const code = String(Array.isArray(country) ? country[0] : country).toUpperCase();
      const zone = zoneFor(code);
      const carriers = CARRIERS.map((c) => ({
        id: c.id,
        name: c.name,
        service: c.service,
        perKgUsd: c.perKgByZone[zone - 1],
        transitDays: c.transitDaysByZone[zone - 1],
        maxWeightKg: c.maxWeightKg,
      }));
      const data = { country: code, zone, listed: code in ZONES, carriers };
      return { contents: [{ uri: uri.href, mimeType: "application/json", text: JSON.stringify(data, null, 2) }] };
    },
  );

  server.registerPrompt(
    "plan_shipment",
    {
      title: "Plan a shipment",
      description: "Walk through classifying a product, quoting rates and estimating landed cost.",
      argsSchema: z.object({
        product: z.string().describe("What is being shipped"),
        destination: z.string().describe("Destination country code"),
      }),
    },
    ({ product, destination }) => ({
      messages: [
        {
          role: "user" as const,
          content: {
            type: "text" as const,
            text:
              `I want to ship "${product}" to ${destination}. ` +
              "1) Use search_hs_codes to classify it. 2) Ask me for weight, dimensions and value if you don't have them. " +
              "3) Use quote_shipping_rates and recommend the cheapest and the fastest option. " +
              "4) Use estimate_landed_cost with the recommended rate and summarise the total cost.",
          },
        },
      ],
    }),
  );

  return server;
}
