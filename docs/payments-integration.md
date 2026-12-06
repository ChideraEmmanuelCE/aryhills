# Aryhills payments, receipts and Ari Assist

## Prioritized rollout
1. **Data model** — extend the existing room and event booking ledgers; add payment settings, idempotency, immutable receipt, credit-note, webhook deduplication and Ari outbox records.
2. **Gateway integration** — Paystack is primary; Flutterwave is an admin-selectable fallback. The server derives every NGN amount from the confirmed reservation total or confirmed event quote. The event catalogue's “from” price is never used for charging.
3. **Receipts** — a verified successful payment issues one sequential receipt, stores its PDF in the private `aryhills-receipts` bucket and emails a signed download link when Resend is configured. Receipt content cannot be updated or deleted; email delivery metadata is the only mutable receipt field. Corrections/refunds use immutable adjustment records.
4. **Admin** — role-checked payment ledger, payment rules, reconciliation, refunds, receipt delivery and Ari outbox status are served through the payment Edge Function. Every staff mutation writes to `audit_logs`.
5. **Ari sync** — signed HMAC-SHA256 event delivery with retry schedule and delivery history.
6. **Security and verification** — HTTPS, gateway-side verification, raw-body webhook signature checks, rate limits, idempotency, no card data storage and role checks independent of client UI.

## Data model
- `reservations`: confirmed room booking, final `total_amount`, guest, stay dates and payment status.
- `event_bookings`: confirmed event booking, final `quoted_amount`, guest contact, event dates and payment status.
- `payments`: one row per attempt; exactly one booking target; NGN amount; provider and transaction references; idempotency key; payment mode; refund amount; reconciliation state; checkout expiry.
- `payment_settings`: full/deposit mode, percentage/fixed deposit, primary gateway and fallback switch. Gateway credentials are not stored in this table.
- `payment_receipts`: immutable sequential receipt number, payment and booking reference, guest, room/space, dates, paid and outstanding amounts, gateway reference and private PDF path.
- `payment_receipt_adjustments`: immutable refund/credit/correction notes linked to the issued receipt.
- `payment_webhook_events`: gateway event deduplication ledger.
- `ari_payment_outbox`: structured event payload, attempts, last response and next retry.
- `audit_logs`: staff actor, action, entity, timestamp and before/after values.

## API contract
All requests are POST JSON to `/functions/v1/payment-service`.
- `guest_payment_status`: `{ action, booking_reference, phone }`. Returns confirmed total, paid amount, balance, payment status and signed receipt links.
- `initiate_payment`: `{ action, booking_reference, phone, payment_method, idempotency_key }`. Does not accept an amount. Returns a hosted checkout URL.
- `admin_list`: staff bearer token; returns ledger, room/event bookings, receipts, settings and Ari delivery rows.
- `save_settings`: `{ action, payment_mode, deposit_type, deposit_value, primary_gateway, fallback_enabled }`. Owner/admin/manager only.
- `reconcile_bank_transfer`: `{ action, payment_id, bank_reference, note }`. Finance/manager only; limited to manually recorded pending bank transfers.
- `refund`: `{ action, payment_id, amount, reason }`. Finance/manager only; amount is bounded by the remaining refundable amount and processed through the original gateway.
- `admin_receipt_url`, `resend_receipt`, `dispatch_ari`, `log_export`: staff-authenticated operational actions.

### Gateway webhooks
- Paystack: POST the raw body to the same Edge Function URL; verify `x-paystack-signature` as HMAC-SHA512 using `PAYSTACK_SECRET_KEY`.
- Flutterwave v3: verify `verif-hash` against `FLUTTERWAVE_WEBHOOK_SECRET`; Flutterwave v4 HMAC-SHA256 base64 signature is also accepted via `flutterwave-signature`.
- Both gateways are re-queried server-side. Reference, status, NGN currency and exact expected amount must match before settlement. Client redirect parameters never mark a payment paid.

### Ari payment events
Events: `payment.initiated`, `payment.succeeded`, `payment.failed`, `payment.refunded`, `receipt.issued`.
Payload includes `booking_reference`, `guest_name`, `amount`, `currency: "NGN"`, `status`, `timestamp`; successful and receipt events include `receipt_number`, `gateway_reference` and/or `receipt_url`. Headers: `X-Aryhills-Timestamp`, `X-Aryhills-Signature: sha256=<hex HMAC-SHA256(timestamp + "." + raw JSON body)>`, and `X-Aryhills-Event`. Retries use exponential backoff, capped at 24 hours.

