import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Building2, CalendarDays, CreditCard, FileCheck2, MapPin, ShieldCheck, UserRound, Users } from "lucide-react";
import { useEffect, useState } from "react";
import { CancelBooking } from "@/components/bookings/CancelBooking";
import { ReceiptStatus } from "@/components/bookings/ReceiptStatus";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { useLanguage } from "@/hooks/useLanguage";
import { supabase } from "@/integrations/supabase/client";
import { getDemoBooking } from "@/lib/booking-access";
import { bookingStatusLabel, paymentStatusLabel } from "@/lib/booking-labels";

export const Route = createFileRoute("/_app/bookings/$id")({
  head: () => ({
    meta: [
      { title: "تفاصيل الحجز — رحلتي" },
      { name: "description", content: "عرض تفاصيل الحجز وتواريخه وحالته وقيمته للمسافر والوكالة المخوّلة." },
      { property: "og:title", content: "تفاصيل الحجز — رحلتي" },
      { property: "og:description", content: "تفاصيل الحجز وحالة الدفع في رحلتي." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: BookingDetailsPage,
});

type BookingDetails = {
  id: string;
  user_id?: string;
  traveler_phone?: string | null;
  cancellation_reason?: string | null;
  refund_amount?: number | null;
  agency_fee?: number | null;
  agency_payout?: number | null;
  payment_method?: string | null;
  booking_ref: string | null;
  status: string;
  payment_status: string;
  check_in: string;
  check_out: string;
  guests: number;
  total_price: number;
  base_price: number | null;
  service_fee: number | null;
  notes: string | null;
  created_at: string;
  traveler_name?: string | null;
  isDemo?: boolean;
  trips: { title: string; destination: string; departure_date: string | null } | null;
  agencies: { name: string } | null;
};

function BookingDetailsPage() {
  const { id } = Route.useParams();
  const { user, loading: authLoading } = useAuth();
  const { tr, lang } = useLanguage();
  const [booking, setBooking] = useState<BookingDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      setLoading(false);
      return;
    }

    const demo = getDemoBooking(id);
    if (demo) {
      setBooking(demo);
      setLoading(false);
      return;
    }

    let active = true;
    setLoading(true);
    void (async () => {
      const { data } = await supabase
        .from("bookings")
        .select("id, user_id, traveler_phone, cancellation_reason, refund_amount, agency_fee, agency_payout, payment_method, booking_ref, status, payment_status, check_in, check_out, guests, total_price, base_price, service_fee, notes, created_at, traveler_name, trips(title, destination, departure_date), agencies(name)")
        .eq("id", id)
        .maybeSingle();
      if (!active) return;
      setBooking((data as BookingDetails | null) ?? null);
      setLoading(false);
    })();

    return () => {
      active = false;
    };
  }, [authLoading, id, user, revision]);
  useEffect(() => {
    if (!user || getDemoBooking(id)) return;
    const channel = supabase.channel(`booking-detail-${id}`).on("postgres_changes", { event: "UPDATE", schema: "public", table: "bookings", filter: `id=eq.${id}` }, () => setRevision(v => v + 1)).subscribe();
    return () => { void supabase.removeChannel(channel); };
  }, [user, id]);

  if (!authLoading && !user) {
    return (
      <main className="mx-auto max-w-md px-4 py-16 text-center">
        <UserRound className="mx-auto h-12 w-12 text-primary" />
        <h1 className="mt-4 text-2xl font-black">{tr("سجّل الدخول لعرض تفاصيل الحجز", "Connectez-vous pour voir la réservation", "Sign in to view booking details")}</h1>
        <Button asChild className="mt-5"><Link to="/auth">{tr("تسجيل الدخول", "Se connecter", "Sign in")}</Link></Button>
      </main>
    );
  }

  if (authLoading || loading) {
    return <main className="mx-auto max-w-3xl px-4 py-8"><div className="h-80 animate-pulse rounded-lg bg-secondary" /></main>;
  }

  if (!booking) {
    return (
      <main className="mx-auto max-w-md px-4 py-16 text-center">
        <ShieldCheck className="mx-auto h-12 w-12 text-muted-foreground" />
        <h1 className="mt-4 text-2xl font-black">{tr("تفاصيل الحجز غير متاحة", "Détails de réservation indisponibles", "Booking details unavailable")}</h1>
        <p className="mt-2 text-muted-foreground">{tr("الحجز غير موجود أو لست المسافر أو الوكالة المرتبطة به.", "Cette réservation n'existe pas ou vous n'êtes pas le voyageur ou l'agence concernée.", "This booking does not exist or you are not its traveler or associated agency.")}</p>
        <Button asChild variant="outline" className="mt-5"><Link to="/profile/bookings">{tr("العودة إلى الحجوزات", "Retour aux réservations", "Back to bookings")}</Link></Button>
      </main>
    );
  }

  const locale = lang === "ar" ? "ar-DZ" : lang === "fr" ? "fr-FR" : "en-GB";
  const issuedAt = new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short" }).format(new Date(booking.created_at));
  const money = (value: number) => `${value.toLocaleString(locale)} ${tr("د.ج", "DZD", "DZD")}`;
  const canOpenVoucher = !booking.isDemo && ["confirmed", "completed"].includes(booking.status) && booking.booking_ref;

  return (
    <main className="mx-auto max-w-3xl px-4 py-8">
      <Link to="/profile/bookings" className="mb-4 inline-flex items-center gap-1 text-sm text-primary"><ArrowRight className="h-4 w-4" />{tr("العودة إلى الحجوزات", "Retour aux réservations", "Back to bookings")}</Link>
      <article className="rounded-lg border border-border bg-card p-5 shadow-soft sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-5">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <p className="font-mono text-sm text-muted-foreground" dir="ltr">{booking.booking_ref}</p>
              {booking.isDemo && <span className="rounded-full bg-accent/15 px-2.5 py-1 text-xs font-bold text-primary">{tr("حجز تجريبي", "Réservation de démonstration", "Demo booking")}</span>}
            </div>
            <h1 className="mt-2 text-2xl font-black">{booking.trips?.title ?? booking.notes ?? tr("حجز رحلتي", "Réservation Rihlaty", "Rihlaty booking")}</h1>
          </div>
          <div className="text-end">
            <p className="font-bold text-primary">{bookingStatusLabel[booking.status] ?? booking.status}</p>
            <p className="mt-1 text-sm text-muted-foreground">{paymentStatusLabel[booking.payment_status] ?? booking.payment_status}</p>
          </div>
        </div>

        {booking.isDemo && <p className="mt-5 rounded-lg border border-accent/40 bg-accent/10 p-3 text-sm">{tr("بيانات توضيحية للعرض فقط؛ لا يمكن تعديل هذا الحجز أو إصدار قسيمة موثّقة له.", "Données de démonstration uniquement ; cette réservation ne peut pas être modifiée et aucun voucher vérifié ne peut être émis.", "Demonstration data only; this booking cannot be changed and no verified voucher can be issued.")}</p>}

        <dl className="mt-6 grid gap-5 sm:grid-cols-2">
          <div><dt className="flex items-center gap-2 text-sm text-muted-foreground"><Building2 className="h-4 w-4" />{tr("الوكالة", "Agence", "Agency")}</dt><dd className="mt-1 font-bold">{booking.agencies?.name ?? "Rihlaty"}</dd></div>
          <div><dt className="flex items-center gap-2 text-sm text-muted-foreground"><MapPin className="h-4 w-4" />{tr("الوجهة", "Destination", "Destination")}</dt><dd className="mt-1 font-bold">{booking.trips?.destination ?? "—"}</dd></div>
          <div><dt className="flex items-center gap-2 text-sm text-muted-foreground"><CalendarDays className="h-4 w-4" />{tr("التواريخ", "Dates", "Dates")}</dt><dd className="mt-1 font-bold" dir="ltr">{booking.check_in} → {booking.check_out}</dd></div>
          <div><dt className="flex items-center gap-2 text-sm text-muted-foreground"><Users className="h-4 w-4" />{tr("المسافرون", "Voyageurs", "Travelers")}</dt><dd className="mt-1 font-bold">{booking.guests}</dd></div>
          <div><dt className="flex items-center gap-2 text-sm text-muted-foreground"><UserRound className="h-4 w-4" />{tr("اسم المسافر", "Nom du voyageur", "Traveler name")}</dt><dd className="mt-1 font-bold">{booking.traveler_name || (booking.isDemo ? tr("مسافر تجريبي", "Voyageur démo", "Demo traveler") : "—")}</dd></div>
          <div><dt className="flex items-center gap-2 text-sm text-muted-foreground"><CreditCard className="h-4 w-4" />{tr("تاريخ إنشاء الطلب", "Date de création", "Request created")}</dt><dd className="mt-1 font-bold">{issuedAt}</dd></div>
        </dl>

        <div className="mt-6 rounded-lg bg-secondary p-4">
          <h2 className="font-black">{tr("تفصيل السعر", "Détail du prix", "Price breakdown")}</h2>
          <dl className="mt-3 space-y-2 text-sm">
            <div className="flex justify-between gap-4"><dt>{tr("السعر الأساسي", "Prix de base", "Base price")}</dt><dd>{money(Number(booking.base_price ?? booking.total_price))}</dd></div>
            <div className="flex justify-between gap-4"><dt>{tr("رسوم الخدمة", "Frais de service", "Service fee")}</dt><dd>{money(Number(booking.service_fee ?? 0))}</dd></div>
            <div className="flex justify-between gap-4 border-t border-border pt-2 text-base font-black"><dt>{tr("الإجمالي", "Total", "Total")}</dt><dd>{money(Number(booking.total_price))}</dd></div>
          </dl>
        </div>

        {booking.notes && <div className="mt-5"><h2 className="font-black">{tr("ملاحظات", "Notes", "Notes")}</h2><p className="mt-2 text-sm leading-7 text-muted-foreground">{booking.notes}</p></div>}

        <CancelBooking booking={booking} onCancelled={() => setRevision(v => v + 1)} />
        {!booking.isDemo && ["confirmed", "completed"].includes(booking.status) && <ReceiptStatus bookingId={booking.id} />}
        {booking.status === "cancelled" && <p className="mt-4 text-sm">{tr("إلغاء الحجز", "Annulation", "Cancellation")}: {booking.cancellation_reason || "—"} · {tr("المبلغ بعد الغرامة", "Montant après pénalité", "Amount after penalty")}: {money(Number(booking.refund_amount ?? 0))}</p>}
        {booking.traveler_phone && <p className="mt-3 text-sm">{tr("هاتف المسافر", "Téléphone", "Traveler phone")}: {booking.traveler_phone}</p>}
        <div className="mt-6 flex flex-wrap gap-2 border-t border-border pt-5">
          {canOpenVoucher && <Button asChild><Link to="/document" search={{ ref: booking.booking_ref! }}><FileCheck2 className="h-4 w-4" />{tr("فتح قسيمة الحجز", "Ouvrir le voucher", "Open booking voucher")}</Link></Button>}
          {booking.isDemo && <Button asChild variant="outline"><Link to="/discover">{tr("استكشف رحلات حقيقية", "Découvrir de vrais voyages", "Explore real trips")}</Link></Button>}
        </div>
      </article>
    </main>
  );
}
