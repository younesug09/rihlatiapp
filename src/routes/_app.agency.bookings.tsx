import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { CalendarCheck, Check, CreditCard, FileCheck2, Users, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useRole } from "@/hooks/useRole";
import { supabase } from "@/integrations/supabase/client";
import { bookingStatusLabel, paymentStatusLabel } from "@/lib/booking-labels";
import { useLanguage } from "@/hooks/useLanguage";
import { CancelBooking } from "@/components/bookings/CancelBooking";
import { demoBookings, withBookingFallback } from "@/lib/booking-access";

export const Route = createFileRoute("/_app/agency/bookings")({
  head: () => ({ meta: [
    { title: "طلبات الحجز — رحلتي" }, { name: "description", content: "إدارة طلبات حجز الوكالة وحالات الدفع." },
    { property: "og:title", content: "طلبات حجز الوكالة — رحلتي" }, { property: "og:description", content: "قبول أو رفض الطلبات وتحديث الدفع." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex" },
  ] }), component: AgencyBookings,
});

type Booking = { id: string; user_id?: string; base_price: number | null; booking_ref: string | null; check_in: string; check_out: string; guests: number; total_price: number; status: string; payment_status: string; notes: string | null; created_at: string; isDemo?: boolean; trips: { title: string; departure_date: string | null } | null };

function AgencyBookings() {
  const { tr } = useLanguage();
  const { user, isAdmin, loading: roleLoading } = useRole();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [filter, setFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [isAgencyView, setIsAgencyView] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [agencyId, setAgencyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (roleLoading) return;
    if (!user) { setLoading(false); return; }
    setLoading(true);
    const { data: agency } = await supabase.from("agencies").select("id").eq("owner_id", user.id).maybeSingle();
    setIsAgencyView(Boolean(agency) || isAdmin);
    setAgencyId(agency?.id ?? null);
    const query = supabase.from("bookings").select("id, user_id, base_price, booking_ref, check_in, check_out, guests, total_price, status, payment_status, notes, created_at, trips(title, departure_date)");
    const { data, error } = await (isAdmin ? query : agency
      ? query.eq("agency_id", agency.id)
      : query.eq("user_id", user.id)
    ).order("created_at", { ascending: false });
    setLoadError(Boolean(error));
    if (error) toast.error(tr("تعذّر تحميل الطلبات", "Impossible de charger les demandes", "Could not load the requests"));
    setBookings(error ? [] : withBookingFallback((data as Booking[] | null) ?? [], demoBookings));
    setLoading(false);
  }, [user, tr, isAdmin, roleLoading]);

  useEffect(() => { void load(); }, [load]);
  useEffect(() => {
    if (!user || isAdmin) return;
    const channel = supabase.channel(`agency-bookings-${user.id}`).on("postgres_changes", { event: "UPDATE", schema: "public", table: "bookings", filter: agencyId ? `agency_id=eq.${agencyId}` : `user_id=eq.${user.id}` }, () => void load()).subscribe();
    return () => { void supabase.removeChannel(channel); };
  }, [user, agencyId, isAdmin, load]);

  const decide = async (id: string, decision: "confirmed" | "rejected") => {
    const { error } = await supabase.rpc("decide_booking", { _booking_id: id, _decision: decision });
    if (error) return toast.error(error.message.includes("seats") ? tr("المقاعد المتاحة غير كافية", "Places disponibles insuffisantes", "Not enough available seats") : tr("تعذّر اتخاذ القرار", "Impossible de prendre une décision", "Could not make a decision"));
    toast.success(decision === "confirmed" ? tr("تم قبول طلب الحجز وأصبحت القسيمة متاحة", "Demande acceptée : le voucher est disponible", "Booking accepted and the voucher is now available") : tr("تم رفض طلب الحجز", "Demande de réservation refusée", "Booking request rejected"));
    if (decision === "confirmed") toast.info(tr("تم حفظ طلب الإيصال؛ لم يُرسل البريد لأن إعداد البريد غير مكتمل", "Reçu enregistré ; aucun e-mail envoyé, configuration incomplète", "Receipt request logged; no email sent because email setup is incomplete"));
    await load();
  };
  const setPayment = async (id: string, paymentStatus: string) => {
    const { error } = await supabase.rpc("set_booking_payment_status", { _booking_id: id, _payment_status: paymentStatus });
    if (error) return toast.error(tr("تعذّر تحديث حالة الدفع", "Impossible de mettre à jour le statut de paiement", "Could not update the payment status"));
    toast.success(tr("تم تحديث حالة الدفع", "Statut de paiement mis à jour", "Payment status updated")); await load();
  };
  const offerFlex = async (id: string) => {
    const { error } = await supabase.rpc("offer_flexstay", { _booking_id: id });
    if (error) return toast.error(tr("تعذّر إرسال عرض FlexStay", "Impossible d'envoyer l'offre FlexStay", "Could not send the FlexStay offer"));
    toast.success(tr("تم إرسال عرض FlexStay للمسافر", "Offre FlexStay envoyée au voyageur", "FlexStay offer sent to the traveler")); await load();
  };

  const statuses = ["pending", "confirmed", "rejected", "completed", "cancelled"];
  const shown = filter === "all" ? bookings : bookings.filter((booking) => booking.status === filter);
  return <main className="mx-auto max-w-5xl px-4 py-8">
    <h1 className="flex items-center gap-2 text-3xl font-black"><CalendarCheck className="h-7 w-7 text-primary" />{isAgencyView ? tr("طلبات الحجز", "Demandes de réservation", "Booking requests") : tr("حجوزاتي", "Mes réservations", "My bookings")}</h1>
    {!loading && !loadError && bookings.some((booking) => booking.isDemo) && <div className="mt-5 rounded-lg border border-accent/40 bg-accent/10 p-4 text-sm"><p className="font-bold">{tr("حجوزات تجريبية للعرض", "Réservations de démonstration", "Demo bookings for preview")}</p><p className="mt-1 text-muted-foreground">{tr("لا توجد حجوزات مسجّلة لهذا الحساب؛ هذه أمثلة للقراءة فقط وليست حجوزات حقيقية.", "Aucune réservation enregistrée sur ce compte ; ces exemples sont en lecture seule et ne sont pas réels.", "This account has no saved bookings; these read-only examples are not real bookings.")}</p></div>}
    {loadError && !loading && <p className="mt-5 rounded-lg border border-destructive/30 p-4 text-center text-destructive">{tr("تعذّر تحميل الحجوزات", "Impossible de charger les réservations", "Could not load bookings")}</p>}
    <div className="mt-5 flex gap-2 overflow-x-auto pb-1">{["all", ...statuses].map((status) => <Button key={status} variant={filter === status ? "default" : "outline"} size="sm" onClick={() => setFilter(status)}>{status === "all" ? tr("الكل", "Tout", "All") : bookingStatusLabel[status] ?? status}</Button>)}</div>
    {loading ? <div className="mt-5 space-y-3">{[1,2,3].map((item) => <div key={item} className="h-40 animate-pulse rounded-lg bg-secondary" />)}</div> : shown.length === 0 ? <div className="mt-5 border border-dashed border-border py-14 text-center text-muted-foreground">{tr("لا توجد حجوزات في هذه الحالة.", "Aucune réservation dans cet état.", "No bookings in this status.")}</div> : <div className="mt-5 space-y-3">{shown.map((booking) => <article key={booking.id} className="rounded-lg border border-border bg-card p-5 shadow-soft">
      <div className="flex flex-wrap items-start justify-between gap-3"><div><div className="flex flex-wrap items-center gap-2"><p className="font-mono text-xs text-muted-foreground">{booking.booking_ref}</p>{booking.isDemo && <span className="rounded-full bg-accent/15 px-2 py-0.5 text-[11px] font-bold text-primary">{tr("تجريبي", "Démo", "Demo")}</span>}</div><h2 className="mt-1 font-black">{booking.trips?.title ?? booking.notes ?? tr("طلب حجز", "Demande de réservation", "Booking request")}</h2><p className="mt-1 flex items-center gap-1 text-sm text-muted-foreground"><Users className="h-4 w-4" />{booking.guests} {tr("مسافر", "voyageur(s)", "traveler(s)")}</p></div><div className="text-end"><p className="text-sm font-bold text-primary">{bookingStatusLabel[booking.status] ?? booking.status}</p><p className="text-xs text-muted-foreground">{paymentStatusLabel[booking.payment_status] ?? booking.payment_status}</p></div></div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4"><p className="text-sm">{Number(booking.total_price).toLocaleString()} {tr("د.ج", "DZD", "DZD")} · {booking.check_in} → {booking.check_out}</p><div className="flex flex-wrap gap-2">
        <Button asChild size="sm" variant="outline"><Link to="/bookings/$id" params={{ id: booking.id }}><CalendarCheck className="h-4 w-4" />{tr("التفاصيل", "Détails", "Details")}</Link></Button>
        {isAgencyView && !booking.isDemo && booking.status === "pending" && <><Button size="sm" onClick={() => decide(booking.id, "confirmed")}><Check className="h-4 w-4" />{tr("قبول", "Accepter", "Accept")}</Button><Button size="sm" variant="destructive" onClick={() => decide(booking.id, "rejected")}><X className="h-4 w-4" />{tr("رفض", "Refuser", "Reject")}</Button></>}
        {isAgencyView && !booking.isDemo && booking.status === "confirmed" && booking.payment_status !== "paid" && <Button size="sm" variant="outline" onClick={() => setPayment(booking.id, "paid")}><CreditCard className="h-4 w-4" />{tr("تأكيد الدفع", "Confirmer le paiement", "Confirm payment")}</Button>}
        {!booking.isDemo && ["confirmed", "completed"].includes(booking.status) && booking.booking_ref && <Button asChild size="sm" variant="outline"><Link to="/document" search={{ ref: booking.booking_ref }}><FileCheck2 className="h-4 w-4" />{tr("قسيمة الحجز", "Voucher", "Booking voucher")}</Link></Button>}
      </div></div>
      <CancelBooking booking={booking} onCancelled={load} />
    </article>)}</div>}
  </main>;
}
