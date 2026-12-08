# Project decisions

- Keep `/wilayas` as a backward-compatible legacy discovery path while new discovery UX lives at `/discover`; this prevents existing links and saved URLs from breaking.
- Booking approval, seat allocation, payment-state changes, and role-sensitive user operations must run through protected database or server functions; this prevents client-side privilege escalation and overbooking.
- Keep dashboard navigation role-specific while reusing one responsive RTL dashboard shell; this preserves consistent mobile and desktop behavior.
- Booking lists and read-only details must accept every signed-in role while preserving database row access; use shared labeled demo fixtures only after successful empty-list reads, never for mutations or verified vouchers.
- Public testimonials must use the explicit safe-column `public_review_summaries` view; keep underlying review and profile rows owner/admin scoped to avoid exposing booking identifiers and phone numbers.
- Community image reads must be owner/admin scoped or linked to an approved post whose author matches the upload folder; this preserves published stories without exposing pending or orphan uploads.