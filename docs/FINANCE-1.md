# Finance 1 — Core financial management

Base: complete NOVA-X Learn 3 release. Version: `1.0.0-finance.1`.

## Delivered

- Unified NOVA Money and Financial Overview: recorded account balances as of today, monthly income/expense, savings rate, approximate net worth, six-month cash-flow history, budget status and recent activity. Summary-only visibility toggle. Manual account values, not live bank data. Do not double-count investment/debt balances in both account and portfolio/debt records.
- Accounts: additional account types, institution labels, archive/restore, history preserved. A negative opening balance represents existing debt. Linked active transaction/template records prevent account trashing. Archived accounts are excluded from new transactions and CSV imports. Existing linked account edits remain possible.
- Transactions: income, expenses and own-account transfers; filters, receipt attachments to owned Cloud files, search and CSV export. Amounts must have at most two decimals; calculations use paise. Manual Pay records can be copied once into Finance using an explicit reference; this is not settlement verification or live bank synchronization. Older unlinked Pay copies are not automatically reconciled.
- Budgets: weekly (Monday–Sunday) and monthly category limits, warning thresholds, previous full-period comparison, date-selected historical spending, opt-in reminders. In-app warnings update from saved records. Threshold reminders are created at finance mutations, once per budget and period. Delivery uses existing Life OS notification system and is not guaranteed on sleeping hosting. Past reports use current budget settings, not immutable historical budget snapshots.
- Categories & imports: custom category suggestions, receipt attachment workflow, downloadable NOVA CSV template, preview then atomic import (1–100 rows, <=250 KB on client). The CSV uses exact headers `date,title,type,amount,account,destination,category,notes`. Account names must be unambiguous and active. Matching date/title/type/amount/accounts/category is skipped, including previously trashed transactions; enter legitimate identical transactions manually. CSV does not preserve receipt or payment references and is not a complete account backup. Export prefixes formula-like strings for spreadsheet safety. Recurring templates require explicit confirmation for each due occurrence; posting and advancing the due date are atomic, revision-safe. Monthly dates clamp to the next month's last valid day, then continue from that date.
- Dedicated locally hosted SVG icons for 12 Finance and five visible Pay cards. Existing NOVA-X theme retained; no whole-ecosystem restyling. Wallet remains deferred and removed from visible Pay tile navigation. The old disabled route remains for compatibility. Camera scanning remains the existing browser-dependent implementation; gallery/camera decoder fallback and live UPI layouts are planned for Finance 3. No real-money processing.

## Deployment

Back up Neon, review Git changes, copy the entire ZIP contents over the existing repository, preserve `.git` and `.env`, then commit and push. Use existing Render build/start commands and existing database. No new package, environment variable or SQL table/column required. New record types use existing owner-scoped records storage. `/health` should report `1.0.0-finance.1` on deployment.

## Acceptance

1. Create two manual accounts. Record income, expense, and transfer and check their balances and the combined summary.
2. Set a budget with reminders enabled, then record spending over its threshold; verify one reminder, then check the Life OS notification controls. Background Web Push remains best effort.
3. Download CSV template, add test rows using existing account titles, preview and import, then repeat and verify no duplicate rows. Import failure rolls back the batch.
4. Add a recurring template due today, confirm the occurrence, and verify the next due date and recorded transaction.
5. Attach an owned receipt from Cloud, then download it from the transaction card. Link an external manual Pay record once.
6. Check mobile and desktop, dark/light theme, and existing Life OS and Learn screens. Do not enter bank credentials or UPI PINs.

Local tests use SQLite and a lightweight fake DOM. Production Neon, actual mobile interactions, notification delivery and camera access are not verified here. Existing financial records are not deleted.
