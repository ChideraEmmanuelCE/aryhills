# Aryhills payments, receipts and Ari Assist

## Deployment boundary

This implementation is committed to the Aryhills development branch. It is not live until the database migrations, Edge Function secrets, gateway webhooks and scheduled Ari retry job are configured. Do not use live gateway keys until the complete sandbox test plan passes. The Edge Function is deliberately not deployed by this repository change.

## Prioritised implementation

1. **Data model** — confirmed room reservations and confirmed event bookings remain the source of truth. The payment ledger stores charge attempts; immutable receipts and immutable credit-note adjustments preserve the financial record.
2. **Gateway service** — server-side Paystack first, optional Flutterwave fallback; hosted checkout only; server verifies the transaction before settlement.
3. **Receipts** — issue a sequential receipt after settlement, upload it to private Storage, email it using Resend, and return a short-lived signed URL to the guest.
4. **Admin** — existing staff authentication and staff_profiles roles protect the payment operations workspace. Owner/admin/manager configure payment rules; finance can reconcile and refund.
5. **Ari Assist** — transactional outbox with signed event deliveries and exponential retry; Ari's booking tracker now requests live payment status and latest receipt links.
6. **Security and testing** — RLS, service-role-only financial RPCs, idempotency, unique pending charge constraints, rate limits, gateway signature verification and immutable receipt records.

## Data model

Existing records extended:

- `reservations`: existing confirmation code, guest, confirmed status, dates and final `total_amount`.
- `event_bookings`: generated unique `confirmation_code`, final `quoted_amount`, guest contact and `payment_status`.
- `payments`: one row per payment attempt; exactly one of `reservation_id` or `event_booking_id`; NGN amount; gateway/method/reference; status; idempotency key; payment mode; failure and reconciliation metadata; refund total; expiry.
- `staff_profiles`: existing staff role source; authorization never trusts editable user metadata.
- `audit_logs`: actor, action, entity and before/after details.

New records:

- `payment_settings`: singleton admin-controlled full/deposit mode, percentage/fixed deposit rule, primary gateway and fallback toggle. No gateway secret is stored here.
- `payment_receipts`: sequential `ARY-YYYY-0000001` number, payment and booking references, guest, room/event, dates, amount paid, outstanding balance, due date, method, gateway reference, private Storage path and email delivery state. Financial receipt fields are immutable; only email delivery metadata may change.
- `payment_receipt_adjustments`: immutable sequential credit-note/refund adjustment records. A receipt is never overwritten.
- `ari_payment_outbox`: event payload, delivery status, attempts, next retry, response status and error.
- `payment_webhook_events`: gateway/event deduplication ledger.
- Private Storage bucket `aryhills-receipts`: PDF objects; guests only receive short-lived signed URLs.

### Settlement invariants

- A charge can be initiated only for a hotel-confirmed booking with a positive final total.
- Room charges use `reservations.total_amount`; event charges use `event_bookings.quoted_amount`. Displayed "from" prices are never used.
- The client never submits the amount to charge. The Edge Function derives the outstanding balance and admin-configured payment mode from the database.
- At most one unexpired pending payment exists per booking. Idempotency keys are unique. A retry reuses a live checkout or starts a new attempt after the previous attempt expires/fails.
- A gateway redirect is not proof of payment. A verified webhook and a second server-to-server gateway verification are required before settlement.
- Receipts are inserted once per payment and cannot be updated or deleted. Refunds create separate immutable adjustments.

## Payment service API

Base URL:

`https://<SUPABASE_PROJECT_REF>.supabase.co/functions/v1/payment-service`

All requests use HTTPS and JSON POST. Public guest requests send the Supabase publishable/anon key in `apikey`; admin requests additionally send the active staff JWT in `Authorization: Bearer <staff-access-token>`. The function has platform JWT verification disabled because it also receives public guest requests and provider webhooks; every admin action verifies the JWT and active staff role inside the function.

### Guest actions

**Initiate payment**

`POST /payment-service`

```json
{
  "action": "initiate_payment",
  "booking_reference": "ARYHILLS-REFERENCE",
  "phone": "+2348000000000",
  "payment_method": "card",
  "idempotency_key": "client-generated-uuid"
}
```

Allowed methods: `card`, `bank_transfer`, `ussd`. The key is also accepted in the `Idempotency-Key` header. The response contains `checkout_url`, server-calculated `amount`, `currency: "NGN"`, mode and provider. Redirect only to the returned gateway URL.

**Read payment status**

```json
{
  "action": "guest_payment_status",
  "booking_reference": "ARYHILLS-REFERENCE",
  "phone": "+2348000000000"
}
```

Returns booking confirmation state, total, paid amount, outstanding balance, payment status, recent attempts and signed receipt links. Reference and phone are verified server-side.

**Refresh a receipt link**

```json
{
  "action": "download_receipt",
  "booking_reference": "ARYHILLS-REFERENCE",
  "phone": "+2348000000000",
  "receipt_number": "ARY-2026-0000001"
}
```

