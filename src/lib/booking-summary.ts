export function normalizeBookingSummary(input: unknown) {
  const row = input && typeof input === "object" ? input as Record<string, unknown> : {};
  const number = (key: string) => { const value = Number(row[key] ?? 0); return Number.isFinite(value) ? value : 0; };
  return { total: number("total"), cancelled: number("cancelled"), gross: number("gross"), customerFee: number("customerFee"), agencyFee: number("agencyFee") };
}
