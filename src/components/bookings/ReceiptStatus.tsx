import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useLanguage } from "@/hooks/useLanguage";
import { receiptStatusLabel } from "@/lib/booking-actions";

export function ReceiptStatus({ bookingId }: { bookingId: string }) {
  const { tr } = useLanguage();
  const [status, setStatus] = useState<string | null>(null);
  useEffect(() => {
    let active = true;
    void supabase.from("booking_receipt_logs").select("status").eq("booking_id", bookingId).maybeSingle().then(({ data }) => { if (active) setStatus(data?.status ?? null); });
    return () => { active = false; };
  }, [bookingId]);
  const state = receiptStatusLabel(status);
  return <p role="status" className="mt-3 rounded-lg bg-secondary p-3 text-sm">{state === "sent" ? tr("تم إرسال الإيصال بالبريد الإلكتروني.", "Reçu envoyé par e-mail.", "Receipt sent by email.") : state === "queued" ? tr("الإيصال في انتظار الإرسال.", "Reçu en attente d'envoi.", "Receipt queued for sending.") : status ? tr("تم حفظ طلب الإيصال بأمان. لم يُرسل بريد: إعداد البريد غير مكتمل. القسيمة متاحة للطباعة والتنزيل.", "Demande de reçu enregistrée. Aucun e-mail envoyé : configuration incomplète. Le voucher reste téléchargeable.", "Receipt request safely logged. No email sent: email setup is incomplete. Your voucher is available to print or download.") : tr("القسيمة متاحة للطباعة والتنزيل؛ لا يوجد تأكيد بإرسال بريد إلكتروني.", "Voucher téléchargeable ; aucun envoi d'e-mail confirmé.", "Voucher available to print or download; no email delivery is confirmed.")}</p>;
}
