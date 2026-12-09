/** UI eligibility only; cancellation remains authorized by the database function. */
export function canCancelBooking(booking: { status: string; isDemo?: boolean; user_id?: string }, userId: string | undefined, isAdmin: boolean) {
  return Boolean(userId && !booking.isDemo && ["pending", "confirmed"].includes(booking.status) && (isAdmin || booking.user_id === userId));
}
export function receiptStatusLabel(status: string | null | undefined) {
  return status === "sent" ? "sent" : status === "queued" ? "queued" : "unavailable";
}
