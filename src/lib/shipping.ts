import { CARRIERS, ZONES, type Carrier, type ServiceLevel } from "../data/carriers";

export interface Parcel {
  weightKg: number;
  lengthCm: number;
  widthCm: number;
  heightCm: number;
}

export interface ChargeableWeight {
  actualKg: number;
  volumetricKg: number;
  chargeableKg: number;
  basis: "actual" | "volumetric";
}

const round2 = (n: number) => Math.round(n * 100) / 100;

/** Round a weight up to the next 0.5 kg step, as carriers usually bill. */
export const roundUpToHalfKg = (kg: number) => Math.ceil(kg * 2) / 2;

export function chargeableWeight(parcel: Parcel, divisor: number): ChargeableWeight {
  const volumetricKg = (parcel.lengthCm * parcel.widthCm * parcel.heightCm) / divisor;
  const billable = Math.max(parcel.weightKg, volumetricKg);
  return {
    actualKg: round2(parcel.weightKg),
    volumetricKg: round2(volumetricKg),
    chargeableKg: roundUpToHalfKg(billable),
    basis: volumetricKg > parcel.weightKg ? "volumetric" : "actual",
  };
}

export function zoneFor(countryCode: string): 1 | 2 | 3 | 4 | 5 {
  return ZONES[countryCode.toUpperCase()] ?? 5;
}

export interface RateQuote {
  carrierId: string;
  carrierName: string;
  service: ServiceLevel;
  zone: number;
  chargeableKg: number;
  weightBasis: "actual" | "volumetric";
  freight: number;
  fuelSurcharge: number;
  total: number;
  currency: "USD";
  transitDays: { min: number; max: number };
}

export function quoteCarrier(carrier: Carrier, parcel: Parcel, destination: string): RateQuote | null {
  const zone = zoneFor(destination);
  const weight = chargeableWeight(parcel, carrier.volumetricDivisor);
  if (weight.chargeableKg > carrier.maxWeightKg) return null;

  const perKg = carrier.perKgByZone[zone - 1]!;
  const freight = carrier.baseFee + perKg * weight.chargeableKg;
  const fuel = freight * carrier.fuelSurcharge;
  const [min, max] = carrier.transitDaysByZone[zone - 1]!;

  return {
    carrierId: carrier.id,
    carrierName: carrier.name,
    service: carrier.service,
    zone,
    chargeableKg: weight.chargeableKg,
    weightBasis: weight.basis,
    freight: round2(freight),
    fuelSurcharge: round2(fuel),
    total: round2(freight + fuel),
    currency: "USD",
    transitDays: { min, max },
  };
}

export type SortBy = "price" | "speed";

export function quoteAll(
  parcel: Parcel,
  destination: string,
  opts: { service?: ServiceLevel; sortBy?: SortBy } = {},
): RateQuote[] {
  const quotes = CARRIERS.filter((c) => !opts.service || c.service === opts.service)
    .map((c) => quoteCarrier(c, parcel, destination))
    .filter((q): q is RateQuote => q !== null);

  const sortBy = opts.sortBy ?? "price";
  return quotes.sort((a, b) =>
    sortBy === "price"
      ? a.total - b.total
      : a.transitDays.max - b.transitDays.max || a.total - b.total,
  );
}
