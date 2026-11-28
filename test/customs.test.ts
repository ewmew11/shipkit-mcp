import { describe, expect, test } from "bun:test";
import { estimateLandedCost, searchHsCodes } from "../src/lib/customs";

describe("searchHsCodes", () => {
  test("finds codes by keyword", () => {
    expect(searchHsCodes("cotton t-shirt")[0]!.code).toBe("610910");
    expect(searchHsCodes("dried mango")[0]!.code).toBe("080450");
  });

  test("finds codes by numeric prefix", () => {
    expect(searchHsCodes("8517").map((m) => m.code)).toEqual(["851713"]);
  });

  test("returns nothing for unrelated queries", () => {
    expect(searchHsCodes("spaceship")).toEqual([]);
  });
});

describe("estimateLandedCost", () => {
  test("applies duty on CIF value and VAT on top of duty", () => {
    const r = estimateLandedCost({ hsCode: "610910", destination: "gb", goodsValue: 100, shippingCost: 20 });
    expect(r.customsValue).toBe(120);
    expect(r.duty).toBe(14.4); // 12% sample rate
    expect(r.vat).toBe(26.88); // 20% of 134.40
    expect(r.total).toBe(161.28);
  });

  test("throws on unknown HS codes", () => {
    expect(() =>
      estimateLandedCost({ hsCode: "000000", destination: "US", goodsValue: 1, shippingCost: 1 }),
    ).toThrow(/Unknown HS code/);
  });
});
