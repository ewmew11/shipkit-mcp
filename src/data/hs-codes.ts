/**
 * A small sample of 6-digit Harmonized System (HS) subheadings. Codes and
 * descriptions follow the HS nomenclature; `sampleDutyRate` values are
 * illustrative only and are NOT real tariff rates for any country.
 */

export interface HsCode {
  code: string;
  description: string;
  chapter: string;
  keywords: string[];
  /** Illustrative ad-valorem duty rate (fraction). Not a real tariff. */
  sampleDutyRate: number;
}

export const HS_CODES: HsCode[] = [
  { code: "610910", description: "T-shirts, singlets and other vests, knitted or crocheted, of cotton", chapter: "61", keywords: ["t-shirt", "tshirt", "tee", "shirt", "cotton", "apparel", "clothing", "top"], sampleDutyRate: 0.12 },
  { code: "620342", description: "Men's or boys' trousers, breeches and shorts, of cotton", chapter: "62", keywords: ["trousers", "pants", "jeans", "shorts", "cotton", "men", "clothing"], sampleDutyRate: 0.1 },
  { code: "640419", description: "Footwear with outer soles of rubber or plastics and uppers of textile materials, other than sports footwear", chapter: "64", keywords: ["shoes", "sneakers", "footwear", "canvas", "trainers"], sampleDutyRate: 0.15 },
  { code: "420221", description: "Handbags, with outer surface of leather or composition leather", chapter: "42", keywords: ["handbag", "bag", "purse", "leather", "tote"], sampleDutyRate: 0.08 },
  { code: "851713", description: "Smartphones", chapter: "85", keywords: ["smartphone", "phone", "mobile", "cellphone", "iphone", "android"], sampleDutyRate: 0 },
  { code: "847130", description: "Portable automatic data processing machines, weighing not more than 10 kg (laptops)", chapter: "84", keywords: ["laptop", "notebook", "computer", "macbook", "tablet"], sampleDutyRate: 0 },
  { code: "850760", description: "Lithium-ion accumulators (batteries)", chapter: "85", keywords: ["battery", "lithium", "li-ion", "power bank", "powerbank"], sampleDutyRate: 0.03 },
  { code: "330499", description: "Beauty or make-up preparations and skin-care preparations, n.e.s.", chapter: "33", keywords: ["cosmetics", "skincare", "cream", "serum", "makeup", "lotion", "beauty"], sampleDutyRate: 0.05 },
  { code: "090111", description: "Coffee, not roasted, not decaffeinated", chapter: "09", keywords: ["coffee", "green coffee", "beans", "unroasted"], sampleDutyRate: 0.02 },
  { code: "210690", description: "Food preparations not elsewhere specified", chapter: "21", keywords: ["food", "snack", "supplement", "preparation", "sauce mix"], sampleDutyRate: 0.1 },
  { code: "950300", description: "Tricycles, scooters, dolls and other toys; puzzles; scale models", chapter: "95", keywords: ["toy", "toys", "doll", "puzzle", "model", "plush", "lego"], sampleDutyRate: 0.04 },
  { code: "711319", description: "Articles of jewellery of precious metal other than silver", chapter: "71", keywords: ["jewelry", "jewellery", "gold", "ring", "necklace", "bracelet"], sampleDutyRate: 0.06 },
  { code: "392410", description: "Tableware and kitchenware, of plastics", chapter: "39", keywords: ["plastic", "kitchenware", "tableware", "container", "lunchbox", "cup"], sampleDutyRate: 0.05 },
  { code: "940360", description: "Wooden furniture, other than for offices, kitchens or bedrooms", chapter: "94", keywords: ["furniture", "wooden", "wood", "table", "chair", "shelf"], sampleDutyRate: 0.07 },
  { code: "080450", description: "Guavas, mangoes and mangosteens, fresh or dried", chapter: "08", keywords: ["mango", "dried mango", "mangosteen", "guava", "fruit"], sampleDutyRate: 0.09 },
];

/** Illustrative VAT/GST rates by destination. Simplified for demonstration. */
export const SAMPLE_VAT_RATES: Record<string, number> = {
  GB: 0.2, DE: 0.19, FR: 0.2, NL: 0.21, IT: 0.22, ES: 0.21, SE: 0.25, IE: 0.23,
  AU: 0.1, NZ: 0.15, JP: 0.1, SG: 0.09, MY: 0.1, TH: 0.07, AE: 0.05,
  CA: 0.05, US: 0,
};
