# Roadmap

- [x] Fix only the three selected profile, review, and community-file read findings; live owner/other-account/anonymous regression tests and booking fallback tests pass.

- [x] Allow every signed-in role to open booking lists and details, with clearly labeled read-only demo bookings only when the database list is empty; typecheck and fallback tests pass.
- [x] Verify booking lists and details in a signed-in browser as demo traveler and agency.
- [x] Build `/discover` with interactive map, filters, destination cards, and detail pages.
- [x] Secure booking requests, approvals, payment status, signed verification, notifications, and audit history.
- [x] Build the shared responsive multi-role dashboard shell.
- [x] Complete the customer dashboard with trips, favorites, recommendations, and saved preferences.
- [ ] Complete the agency trip builder media and document uploads.
- [x] Complete the agency dashboard, bookings, customers, messages, and statistics.
- [ ] Complete create/edit coverage for admin trip and user management; agency verification and destination CRUD are complete.
- [x] Build the printable RIHLA voucher and public QR verification.
- [ ] Test the customer → agency → voucher flow and role isolation on desktop and mobile (current test account is traveler-only).
- [ ] Translate remaining legacy Arabic-only screens; Arabic/French/English switching, RTL/LTR, persistence, pitch, and new dashboard navigation are complete.
- [x] Build the responsive `/pitch` Master 2 defense page covering the problem, solution, ecosystem, booking verification, stack, and future vision.
- [x] Add responsive mobile navigation, skeletons, empty/error states, and toast feedback across the completed user actions.
- [x] Upgrade the shared customer/agency voucher with complete booking, payment, branding, print, and downloadable PDF details.
- [x] Verify voucher access and PDF download as both the demo traveler and demo agency.

## Current booking updates
- [x] Repair account booking navigation and preserve labeled DZD demo fallback; verified as traveler and agency.
- [x] Share protected cancellation controls with optional reason and immediate refresh; unit tests and isolated browser cancellation check pass.
- [x] Add protected admin booking totals and complete booking/user details; admin screen checked with isolated fixtures, actual admin sign-in not exercised.
- [x] Record receipt requests at confirmation with honest email-unavailable status; trigger and saved log verified.
- [ ] Enable actual receipt delivery after the owner sets up a sender domain.