Returns a time-limited signed URL only after booking reference and phone verification.

### Admin actions

All require an active staff JWT:

- `admin_list` — payment ledger, payment settings, receipts and Ari delivery queue.
- `save_settings` — owner/admin/manager only; updates full/deposit mode, deposit type/value, primary gateway and fallback toggle.
- `reconcile_bank_transfer` — finance/management; records bank reference, marks the payment reconciled, settles and issues a receipt.
- `record_manual_payment` — finance/management/front desk; server checks confirmed booking and remaining balance before recording verified cash/POS/bank receipt.
- `refund` — finance/management; calls gateway refund API, records full/partial refund and immutable adjustment plus audit log.
- `admin_receipt_url`, `resend_receipt` — create a signed download URL or resend the issued receipt.
- `log_export` — writes a date/status-filtered CSV export action to the audit log.
- `dispatch_ari` — manually retries due Ari deliveries.
- `dispatch_ari_cron` — scheduled internal action authenticated with `x-aryhills-cron-secret`.

### Admin request examples

The following use the same POST endpoint and an authenticated staff JWT:

```json
{
  "action": "save_settings",
  "payment_mode": "deposit",
  "deposit_type": "percentage",
  "deposit_value": 30,
  "primary_gateway": "paystack",
  "fallback_enabled": true
}
```

```json
{
  "action": "reconcile_bank_transfer",
  "payment_id": "payment-uuid",
  "bank_reference": "BANK-STATEMENT-REFERENCE",
  "note": "Matched to the incoming bank credit"
}
```

```json
{
  "action": "refund",
  "payment_id": "payment-uuid",
  "amount": 15000,
  "reason": "Approved guest cancellation"
}
```

```json
{
  "action": "record_manual_payment",
  "reservation_id": "confirmed-reservation-uuid",
  "amount": 25000,
  "method": "pos",
  "provider_reference": "POS-SLIP-REFERENCE"
}
```

Use `event_booking_id` instead of `reservation_id` for a confirmed event booking. Exactly one booking ID is accepted. The server checks the current confirmed balance before recording the staff-entered amount.

Receipt actions use `{"action":"admin_receipt_url","receipt_number":"ARY-2026-0000001"}` or `{"action":"resend_receipt","receipt_number":"ARY-2026-0000001"}`. CSV export audit uses `{"action":"log_export","status":"paid","from":"2026-12-01","to":"2026-12-31"}`.

### Provider webhooks

Register these HTTPS endpoints in the provider dashboards:

- Paystack: `/functions/v1/payment-service?gateway=paystack&webhook=1`
- Flutterwave: `/functions/v1/payment-service?gateway=flutterwave&webhook=1`

Paystack signature: `x-paystack-signature = HMAC-SHA512(raw_request_body, PAYSTACK_SECRET_KEY)`, hex encoded. Flutterwave signature: `verif-hash` must exactly match `FLUTTERWAVE_SECRET_HASH`. The handler verifies the signature before parsing trusted event data, deduplicates events, then verifies the transaction against the gateway API, including NGN currency and exact amount. A browser redirect never changes payment state.

## Ari Assist event contract

Every event is delivered as a JSON envelope:

```json
{
  "id": "outbox-event-uuid",
  "type": "payment.succeeded",
  "timestamp": "2026-12-06T20:00:00.000Z",
  "payload": {
    "event": "payment.succeeded",
    "booking_reference": "ARYHILLS-REFERENCE",
    "guest_name": "Guest Name",
    "amount": 25000,
    "currency": "NGN",
    "status": "paid",
    "timestamp": "2026-12-06T20:00:00.000Z",
    "gateway_reference": "gateway-reference",
    "receipt_number": "ARY-2026-0000001",
    "receipt_url": "https://signed-private-receipt-url"
  }
}
```

Event types: `payment.initiated` (includes `mode`), `payment.succeeded`, `payment.failed` (includes `reason_code`), `payment.refunded` (includes amount and reason), and `receipt.issued` (includes receipt number and PDF URL).

Signature headers:

- `X-Aryhills-Event-Id`: stable outbox event UUID; use for deduplication.
- `X-Aryhills-Timestamp`: Unix seconds.
- `X-Aryhills-Signature`: `sha256=<hex HMAC>`, computed as HMAC-SHA256 of `<timestamp>.<raw JSON body>` using `ARI_ASSIST_HMAC_SECRET`.

The receiver must verify the HMAC using the raw body, reject stale timestamps (recommended five-minute window), deduplicate by event ID, and return 2xx only after durable acceptance. Each event is also written to the existing `ari_activity_logs` feed so the hotel's Ari activity panel stays current even while an external receiver is unavailable. Each event is also written to the existing `ari_activity_logs` feed so the hotel's Ari activity panel stays current even while an external receiver is unavailable. The sender retries with exponential backoff (15 seconds × 2^attempt, capped at one hour; eight attempts). The admin panel exposes delivery state and manual retry. Ari's guest tracker queries the payment service using the verified booking reference and phone, so payment status and the latest receipt URL come from the database rather than model-generated assumptions.

