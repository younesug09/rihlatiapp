import { useEffect, useRef, useState, type ReactNode } from "react";
import logo from "@/assets/logo.png";
import { createFileRoute, Link } from "@tanstack/react-router";
import { z } from "zod";
import {
  BadgeCheck,
  Building2,
  CalendarDays,
  CheckCircle2,
  Clock3,
  CreditCard,
  Download,
  FileCheck2,
  Mail,
  MapPin,
  Phone,
  Printer,
  QrCode,
  ShieldCheck,
  UserRound,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useLanguage } from "@/hooks/useLanguage";
import { formatDZ, DZD } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { bookingStatusLabel, paymentStatusLabel } from "@/lib/booking-labels";
import { createVoucherPdf, downloadVoucherPdf } from "@/lib/voucher-pdf";

export const Route = createFileRoute("/_app/document")({
  validateSearch: z.object({ ref: z.string().optional() }),
  head: () => ({
    meta: [
      { title: "قسيمة الحجز والدفع — رحلتي" },
      { name: "description", content: "قسيمة رحلتي الموثّقة لتفاصيل الحجز والدفع، مع رمز QR وطباعة وتنزيل PDF." },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: "قسيمة الحجز والدفع — رحلتي" },
      { property: "og:description", content: "وثيقة حجز ودفع موثّقة قابلة للطباعة والتنزيل." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: TravelDocument,
});

type Booking = {
  id: string;
  booking_ref: string | null;
  status: string;
  check_in: string;
  check_out: string;
  guests: number;
  total_price: number;
  notes: string | null;
  destination_id: string | null;
  payment_status: string;
  payment_method: string | null;
  verification_token: string;
  user_id: string;
  created_at: string;
  traveler_name: string | null;
  traveler_phone: string | null;
  base_price: number | null;
  service_fee: number | null;
  agencies: {
    name: string;
    commercial_name: string | null;
    email: string | null;
    phone: string | null;
    address: string | null;
    wilaya: string | null;
  } | null;
  trips: {
    title: string;
    destination: string;
    departure_location: string | null;
    transport: string | null;
    accommodation: string | null;
    duration_days: number;
  } | null;
};

function Detail({ label, children, icon: Icon }: { label: string; children: ReactNode; icon?: typeof UserRound }) {
  return (
    <div className="min-w-0">
      <dt className="voucher-label flex items-center gap-1.5">
        {Icon && <Icon className="h-3.5 w-3.5 shrink-0" strokeWidth={1.7} />}
        {label}
      </dt>
      <dd className="voucher-value mt-1 break-words">{children || "—"}</dd>
    </div>
  );
}

function SectionTitle({ icon: Icon, children }: { icon: typeof UserRound; children: ReactNode }) {
  return (
    <h3 className="voucher-section-title">
      <Icon className="h-4 w-4" strokeWidth={1.7} />
      {children}
    </h3>
  );
}

function TravelDocument() {
  const { ref } = Route.useSearch();
  const { user, loading } = useAuth();
  const { tr, lang } = useLanguage();
  const voucherRef = useRef<HTMLElement>(null);
  const [booking, setBooking] = useState<Booking | null>(null);
  const [qr, setQr] = useState<string | null>(null);
  const [fetched, setFetched] = useState(false);
  const [preparing, setPreparing] = useState(false);
  const [pdfBlob, setPdfBlob] = useState<Blob | null>(null);

  useEffect(() => {
    if (!user || !ref) {
      if (!loading) setFetched(true);
      return;
    }
    setFetched(false);
    void (async () => {
      const { data } = await supabase
        .from("bookings")
        .select("id, booking_ref, status, check_in, check_out, guests, total_price, notes, destination_id, payment_status, payment_method, verification_token, user_id, created_at, traveler_name, traveler_phone, base_price, service_fee, agencies(name, commercial_name, email, phone, address, wilaya), trips(title, destination, departure_location, transport, accommodation, duration_days)")
        .eq("booking_ref", ref)
        .maybeSingle();
      const row = data as Booking | null;
      setBooking(row && ["confirmed", "completed"].includes(row.status) ? row : null);
      setFetched(true);
    })();
  }, [user, ref, loading]);

  useEffect(() => {
    setQr(null);
    if (!booking?.verification_token) return;
    void (async () => {
      const QRCode = (await import("qrcode")).default;
      const url = `${window.location.origin}/verify/booking/${booking.verification_token}`;
      setQr(await QRCode.toDataURL(url, { width: 360, margin: 1, color: { dark: "#0e7a5b", light: "#ffffff" } }));
    })();
  }, [booking?.verification_token]);

  useEffect(() => {
    setPdfBlob(null);
  }, [booking?.id, lang]);

  if (!ref) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        <p className="text-muted-foreground">{tr("لم يُحدَّد رقم الحجز.", "Aucune référence de réservation indiquée.", "No booking reference was provided.")}</p>
        <Link to="/profile/bookings" className="mt-4 inline-block font-semibold text-primary">{tr("حجوزاتي", "Mes réservations", "My bookings")}</Link>
      </div>
    );
  }

  if (!fetched) {
    return (
      <div className="mx-auto max-w-4xl space-y-4 px-4 py-8" aria-label={tr("جارٍ تحميل القسيمة", "Chargement du voucher", "Loading voucher")}>
        <div className="h-10 animate-pulse rounded-xl bg-secondary" />
        <div className="h-[700px] animate-pulse rounded-3xl bg-secondary" />
      </div>
    );
  }

  if (!booking) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        <FileCheck2 className="mx-auto mb-4 h-12 w-12 text-muted-foreground" strokeWidth={1.4} />
        <h1 className="text-xl font-black">{tr("القسيمة غير متاحة", "Voucher indisponible", "Voucher unavailable")}</h1>
        <p className="mt-2 text-muted-foreground">{tr("تظهر القسيمة بعد تأكيد الوكالة للحجز، ولا يمكن فتحها إلا للمسافر أو الوكالة المعنية.", "Le voucher apparaît après confirmation par l'agence et reste accessible uniquement au voyageur et à l'agence concernée.", "The voucher appears after agency confirmation and is available only to the traveler and the agency involved.")}</p>
        <Link to="/profile/bookings" className="mt-5 inline-block font-semibold text-primary">{tr("العودة إلى حجوزاتي", "Retour à mes réservations", "Back to my bookings")}</Link>
      </div>
    );
  }

  const nights = Math.max(1, Math.round((new Date(booking.check_out).getTime() - new Date(booking.check_in).getTime()) / 86400000));
  const basePrice = Number(booking.base_price ?? booking.total_price);
  const serviceFee = Number(booking.service_fee ?? 0);
  const total = Number(booking.total_price);
  const isOwner = booking.user_id === user?.id;
  const travelerName = booking.traveler_name || (isOwner ? user?.user_metadata?.full_name || user?.email : null) || tr("مسافر رحلتي", "Voyageur Rihlaty", "Rihlaty traveler");
  const travelerEmail = isOwner ? user?.email : null;
  const locale = lang === "ar" ? "ar-DZ" : lang === "fr" ? "fr-FR" : "en-GB";
  const issuedAt = new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short" }).format(new Date(booking.created_at));
  const formatDay = (day: string) => new Intl.DateTimeFormat(locale, { dateStyle: "medium" }).format(new Date(`${day}T00:00:00`));
  const money = (value: number) => `${formatDZ(value)} ${tr(DZD, "DZD", "DZD")}`;
  const status = tr(
    bookingStatusLabel[booking.status] ?? booking.status,
    booking.status === "completed" ? "Terminée" : "Confirmée",
    booking.status === "completed" ? "Completed" : "Confirmed",
  );
  const paymentStatus = tr(
    paymentStatusLabel[booking.payment_status] ?? booking.payment_status,
    booking.payment_status === "paid" ? "Payé" : booking.payment_status === "refunded" ? "Remboursé" : "Non payé",
    booking.payment_status === "paid" ? "Paid" : booking.payment_status === "refunded" ? "Refunded" : "Unpaid",
  );
  const paymentMethod = booking.payment_method === "bank_transfer"
    ? tr("تحويل بنكي / CCP", "Virement bancaire / CCP", "Bank transfer / CCP")
    : booking.payment_method === "at_property"
      ? tr("الدفع عند الوصول", "Paiement sur place", "Pay on arrival")
      : booking.payment_method || "—";

  const preparePdf = async () => {
    if (!voucherRef.current || !booking.booking_ref) return;
    setPreparing(true);
    try {
      const blob = await createVoucherPdf(voucherRef.current, booking.booking_ref);
      setPdfBlob(blob);
      toast.success(tr("ملف PDF جاهز للتنزيل", "Le PDF est prêt à télécharger", "Your PDF is ready to download"));
    } catch {
      toast.error(tr("تعذّر إنشاء PDF. استخدم زر الطباعة واختر حفظ PDF.", "Impossible de créer le PDF. Utilisez Imprimer puis Enregistrer au format PDF.", "Could not create the PDF. Use Print and choose Save as PDF."));
    } finally {
      setPreparing(false);
    }
  };

  return (
    <main className="mx-auto max-w-4xl px-3 py-6 sm:px-4 sm:py-8 animate-fade-in">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <div>
          <h1 className="text-2xl font-black">{tr("قسيمة الحجز والدفع", "Voucher de réservation et paiement", "Booking & payment voucher")}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{tr("نسخة موثّقة للمسافر والوكالة", "Copie vérifiée pour le voyageur et l'agence", "Verified copy for traveler and agency")}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => window.print()}>
            <Printer className="h-4 w-4" strokeWidth={1.6} /> {tr("طباعة", "Imprimer", "Print")}
          </Button>
          {pdfBlob ? (
            <Button onClick={() => downloadVoucherPdf(pdfBlob, booking.booking_ref ?? "booking")}>
              <Download className="h-4 w-4" strokeWidth={1.6} /> {tr("تنزيل PDF", "Télécharger le PDF", "Download PDF")}
            </Button>
          ) : (
            <Button onClick={preparePdf} disabled={preparing || !qr}>
              <Download className="h-4 w-4" strokeWidth={1.6} />
              {preparing ? tr("جارٍ تجهيز PDF…", "Préparation du PDF…", "Preparing PDF…") : tr("تجهيز PDF", "Préparer le PDF", "Prepare PDF")}
            </Button>
          )}
        </div>
      </div>

      <article id="booking-voucher" ref={voucherRef} className="voucher-paper" dir={lang === "ar" ? "rtl" : "ltr"}>
        <header className="voucher-masthead">
          <div className="flex items-center gap-4">
            <div className="voucher-logo-plate"><img src={logo} alt="Rihlaty رحلتي" className="h-20 w-20 object-contain" /></div>
            <div>
              <p className="text-3xl font-black leading-none">رحلتي</p>
              <p className="mt-2 font-latin text-sm font-bold tracking-[0.28em]">RIHLATY</p>
              <p className="voucher-masthead-subtitle mt-2 text-xs">{tr("منصة السياحة والتواصل", "Plateforme de tourisme et communication", "Tourism & communication platform")}</p>
            </div>
          </div>
          <div className="voucher-confirmed-badge"><BadgeCheck className="h-4 w-4" />{tr("حجز موثّق", "Réservation vérifiée", "Verified booking")}</div>
        </header>

        <div className="voucher-gold-line" />

        <section className="voucher-reference-block">
          <div>
            <p className="voucher-label">{tr("قسيمة تأكيد الحجز والدفع", "Voucher de confirmation de réservation et paiement", "Booking & payment confirmation voucher")}</p>
            <h2 className="voucher-reference font-mono" dir="ltr">{booking.booking_ref}</h2>
          </div>
          <div className="voucher-issued">
            <p className="voucher-label flex items-center gap-1"><Clock3 className="h-3.5 w-3.5" />{tr("تاريخ ووقت الإصدار", "Date et heure d'émission", "Issue date & time")}</p>
            <p className="voucher-value mt-1">{issuedAt}</p>
          </div>
        </section>

        <div className="voucher-body">
          <div className="grid gap-4 md:grid-cols-2">
            <section className="voucher-section break-inside-avoid">
              <SectionTitle icon={UserRound}>{tr("بيانات المسافر", "Informations du voyageur", "Traveler details")}</SectionTitle>
              <dl className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Detail label={tr("الاسم الكامل", "Nom complet", "Full name")} icon={UserRound}>{travelerName}</Detail>
                <Detail label={tr("رقم الهاتف", "Téléphone", "Phone number")} icon={Phone}><span dir="ltr">{booking.traveler_phone || "—"}</span></Detail>
                {travelerEmail && <div className="sm:col-span-2"><Detail label={tr("البريد الإلكتروني", "E-mail", "Email address")} icon={Mail}>{travelerEmail}</Detail></div>}
                <Detail label={tr("عدد المسافرين", "Nombre de voyageurs", "Number of travelers")} icon={Users}>{booking.guests}</Detail>
              </dl>
            </section>

            <section className="voucher-section break-inside-avoid">
              <SectionTitle icon={Building2}>{tr("بيانات الوكالة", "Informations de l'agence", "Agency details")}</SectionTitle>
              <dl className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2"><Detail label={tr("اسم الوكالة", "Nom de l'agence", "Agency name")} icon={BadgeCheck}>{booking.agencies?.commercial_name || booking.agencies?.name || "Rihlaty"}</Detail></div>
                <Detail label={tr("الهاتف", "Téléphone", "Phone")} icon={Phone}><span dir="ltr">{booking.agencies?.phone || "—"}</span></Detail>
                <Detail label={tr("البريد الإلكتروني", "E-mail", "Email")} icon={Mail}>{booking.agencies?.email || "—"}</Detail>
                <div className="sm:col-span-2"><Detail label={tr("العنوان", "Adresse", "Address")} icon={MapPin}>{[booking.agencies?.address, booking.agencies?.wilaya].filter(Boolean).join(" — ") || "—"}</Detail></div>
              </dl>
            </section>
          </div>

          <section className="voucher-section mt-4 break-inside-avoid">
            <SectionTitle icon={MapPin}>{tr("تفاصيل الرحلة والخدمة", "Détails du voyage et du service", "Trip & service details")}</SectionTitle>
            <h3 className="voucher-trip-title mt-4">{booking.trips?.title || booking.notes || booking.destination_id || "Rihlaty"}</h3>
            <dl className="mt-4 grid grid-cols-2 gap-x-5 gap-y-4 sm:grid-cols-3">
              <Detail label={tr("الوجهة", "Destination", "Destination")} icon={MapPin}>{booking.trips?.destination || booking.destination_id || "—"}</Detail>
              <Detail label={tr("نقطة الانطلاق", "Point de départ", "Departure point")}>{booking.trips?.departure_location || "—"}</Detail>
              <Detail label={tr("المدة", "Durée", "Duration")}>{booking.trips ? `${booking.trips.duration_days} ${tr("أيام", "jours", "days")}` : `${nights} ${tr("ليالٍ", "nuits", "nights")}`}</Detail>
              <Detail label={tr("تاريخ الوصول / الانطلاق", "Arrivée / départ", "Arrival / departure")} icon={CalendarDays}>{formatDay(booking.check_in)}</Detail>
              <Detail label={tr("تاريخ المغادرة / العودة", "Départ / retour", "Checkout / return")} icon={CalendarDays}>{formatDay(booking.check_out)}</Detail>
              <Detail label={tr("عدد المسافرين", "Voyageurs", "Travelers")} icon={Users}>{booking.guests}</Detail>
              {booking.trips?.transport && <Detail label={tr("النقل", "Transport", "Transport")}>{booking.trips.transport}</Detail>}
              {booking.trips?.accommodation && <Detail label={tr("الإقامة", "Hébergement", "Accommodation")}>{booking.trips.accommodation}</Detail>}
            </dl>
          </section>

          <section className="voucher-section mt-4 break-inside-avoid">
            <SectionTitle icon={CreditCard}>{tr("تفصيل الدفع", "Détail du paiement", "Payment breakdown")}</SectionTitle>
            <dl className="voucher-payment-table mt-3">
              <div><dt>{tr("سعر الخدمة الأساسي", "Prix de base du service", "Base service price")}</dt><dd>{money(basePrice)}</dd></div>
              <div><dt>{tr("رسوم خدمة رحلتي (4%)", "Frais de service Rihlaty (4%)", "Rihlaty service fee (4%)")}</dt><dd>{money(serviceFee)}</dd></div>
              <div className="voucher-payment-total"><dt>{tr("الإجمالي", "Total", "Total")}</dt><dd>{money(total)}</dd></div>
              <div><dt>{tr("المبلغ المدفوع", "Montant payé", "Amount paid")}</dt><dd>{money(booking.payment_status === "paid" ? total : 0)}</dd></div>
              <div><dt>{tr("المبلغ المتبقي", "Montant restant", "Amount due")}</dt><dd>{money(booking.payment_status === "unpaid" || booking.payment_status === "pending" ? total : 0)}</dd></div>
            </dl>
            <div className="mt-4 grid grid-cols-2 gap-4 border-t border-[var(--voucher-border)] pt-4">
              <Detail label={tr("طريقة الدفع", "Mode de paiement", "Payment method")} icon={CreditCard}>{paymentMethod}</Detail>
              <Detail label={tr("حالة الدفع", "Statut du paiement", "Payment status")} icon={CheckCircle2}>{paymentStatus}</Detail>
            </div>
          </section>

          <footer className="voucher-footer break-inside-avoid">
            <div className="min-w-0 flex-1">
              <SectionTitle icon={ShieldCheck}>{tr("التحقق والاعتماد", "Vérification et validation", "Verification & validation")}</SectionTitle>
              <p className="voucher-value mt-3 font-bold">{tr("تم تأكيد هذا الحجز إلكترونيًا من الوكالة.", "Cette réservation a été confirmée électroniquement par l'agence.", "This booking was confirmed electronically by the agency.")}</p>
              <p className="voucher-muted mt-2 text-xs leading-6">{tr("امسح رمز QR للتحقق من صلاحية الحجز عبر صفحة رحلتي العامة. الرمز لا يحتوي أي بيانات شخصية.", "Scannez le QR code pour vérifier la validité sur la page publique Rihlaty. Il ne contient aucune donnée personnelle.", "Scan the QR code to verify this booking on Rihlaty's public page. It contains no personal data.")}</p>
              <div className="mt-4 flex flex-wrap gap-2">
                <span className="voucher-status-chip"><CheckCircle2 className="h-3.5 w-3.5" />{status}</span>
                <span className="voucher-status-chip">{paymentStatus}</span>
              </div>
              <p className="voucher-muted mt-5 text-[10px] leading-5">{tr("وثيقة صادرة عن منصة رحلتي — ليست وثيقة رسمية حكومية. الإلغاء قبل المغادرة بـ48 ساعة أو أكثر: استرجاع كامل؛ أقل من 48 ساعة: غرامة 15% من السعر الأساسي (10% للوكالة و5% للمنصة).", "Document émis par Rihlaty — ce n'est pas un document gouvernemental officiel. Annulation au moins 48 h avant le départ : remboursement intégral ; moins de 48 h : pénalité de 15 % du prix de base (10 % agence, 5 % plateforme).", "Issued by Rihlaty — not an official government document. Cancellation at least 48 hours before departure: full refund; under 48 hours: 15% of base price penalty (10% agency, 5% platform).")}</p>
            </div>
            <div className="voucher-qr-wrap">
              {qr ? <img src={qr} alt={tr("رمز التحقق من الحجز", "QR code de vérification", "Booking verification QR code")} className="h-28 w-28" /> : <div className="grid h-28 w-28 place-items-center"><QrCode className="h-10 w-10" /></div>}
              <p className="voucher-label mt-2 text-center">RIHLATY VERIFY</p>
            </div>
          </footer>
        </div>
      </article>

      <p className="mt-4 text-center text-xs text-muted-foreground print:hidden">
        {pdfBlob
          ? tr("اضغط «تنزيل PDF» لحفظ الملف على جهازك.", "Cliquez sur « Télécharger le PDF » pour enregistrer le fichier.", "Click “Download PDF” to save the file to your device.")
          : tr("جهّز ملف PDF ثم اضغط تنزيل، أو استخدم الطباعة واختر «حفظ بصيغة PDF».", "Préparez le PDF puis téléchargez-le, ou utilisez Imprimer puis « Enregistrer au format PDF ».", "Prepare the PDF then download it, or use Print and choose “Save as PDF”.")}
      </p>
    </main>
  );
}
