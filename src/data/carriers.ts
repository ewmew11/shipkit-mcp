/**
 * Mock carrier catalogue. These carriers, prices and zones are fictional and
 * exist only to demonstrate the rating logic.
 */

export type ServiceLevel = "express" | "standard" | "economy";

export interface Carrier {
  id: string;
  name: string;
  service: ServiceLevel;
  /** Volumetric divisor in cm³/kg (e.g. 5000 means L×W×H / 5000). */
  volumetricDivisor: number;
  /** Flat fee per shipment in USD. */
  baseFee: number;
  /** Price per chargeable kg in USD, indexed by zone (1–5). */
  perKgByZone: [number, number, number, number, number];
  /** Fuel surcharge as a fraction of the freight charge. */
  fuelSurcharge: number;
  /** Transit days [min, max], indexed by zone (1–5). */
  transitDaysByZone: [number, number][];
  /** Maximum chargeable weight the service accepts, in kg. */
  maxWeightKg: number;
}

export const CARRIERS: Carrier[] = [
  {
    id: "swift-express",
    name: "Swift Express",
    service: "express",
    volumetricDivisor: 5000,
    baseFee: 18,
    perKgByZone: [6.5, 8.0, 10.5, 13.0, 16.0],
    fuelSurcharge: 0.18,
    transitDaysByZone: [[1, 2], [2, 3], [2, 4], [3, 5], [4, 6]],
    maxWeightKg: 70,
  },
  {
    id: "globelink-standard",
    name: "GlobeLink Standard",
    service: "standard",
    volumetricDivisor: 6000,
    baseFee: 9,
    perKgByZone: [4.0, 5.2, 6.8, 8.5, 10.5],
    fuelSurcharge: 0.12,
    transitDaysByZone: [[3, 5], [4, 7], [5, 8], [6, 10], [7, 12]],
    maxWeightKg: 30,
  },
  {
    id: "valuepost-economy",
    name: "ValuePost Economy",
    service: "economy",
    volumetricDivisor: 8000,
    baseFee: 4,
    perKgByZone: [2.5, 3.4, 4.5, 5.8, 7.2],
    fuelSurcharge: 0.05,
    transitDaysByZone: [[7, 12], [8, 15], [10, 18], [12, 21], [14, 28]],
    maxWeightKg: 20,
  },
];

/**
 * Destination zones by ISO 3166-1 alpha-2 country code. Countries not listed
 * fall into zone 5.
 */
export const ZONES: Record<string, 1 | 2 | 3 | 4 | 5> = {
  // Zone 1: nearby Southeast Asia
  TH: 1, MY: 1, SG: 1, VN: 1, LA: 1, KH: 1, MM: 1,
  // Zone 2: wider Asia
  ID: 2, PH: 2, CN: 2, HK: 2, TW: 2, JP: 2, KR: 2, IN: 2,
  // Zone 3: Oceania and Middle East
  AU: 3, NZ: 3, AE: 3, SA: 3, QA: 3,
  // Zone 4: Europe
  GB: 4, DE: 4, FR: 4, NL: 4, IT: 4, ES: 4, SE: 4, IE: 4,
  // Zone 5: Americas and rest of world (default)
  US: 5, CA: 5, MX: 5, BR: 5,
};
