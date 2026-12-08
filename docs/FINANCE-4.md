# Finance 4 — final planned NOVA Money development batch

Version: `1.0.0-finance.4`. Based on the complete Finance 3 archive. The approved existing UI and all product modules remain in place.

## Scope

- Tax Organizer: optional Indian financial-year and document-date fields, type categories, validation, totals, filters, CSV exports and owned NOVA Cloud attachments. This is recordkeeping, not tax computation, deduction eligibility, return filing, or GST compliance. Existing older tax records remain intact; when editing, normalize legacy year labels to YYYY-YY and correct any inconsistent dates.
- Financial Analytics: date ranges up to ten years, monthly cash flow including empty months, grouped expenses, recorded balances as of the end date, savings rate, transaction and summary CSVs. Transfers do not count as income or expense. Opening balances lack historical opening dates. Reports reflect saved records, not bank statements.
- Invoices and payment requests: private documents, draft/issued/manual paid/cancelled states, optional issuer/reference/date/attachment, printable HTML export (browser Print / Save as PDF), text export and Web Share or clipboard fallback. No external payment links, automatic collection or GST invoice certification. Only issued documents with a due date appear in Chronos. No automatic ledger posting when a document is marked paid.
- Split bills: equal shares in integer paise, optional named participants, individual settlement toggles, reset, CSV and share summary. Participant labels are not NOVA account references. Manual status only; no actual settlement. Reset settlements before editing the amount or participant list. Legacy all-settled records map to all participants settled; very small legacy splits with less than one paisa per participant need correction.
- Integration safeguards: owner-scoped record references, serialized Finance/Pay updates with revision checks, safe CSV cells and escaped printable HTML, internal reconciliation of manual Pay links against Finance amount/date/direction. Reconciliation shows linked, unlinked, inconsistent and orphaned records; it does not contact or verify bank or UPI settlement. No real money is handled. Existing records with no explicit Pay link are not matched automatically.

## Deployment

Use the current repository, not a new Git repository. Back up Neon and check working tree/remote changes. Extract the ZIP and copy the contents of NOVA-X into the existing repository preserving .git and .env. Commit `Finance 4: tax, reports, invoices, split bills and reconciliation`, push main. Build `npm install && npm run build`, start `npm start`. `/health` should show version `1.0.0-finance.4` and database `postgres` on Render. No new dependencies, required env variables or SQL migrations. New fields live in existing JSON records. Existing dependencies (`jsqr`, `web-push`, `pg`) still need install on Render.

## Testing

`npm run build`: 96 JS files passed. `npm test`: 93 passed, 0 failed, 1 optional PostgreSQL test skipped. Fake DOM smoke tests construct all 90 screens; not a real-browser test. Actual PostgreSQL, QR decoder/camera, mobile layout, notification delivery and native share/print flow require deployment acceptance tests. This is not a production payment security audit.

## Deferred

NOVA Wallet; live bank linking, UPI ID provisioning, real transfer/receive, network reconciliation, payments authentication, bank sync, automatic bill payments and trading. No live provider selected or integrated. Real UPI remains off until proper authorization, partner onboarding and certification. No wallet balances or UPI PIN collection. Tax preparation/filing, GST-specific invoicing, live market valuations and non-equal split rules not included. UI redesign reserved for end of ecosystem development.
