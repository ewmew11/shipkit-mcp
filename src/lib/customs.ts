import { HS_CODES, SAMPLE_VAT_RATES, type HsCode } from "../data/hs-codes";

export interface HsMatch extends HsCode {
  score: number;
}

const tokenize = (s: string) =>
  s.toLowerCase().split(/[^a-z0-9-]+/).filter((t) => t.length > 1);

/**
 * Keyword search over the sample HS dataset. Exact keyword hits weigh more
 * than description hits; a code prefix (e.g. "6109") matches directly.
 */
export function searchHsCodes(query: string, limit = 5): HsMatch[] {
  const q = query.trim().toLowerCase();
  if (/^\d{2,6}$/.test(q)) {
    return HS_CODES.filter((h) => h.code.startsWith(q))
      .slice(0, limit)
      .map((h) => ({ ...h, score: 1 }));
  }

  const terms = tokenize(q);
  if (terms.length === 0) return [];

  return HS_CODES.map((h) => {
    const desc = h.description.toLowerCase();
    let score = 0;
    for (const t of terms) {
      if (h.keywords.includes(t)) score += 3;
      else if (h.keywords.some((k) => k.includes(t))) score += 2;
      if (desc.includes(t)) score += 1;
    }
    return { ...h, score };
  })
    .filter((m) => m.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}

export function findHsCode(code: string): HsCode | undefined {
  return HS_CODES.find((h) => h.code === code);
}

export interface LandedCost {
  hsCode: string;
  destination: string;
  goodsValue: number;
  shippingCost: number;
  /** Customs value on a CIF-style basis (goods + shipping). */
  customsValue: number;
  dutyRate: number;
  duty: number;
  vatRate: number;
  vat: number;
  total: number;
  currency: "USD";
  disclaimer: string;
}

const round2 = (n: number) => Math.round(n * 100) / 100;

export function estimateLandedCost(input: {
  hsCode: string;
  destination: string;
  goodsValue: number;
  shippingCost: number;
}): LandedCost {
  const hs = findHsCode(input.hsCode);
  if (!hs) throw new Error(`Unknown HS code ${input.hsCode}. Use search_hs_codes first.`);

  const destination = input.destination.toUpperCase();
  const customsValue = input.goodsValue + input.shippingCost;
  const duty = customsValue * hs.sampleDutyRate;
  const vatRate = SAMPLE_VAT_RATES[destination] ?? 0;
  const vat = (customsValue + duty) * vatRate;

  return {
    hsCode: hs.code,
    destination,
    goodsValue: round2(input.goodsValue),
    shippingCost: round2(input.shippingCost),
    customsValue: round2(customsValue),
    dutyRate: hs.sampleDutyRate,
    duty: round2(duty),
    vatRate,
    vat: round2(vat),
    total: round2(customsValue + duty + vat),
    currency: "USD",
    disclaimer: "Illustrative estimate from sample data. Not real tariff or tax advice.",
  };
}
