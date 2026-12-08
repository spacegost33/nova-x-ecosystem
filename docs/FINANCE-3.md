# Finance 3 — QR and payment experience

Base: Finance 2 complete ZIP. Release: 1.0.0-finance.3. Existing design retained. No actual payment operation is enabled.

1. Scan QR: start rear-facing camera on demand, stop on scan, navigation, backgrounding or error; optional torch where available. Gallery input (up to 12 MiB); native BarcodeDetector first, local software jsQR fallback at up to 1600 pixels on the longest frame dimension. Frames are processed in-browser and not uploaded. Paste URI fallback. Supports readable standard UPI payment QR URIs, not every proprietary merchant QR format. HTTPS and camera permission required; device and browser support varies.
2. UPI parser: displays claimed payee name, address, optional amount, INR, transaction reference, note, merchant code and transaction identifier; rejects duplicate critical fields, invalid amounts/currencies and unrelated URLs. No automatic navigation or payment. QR fields do not verify identity or settlement. User may explicitly record a payment already completed elsewhere; QR reference is not treated as a verified transaction reference.
3. Send and bank account interfaces: show methods and manual Finance accounts separately. Bank discovery, linking, actual balance checks, UPI transfers and payment authentication remain disabled. No PIN, OTP or bank credentials collected.
4. Receive and My QR: no assigned NOVA UPI ID or personal payment QR until authorized integration. External receipts can be manually recorded. NOVA Wallet remains deferred and hidden from normal navigation.
5. Payment history: manual sent/received records, filter by dates, method, direction and search, INR totals, receipt attachment/download and CSV export. Explicit manual status; no verified payment claims. Linked Finance entries prevent deleting/changing amount, direction or date of an active linked payment record. Other fields remain editable. No live settlement.

Provider architecture: authenticated GET /api/pay/capabilities returns a fixed record-only capability object. Mutation routes for real payments do not exist. A future approved PSP integration must implement server-side verified identities, signed callbacks, idempotency, reconciliation, transaction states and proper authorization; no switch or secret can enable real payment now. Manual records must never be promoted to network-verified payments without authoritative reconciliation.

## Deployment

New dependency `jsqr` pinned to 1.4.0. Existing `npm install && npm run build` installs it; server serves only its `dist/jsQR.js` at `/vendor/jsqr.js`, not the node_modules directory. No new env vars or SQL tables/columns. New method and receipt fields are additive JSON fields; old payment records display as Other. Back up Neon, pull existing main with --ff-only, copy extracted source into clean existing clone, review diff, commit and push. Do not overwrite independent changes or .git/.env. /health version 1.0.0-finance.3.

## Acceptance

After deployment, confirm `/health`; open `/vendor/jsqr.js` (200 JavaScript when installed), then use NOVA Money > Scan QR. Allow camera; use a known test QR with a nonpayable demo address. Test gallery, paste, permission denied, stop/navigation/backgrounding, and a non-UPI code. Example input: `upi://pay?pa=demo@invalid&pn=NOVA%20Test&am=10.25&cu=INR` (illustrative only, do not pay). No action should send money. Check manual payment CRUD, filters, CSV, Finance linking and disabled bank/send/receive actions. If registry install fails, investigate Render build log; local environment could not resolve registry.npmjs.org.

## Testing

Node 22.16.0: 92 JS syntax checks, 85 passed, 0 failed, 1 optional PostgreSQL skipped. 90 registered screens constructed in fake DOM, including hidden legacy routes; populated payment screens and individual icons checked. Simulated native/software decoder integration, parser validation, camera cancellation, manual totals and SQLite record ownership/linked protection tested. Actual jsQR installation, decoding real camera/gallery frames, mobile layout and production PostgreSQL remain unverified. No live deployment performed.