## Environment variables and setup

Set these as Supabase Edge Function secrets. Never put gateway secrets or HMAC secrets in `VITE_*` variables, source code, or Git:

- `PAYSTACK_SECRET_KEY` — Paystack test key for sandbox, then live key after approval.
- `FLUTTERWAVE_SECRET_KEY` — Flutterwave secret key.
- `FLUTTERWAVE_SECRET_HASH` — exact webhook secret hash configured in Flutterwave.
- `RESEND_API_KEY` — receipt email delivery.
- `RESEND_FROM_EMAIL` — verified sender, e.g. `Aryhills Hotel <receipts@aryhills.com>`.
- `APP_BASE_URL` — canonical guest site URL, e.g. `https://aryhills.com`.
- `ARI_ASSIST_WEBHOOK_URL` — authenticated Ari payment-event receiver.
- `ARI_ASSIST_HMAC_SECRET` — shared signing secret.
- `PAYMENT_CRON_SECRET` — random secret for the scheduled retry trigger.
- Supabase supplies `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` to Edge Functions.

Keep existing Vercel `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` public client settings. The service-role key must never be exposed to Vercel client code.

### Apply and deploy (after sandbox credentials are ready)

1. Review the SQL migrations under `supabase/migrations`; apply them to the intended Aryhills Supabase project with the Supabase CLI or dashboard SQL migration workflow.
2. Set the secrets listed above using `supabase secrets set ...`.
3. Deploy the Edge Function from the repository root: `supabase functions deploy payment-service`. The included `supabase/config.toml` sets `verify_jwt = false`; the function performs its own admin JWT and role checks.
4. Register both webhook URLs in Paystack/Flutterwave dashboards and use sandbox credentials first.
5. Configure the Ari receiver with the HMAC secret and event deduplication.
6. Enable `pg_cron`, `pg_net` and Vault in Supabase. Store `PAYMENT_CRON_SECRET` in Vault, then schedule a one-minute call to `payment-service` with JSON body `{"action":"dispatch_ari_cron"}` and header `x-aryhills-cron-secret` sourced from Vault. Do not hard-code the cron secret in SQL.
7. Verify private bucket `aryhills-receipts` exists and that no public read policy exists.
8. Run the sandbox test plan. Only after sign-off should live keys and live webhooks be enabled.

## Test plan

- **Confirmed booking success:** create a confirmed room booking with a final total; initiate sandbox card payment; assert server amount equals the confirmed outstanding balance; verify webhook; assert payment paid, reservation payment status updated, receipt issued once, PDF private, email sent, Ari events delivered.
- **Deposit:** configure 30% and then a fixed NGN deposit; assert amount is calculated from confirmed total and never exceeds balance; receipt records outstanding balance and due date; booking status becomes partially paid.
- **Event booking:** confirm event booking with a final `quoted_amount` different from the public "from" price; assert only `quoted_amount` is charged.
- **Unconfirmed booking:** attempt payment for inquiry/pending/cancelled booking; assert 409 and no payment row/gateway charge.
- **Failure:** gateway decline or failed verification; assert failed status, no receipt, no booking marked paid, reassuring retry state and `payment.failed` Ari event.
- **Webhook signature:** send invalid Paystack HMAC / Flutterwave hash; assert 401 and no state change.
- **Webhook replay:** deliver the same successful webhook repeatedly; assert one payment settlement, one immutable receipt and no duplicate Ari event.
- **Double-click / idempotency:** submit same key twice and two different keys concurrently; assert the same pending checkout is reused and one pending payment exists per booking.
- **Amount tampering:** submit client amount fields or alter displayed prices; assert they are ignored and gateway charge remains the database-derived amount.
- **Fallback:** make primary gateway initialization fail in sandbox; assert configured secondary gateway is used without creating a second pending payment.
- **Refund:** test full and partial gateway refunds; assert payment refund totals, booking balance status, immutable credit-note adjustment and audit record.
- **Bank transfer:** verify a pending transfer with staff reference; assert role restriction, receipt issuance, email and audit trail.
- **Ari delivery retry:** make receiver return 500/time out; assert outbox pending with exponential next-attempt; restore receiver and run scheduled/manual retry; assert delivered and no duplicate event effects.
- **Admin roles:** verify housekeeping/front desk cannot access payment admin actions; finance can reconcile/refund but cannot change gateway settings; owner/admin/manager can configure settings.
- **Receipt immutability:** attempt update/delete of receipt financial fields; assert database rejection. Update email status only; assert allowed. Issue refund adjustment instead of altering receipt.
- **Accessibility/mobile:** keyboard-operable payment controls, visible focus, labelled inputs, readable error/status announcements, no horizontal overflow at 320px, and no card data collected by Aryhills.

## Current activation status

Source, migrations and UI are staged for the development branch. No live gateway keys are configured here, no live charge has been initiated, no database migration has been applied to the connected project, and no Supabase Edge Function has been deployed by this code change.
