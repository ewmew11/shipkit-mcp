import { describe, expect, test } from "bun:test";
import { chargeableWeight, quoteAll, roundUpToHalfKg, zoneFor } from "../src/lib/shipping";

describe("chargeableWeight", () => {
  test("uses actual weight for dense parcels", () => {
    const w = chargeableWeight({ weightKg: 3.2, lengthCm: 20, widthCm: 20, heightCm: 10 }, 5000);
    expect(w).toEqual({ actualKg: 3.2, volumetricKg: 0.8, chargeableKg: 3.5, basis: "actual" });
  });

  test("uses volumetric weight for bulky parcels", () => {
    const w = chargeableWeight({ weightKg: 1, lengthCm: 50, widthCm: 40, heightCm: 30 }, 5000);
    expect(w.volumetricKg).toBe(12);
    expect(w.chargeableKg).toBe(12);
    expect(w.basis).toBe("volumetric");
  });

  test("rounds up to the next half kilo", () => {
    expect(roundUpToHalfKg(1.01)).toBe(1.5);
    expect(roundUpToHalfKg(1.5)).toBe(1.5);
    expect(roundUpToHalfKg(1.51)).toBe(2);
  });
});

describe("zoneFor", () => {
  test("maps known countries and defaults to zone 5", () => {
    expect(zoneFor("sg")).toBe(1);
    expect(zoneFor("GB")).toBe(4);
    expect(zoneFor("ZZ")).toBe(5);
  });
});

describe("quoteAll", () => {
  const parcel = { weightKg: 2, lengthCm: 30, widthCm: 20, heightCm: 15 };

  test("sorts by price by default", () => {
    const quotes = quoteAll(parcel, "JP");
    expect(quotes.length).toBe(3);
    const totals = quotes.map((q) => q.total);
    expect(totals).toEqual([...totals].sort((a, b) => a - b));
  });

  test("sorts by speed", () => {
    expect(quoteAll(parcel, "JP", { sortBy: "speed" })[0]!.service).toBe("express");
  });

  test("filters by service level", () => {
    const quotes = quoteAll(parcel, "US", { service: "economy" });
    expect(quotes.map((q) => q.service)).toEqual(["economy"]);
  });

  test("drops carriers over their weight limit", () => {
    const heavy = { weightKg: 35, lengthCm: 40, widthCm: 40, heightCm: 40 };
    expect(quoteAll(heavy, "DE").map((q) => q.carrierId)).toEqual(["swift-express"]);
  });
});
