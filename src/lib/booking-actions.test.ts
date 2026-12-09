import { describe, expect, it, vi, afterEach } from "vitest";
import { canCancelBooking, receiptStatusLabel } from "./booking-actions";
import { cancellationPreview, commission } from "./pricing";
import { normalizeBookingSummary } from "./booking-summary";
afterEach(() => vi.useRealTimers());
describe("booking rules", () => {
  it("allows owners and admins to cancel active real bookings only", () => {
    const booking = { status: "confirmed", user_id: "owner" };
    expect(canCancelBooking(booking, "owner", false)).toBe(true);
    expect(canCancelBooking(booking, "admin", true)).toBe(true);
    expect(canCancelBooking(booking, "stranger", false)).toBe(false);
    expect(canCancelBooking({ ...booking, isDemo: true }, "owner", true)).toBe(false);
    expect(canCancelBooking({ ...booking, status: "cancelled" }, "owner", true)).toBe(false);
    expect(canCancelBooking(booking, undefined, true)).toBe(false);
  });
  it("returns full refund at and beyond 48 hours", () => {
    vi.useFakeTimers(); vi.setSystemTime(new Date("2026-12-10T00:00:00Z"));
    expect(cancellationPreview({ base: 10000, total: 10400, departure: "2026-12-12", confirmed: true }).refund).toBe(10400);
    expect(cancellationPreview({ base: 10000, total: 10400, departure: "2026-12-13", confirmed: true }).penalty).toBe(0);
  });
  it("splits a late penalty 10% agency and 5% platform", () => {
    vi.useFakeTimers(); vi.setSystemTime(new Date("2026-12-10T01:00:00Z"));
    expect(cancellationPreview({ base: 10000, total: 10400, departure: "2026-12-12", confirmed: true })).toMatchObject({ agency: 1000, platform: 500, penalty: 1500, refund: 8900 });
  });
  it("splits commission into 4% customer and 8% agency", () => {
    expect(commission(10000)).toMatchObject({ serviceFee: 400, agencyFee: 800, platformRevenue: 1200, customerTotal: 10400, agencyPayout: 9200 });
    expect(normalizeBookingSummary({ total: 2, cancelled: 1, gross: 10400, customerFee: 400, agencyFee: 800 }).gross).toBe(10400);
  });
  it("does not claim delivery when email setup is absent", () => {
    expect(receiptStatusLabel("awaiting_email_setup")).toBe("unavailable");
    expect(receiptStatusLabel(null)).toBe("unavailable");
    expect(receiptStatusLabel("queued")).toBe("queued");
    expect(receiptStatusLabel("sent")).toBe("sent");
  });
});
