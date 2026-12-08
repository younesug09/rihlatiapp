export type DemoBooking = {
  id: string;
  booking_ref: string;
  status: string;
  payment_status: string;
  check_in: string;
  check_out: string;
  guests: number;
  total_price: number;
  base_price: number;
  service_fee: number;
  refund_amount: null;
  penalty_amount: null;
  flexstay_status: null;
  notes: string;
  created_at: string;
  traveler_name: string;
  isDemo: true;
  trips: {
    title: string;
    destination: string;
    departure_date: string;
  };
  agencies: {
    name: string;
  };
};

export const demoBookings: DemoBooking[] = [
  {
    id: "demo-booking-taghit",
    booking_ref: "DEMO-TAGHIT-1001",
    status: "confirmed",
    payment_status: "paid",
    check_in: "2026-12-18",
    check_out: "2026-12-21",
    guests: 2,
    total_price: 20800,
    base_price: 20000,
    service_fee: 800,
    refund_amount: null,
    penalty_amount: null,
    flexstay_status: null,
    notes: "حجز تجريبي لعرض تفاصيل رحلة مؤكدة.",
    created_at: "2026-12-01T10:30:00.000Z",
    traveler_name: "مسافر رحلتي التجريبي",
    isDemo: true,
    trips: {
      title: "مغامرة صحراء تاغيت",
      destination: "تاغيت، بشار",
      departure_date: "2026-12-18",
    },
    agencies: { name: "وكالة الساورة للأسفار — بيانات تجريبية" },
  },
  {
    id: "demo-booking-oran",
    booking_ref: "DEMO-ORAN-1002",
    status: "pending",
    payment_status: "unpaid",
    check_in: "2026-12-28",
    check_out: "2026-12-30",
    guests: 1,
    total_price: 12480,
    base_price: 12000,
    service_fee: 480,
    refund_amount: null,
    penalty_amount: null,
    flexstay_status: null,
    notes: "طلب تجريبي قيد المراجعة لعرض حالة الحجز قبل التأكيد.",
    created_at: "2026-12-05T14:15:00.000Z",
    traveler_name: "مسافر رحلتي التجريبي",
    isDemo: true,
    trips: {
      title: "جولة وهران التاريخية والساحلية",
      destination: "وهران",
      departure_date: "2026-12-28",
    },
    agencies: { name: "وكالة وهران للسياحة — بيانات تجريبية" },
  },
];

/** Real database rows always win; demos appear only for a successfully loaded empty list. */
export function withBookingFallback<T>(rows: readonly T[] | null | undefined, fallback: readonly T[]): T[] {
  return rows?.length ? [...rows] : [...fallback];
}

export function getDemoBooking(id: string): DemoBooking | undefined {
  return demoBookings.find((booking) => booking.id === id);
}
