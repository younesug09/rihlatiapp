import { describe, expect, it } from "vitest";
import { demoBookings, getDemoBooking, withBookingFallback } from "./booking-access";

describe("booking demo fallback", () => {
  it("shows both labeled demo bookings when the database list is empty", () => {
    const result = withBookingFallback([], demoBookings);

    expect(result.map((booking) => booking.booking_ref)).toEqual(["DEMO-TAGHIT-1001", "DEMO-ORAN-1002"]);
    expect(result.every((booking) => booking.isDemo)).toBe(true);
  });

  it("never mixes demo bookings into a non-empty database list", () => {
    const result = withBookingFallback(
      [{ id: "real-booking", booking_ref: "REAL-1001" }],
      [{ id: "demo-booking", booking_ref: "DEMO-1001" }],
    );

    expect(result).toHaveLength(1);
    expect(result[0]?.booking_ref).toBe("REAL-1001");
    expect(result.some((booking) => booking.id === "demo-booking")).toBe(false);
  });

  it("opens demo details only for a known demo booking ID", () => {
    expect(getDemoBooking("demo-booking-taghit")?.trips.destination).toBe("تاغيت، بشار");
    expect(getDemoBooking("private-real-booking-id")).toBeUndefined();
  });
});
