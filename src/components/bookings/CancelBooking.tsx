import { useState } from "react";
import { XCircle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useRole } from "@/hooks/useRole";
import { useLanguage } from "@/hooks/useLanguage";
import { supabase } from "@/integrations/supabase/client";
import { cancellationPreview } from "@/lib/pricing";
import { canCancelBooking } from "@/lib/booking-actions";

export function CancelBooking({ booking, onCancelled }: { booking: { id: string; user_id?: string; isDemo?: boolean; status: string; base_price: number | null; total_price: number; check_in: string; trips?: { departure_date: string | null } | null }; onCancelled: () => void | Promise<void> }) {
  const { user, isAdmin } = useRole();
  const { tr } = useLanguage();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  if (!canCancelBooking(booking, user?.id, isAdmin)) return null;
  const preview = cancellationPreview({ base: Number(booking.base_price ?? booking.total_price), total: Number(booking.total_price), departure: booking.trips?.departure_date ?? booking.check_in, confirmed: booking.status === "confirmed" });
  const cancel = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const { error } = await supabase.rpc("cancel_booking", { _booking_id: booking.id, _reason: reason.trim() || undefined });
      if (error) { toast.error(tr("تعذّر إلغاء الحجز", "Impossible d'annuler la réservation", "Could not cancel the booking")); return; }
      setOpen(false);
      toast.success(tr("تم إلغاء الحجز وحساب الاسترجاع", "Réservation annulée, remboursement calculé", "Booking cancelled; refund calculated"));
      await onCancelled();
    } finally { setBusy(false); }
  };
  return <section className="mt-4 rounded-lg border border-border p-4" aria-label={tr("إلغاء الحجز", "Annulation", "Booking cancellation")}>
    <p className="text-sm font-bold">{tr("سياسة الإلغاء: 48 ساعة قبل المغادرة", "Annulation : 48 h avant le départ", "Cancellation policy: 48 hours before departure")}</p>
    <p className="mt-1 text-sm text-muted-foreground">{preview.late ? tr("أقل من 48 ساعة: غرامة 15% (10% للوكالة + 5% للمنصة).", "Moins de 48 h : pénalité de 15 % (10 % agence + 5 % plateforme).", "Under 48 hours: 15% penalty (10% agency + 5% platform).") : tr("48 ساعة أو أكثر: استرجاع كامل، دون غرامة.", "48 h ou plus : remboursement intégral, sans pénalité.", "48 hours or more: full refund, no penalty.")}</p>
    {!open ? <Button className="mt-3" size="sm" variant="outline" onClick={() => setOpen(true)}><XCircle className="h-4 w-4" />{tr("إلغاء الحجز", "Annuler la réservation", "Cancel booking")}</Button> : <div className="mt-3 space-y-3">
      <p className="text-sm">{tr("المبلغ بعد خصم الغرامة", "Montant après pénalité", "Amount after penalty")}: <b>{preview.refund.toLocaleString()} د.ج</b></p>
      <label className="block text-sm">{tr("سبب الإلغاء (اختياري)", "Motif (facultatif)", "Cancellation reason (optional)")}<Textarea maxLength={500} value={reason} onChange={e => setReason(e.target.value)} className="mt-2" /></label>
      <div className="flex flex-wrap gap-2"><Button disabled={busy} size="sm" variant="destructive" onClick={() => void cancel()}>{tr("تأكيد الإلغاء", "Confirmer l'annulation", "Confirm cancellation")}</Button><Button disabled={busy} size="sm" variant="outline" onClick={() => setOpen(false)}>{tr("تراجع", "Retour", "Keep booking")}</Button></div>
    </div>}
  </section>;
}
