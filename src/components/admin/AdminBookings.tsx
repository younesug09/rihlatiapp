import { useCallback, useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/hooks/useLanguage";
import { CancelBooking } from "@/components/bookings/CancelBooking";
import { bookingStatusLabel, paymentStatusLabel } from "@/lib/booking-labels";
import { normalizeBookingSummary } from "@/lib/booking-summary";

type AdminUser = { id: string; email: string; fullName: string; wilaya: string; phone?: string; roles: string[]; createdAt: string };
type Booking = { id: string; user_id: string; booking_ref: string | null; status: string; payment_status: string; payment_method: string | null; check_in: string; check_out: string; guests: number; total_price: number; base_price: number | null; service_fee: number | null; agency_fee: number | null; agency_payout: number | null; traveler_name: string | null; traveler_phone: string | null; created_at: string; notes: string | null; cancellation_reason: string | null; refund_amount: number | null; trips: { title: string; destination: string; departure_date: string | null } | null; agencies: { name: string; email: string | null; phone: string | null; wilaya: string | null } | null };

export function AdminBookingStats() {
  const { tr } = useLanguage();
  const [summary, setSummary] = useState<ReturnType<typeof normalizeBookingSummary> | null>(null);
  const [error, setError] = useState(false);
  useEffect(() => { let active = true; void supabase.rpc("admin_booking_summary").then(({ data, error }) => { if (active) { setError(Boolean(error)); if (!error) setSummary(normalizeBookingSummary(data)); } }); return () => { active = false; }; }, []);
  if (error) return <p className="text-destructive">{tr("تعذّر تحميل الإجماليات", "Totaux indisponibles", "Could not load totals")}</p>;
  if (!summary) return <div className="h-32 animate-pulse rounded-lg bg-secondary" />;
  const money = (n: number) => `${n.toLocaleString()} د.ج`;
  const items = [
    [tr("إجمالي الحجوزات", "Total réservations", "Total bookings"), summary.total],
    [tr("إجمالي قيمة الحجوزات المؤكدة", "Valeur totale confirmée", "Confirmed gross revenue"), money(summary.gross)],
    [tr("عمولة المنصة 12%", "Commission plateforme 12 %", "Platform commission 12%"), money(summary.customerFee + summary.agencyFee)],
    [tr("رسوم العميل 4%", "Frais client 4 %", "Customer fee 4%"), money(summary.customerFee)],
    [tr("رسوم الوكالة 8%", "Frais agence 8 %", "Agency fee 8%"), money(summary.agencyFee)],
    [tr("الحجوزات الملغاة", "Réservations annulées", "Cancelled bookings"), summary.cancelled],
  ];
  return <section className="mb-6"><div className="grid grid-cols-2 gap-3 xl:grid-cols-3">{items.map(([label, value]) => <div key={String(label)} className="min-w-0 rounded-lg border border-border bg-card p-5"><p className="break-words text-2xl font-black text-primary">{value}</p><p className="mt-2 text-sm text-muted-foreground">{label}</p></div>)}</div><p className="mt-3 text-xs text-muted-foreground">{tr("القيمة تشمل رسوم العميل؛ العمولات من الحجوزات المؤكدة والمكتملة فقط، وليست إثبات تحصيل الأموال.", "Valeur incluant les frais client ; commissions des réservations confirmées/terminées, pas une preuve d'encaissement.", "Gross includes customer fees; commission uses confirmed/completed bookings only, not proof of collected payments.")}</p></section>;
}

export function AdminBookings({ users }: { users: AdminUser[] }) {
  const { tr } = useLanguage();
  const [rows, setRows] = useState<Booking[]>([]);
  const [page, setPage] = useState(0);
  const [count, setCount] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [error, setError] = useState(false);
  const [loading, setLoading] = useState(true);
  const load = useCallback(async () => {
    setLoading(true);
    const { data, error, count } = await supabase.from("bookings").select("*, trips(title, destination, departure_date), agencies(name, email, phone, wilaya)", { count: "exact" }).order("created_at", { ascending: false }).range(page * 25, page * 25 + 24);
    setError(Boolean(error)); setRows((data as Booking[] | null) ?? []); setCount(count ?? 0); setLoading(false);
  }, [page]);
  useEffect(() => { void load(); }, [load]);
  const booking = rows.find(b => b.id === selected);
  const user = users.find(u => u.id === booking?.user_id);
  return <div className="space-y-5">
    {loading ? <div className="h-40 animate-pulse rounded-lg bg-secondary" /> : error ? <p className="text-destructive">{tr("تعذّر تحميل الحجوزات", "Réservations indisponibles", "Could not load bookings")}</p> : <div className="rounded-lg border border-border bg-card">{rows.length === 0 && <p className="p-6">{tr("لا توجد حجوزات", "Aucune réservation", "No bookings")}</p>}{rows.map(b => <div key={b.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-border p-4"><div className="min-w-0"><p className="font-bold">{b.booking_ref} · {b.trips?.title ?? b.notes ?? "Rihlaty"}</p><p className="text-sm text-muted-foreground">{bookingStatusLabel[b.status] ?? b.status} · {Number(b.total_price).toLocaleString()} د.ج</p></div><Button variant="outline" size="sm" onClick={() => setSelected(b.id)}>{tr("تفاصيل الحجز والمستخدم", "Détails réservation et client", "Booking and user details")}</Button></div>)}</div>}
    <div className="flex items-center gap-3"><Button variant="outline" disabled={page === 0 || loading} onClick={() => { setSelected(null); setPage(p => p - 1); }}>{tr("السابق", "Précédent", "Previous")}</Button><span>{page + 1} / {Math.max(1, Math.ceil(count / 25))}</span><Button variant="outline" disabled={(page + 1) * 25 >= count || loading} onClick={() => { setSelected(null); setPage(p => p + 1); }}>{tr("التالي", "Suivant", "Next")}</Button></div>
    {booking && <section className="rounded-lg border border-primary/40 bg-card p-5"><h2 className="text-xl font-black">{tr("تفاصيل الحجز والمستخدم", "Détails réservation et client", "Booking and user details")}</h2><dl className="mt-4 grid gap-4 sm:grid-cols-2">{[
      [tr("رقم الحجز", "Référence", "Booking reference"), booking.booking_ref],
      [tr("تاريخ الحجز", "Date", "Booked at"), booking.created_at],
      [tr("المستخدم", "Client", "User"), user?.fullName || booking.traveler_name],
      [tr("البريد الإلكتروني", "E-mail", "Email"), user?.email],
      [tr("الهاتف", "Téléphone", "Phone"), user?.phone || booking.traveler_phone],
      [tr("معرّف المستخدم", "Identifiant client", "User ID"), booking.user_id],
      [tr("الأدوار", "Rôles", "Roles"), user?.roles.join(", ")],
      [tr("الولاية", "Wilaya", "Wilaya"), user?.wilaya],
      [tr("الوكالة", "Agence", "Agency"), [booking.agencies?.name, booking.agencies?.email, booking.agencies?.phone].filter(Boolean).join(" · ")],
      [tr("الرحلة", "Voyage", "Trip"), booking.trips?.title],
      [tr("التواريخ / المسافرون", "Dates / voyageurs", "Dates / travelers"), `${booking.check_in} → ${booking.check_out} · ${booking.guests}`],
      [tr("الدفع", "Paiement", "Payment"), `${paymentStatusLabel[booking.payment_status] ?? booking.payment_status} · ${booking.payment_method ?? "—"}`],
      [tr("السعر الأساسي", "Base", "Base price"), `${Number(booking.base_price ?? 0).toLocaleString()} د.ج`],
      [tr("رسوم 4% / 8%", "Frais 4 % / 8 %", "Fees 4% / 8%"), `${Number(booking.service_fee ?? 0).toLocaleString()} / ${Number(booking.agency_fee ?? 0).toLocaleString()} د.ج`],
      [tr("مستحق الوكالة", "Versement agence", "Agency payout"), `${Number(booking.agency_payout ?? 0).toLocaleString()} د.ج`],
      [tr("الإجمالي", "Total", "Total"), `${Number(booking.total_price).toLocaleString()} د.ج`],
      [tr("الملاحظات / سبب الإلغاء", "Notes / motif", "Notes / cancellation reason"), [booking.notes, booking.cancellation_reason].filter(Boolean).join(" · ")],
    ].map(([label,value]) => <div key={label}><dt className="text-sm text-muted-foreground">{label}</dt><dd className="mt-1 break-words font-medium">{value || "—"}</dd></div>)}</dl><CancelBooking booking={booking} onCancelled={load} /><Button asChild className="mt-4" variant="outline"><Link to="/bookings/$id" params={{ id: booking.id }}>{tr("فتح صفحة الحجز", "Ouvrir la réservation", "Open booking page")}</Link></Button></section>}
  </div>;
}