## Environment variables
Set these in Supabase **Project → Edge Functions → Secrets**, never in Vite or browser variables:
- `PAYSTACK_SECRET_KEY` — Paystack test/live secret key.
- `FLUTTERWAVE_SECRET_KEY` — Flutterwave secret key.
- `FLUTTERWAVE_WEBHOOK_SECRET` — Flutterwave v3 webhook secret hash.
- `RESEND_API_KEY` — receipt email API key.
- `RESEND_FROM` — verified sender, e.g. Aryhills receipts address on the hotel's verified domain.
- `ARI_PAYMENT_WEBHOOK_URL` — authenticated Ari event receiver URL.
- `ARI_PAYMENT_WEBHOOK_SECRET` — high-entropy shared HMAC secret configured on the Ari receiver.
- `ARYHILLS_PUBLIC_URL` — public hotel URL used for gateway callbacks.
Supabase supplies `SUPABASE_URL` and the server-side secret key. The browser only needs the existing `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.

## Setup
1. Add Paystack test credentials and configure the webhook URL as `https://<project-ref>.supabase.co/functions/v1/payment-service`.
2. Add Flutterwave sandbox credentials and its v3 webhook secret hash; enable the relevant payment and refund webhook events.
3. Add Resend API key and a verified sender address.
4. Configure the Ari receiver URL and matching HMAC secret.
5. Keep `payment_settings.primary_gateway=paystack`, then test with sandbox credentials before enabling live keys.
6. Never paste gateway secrets into the Vercel environment or any `VITE_*` variable.

## Test plan
- Full payment: confirm booking, initiate checkout, verify gateway webhook, check paid state and receipt PDF/email.
- Deposit: configure percentage and fixed deposit; verify paid amount, remaining balance and due date.
- Event booking: ensure only confirmed `quoted_amount` is charged, never the catalogue starting price.
- Failure: failed checkout remains unpaid and offers retry; no receipt is issued.
- Webhook replay: replay identical gateway event; confirm one settlement and one receipt.
- Double charge: send concurrent initiation requests and replay idempotency key; confirm one pending attempt.
- Redirect spoof: call the return URL with success query only; confirm no payment state changes.
- Refund: test full and partial gateway refunds; verify immutable credit note and audit entry.
- Bank transfer: reconcile only after statement verification; check actor, reference and timestamp.
- Ari delivery: make the receiver return 500, inspect exponential retry, then return 2xx and verify delivered state.
- Access: test guest, front desk, finance, manager and inactive staff roles against each admin action.
- PCI: verify no card number, CVV or raw authorization data is written to the database or logs.

## Important operational boundary
Online charging remains unavailable until the hotel supplies and configures gateway credentials, email sender and Ari receiver secrets. No test or live payment should be attempted without those credentials.

## Ari Assist: conversational payment experience
Guests can type “pay now”, “make payment”, “payment status” or “send me my receipt” in Ari Assist. Ari asks for the booking reference and booking phone, verifies both server-side, and then shows the hotel-confirmed total, amount received, outstanding balance, eligible payment method and issued receipt links inside the Ari conversation panel.

For Paystack, the server initializes the transaction and returns only its short-lived `access_code` to the browser. Ari opens Paystack InlineJS v2 with `resumeTransaction(access_code)`; the gateway's secure iframe/popup collects card details, bank-transfer instructions or USSD selection. Aryhills does not render card-number/CVV inputs and never receives card data. The selected method is enforced in the server-side gateway initialization request. A Paystack popup success callback is not treated as settlement: Ari refreshes the payment record and the backend webhook/verification remains authoritative.

Flutterwave is retained as a configured fallback. Its server-created hosted checkout URL is opened when fallback is used; Ari remains the guest's booking and receipt status surface when they return. No amount or booking total is accepted from the browser.

## Stable preview URL
Use the branch alias for review, not the per-deployment URL:
`https://aryhills-hotel-git-rebuild-phase-2-immersive-3d-ridea1.vercel.app`
Vercel still creates unique deployment URLs for each build, but the branch alias is intended to remain the stable review address.
