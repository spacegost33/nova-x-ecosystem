# Finance 2 — Financial planning

Base: the complete Finance 1 archive. Version: 1.0.0-finance.2. Existing purple UI and Finance/Pay icons retained.

- Savings: recorded allocations and withdrawals, progress, deadline and approximate monthly target, archive and Mission Core link. No funds are held or moved; these allocations do not affect account balances.
- Bills: one-time, monthly and annual commitments; paid/paused/overdue filters; calendar dates; one reminder per occurrence on request; record a payment and advance to the next occurrence with an anchored day of month. Record a ledger expense only when the user chooses an active account and the expense has not already been entered. No actual bill payment. Set the next occurrence's reminder manually. Direct editing or trashing a bill does not automatically cancel an earlier reminder; manage it in Life OS.
- Debt: principal, outstanding balance, estimated EMI, repayment history, principal and interest split, optional expense for full cash outflow; next due date and months are maintained manually. Avoid double-counting credit card liabilities. Correct mistakes by editing the tracked amounts and ledger explicitly; history remains a record of the original action.
- Portfolio: manual asset values and valuation dates, simple unrealized change and allocation by asset type, valuation history. No price feeds, returns adjusted for fees/taxes/distributions, trade execution or recommendations. Avoid duplicate assets in accounts and portfolio.
- Calculators: EMI and amortization CSV; lump sum and monthly contribution growth, monthly/quarterly/annual nominal compounding, month-end contributions. Hypothetical constant rates, not forecasts.
- Chronos: active bill, debt and savings deadlines. Existing notification permissions, hosting sleep and device delivery limitations still apply.

Backend: POST /api/finance/planning with id, revision, action, optional amount, interest, date, account and time. Owner lock and transaction protect history, balance updates and optional ledger posting from partial writes and repeated requests with the same revision. Planning history (`nf.planlogs`) uses existing JSON records, is read-only through generic record routes and remains in account export. Direct edits are not logged by this feature; editing or trashing ledger entries does not change prior planning history. Generic quota still applies. No new SQL tables, columns, dependencies or environment variables.

## Deployment
Back up Neon. From existing clean Termux clone pull main using --ff-only, ensure no independent changes will be overwritten, extract Finance 2 ZIP to a new directory, copy the NOVA-X contents into ~/NOVA-X retaining .git and .env, review git status/diff, commit and push main. Existing Render service build and start commands unchanged. /health should report 1.0.0-finance.2. No wallet or real UPI activation.

## Testing
Local Node 22.16.0 build and tests: 88 JavaScript files syntax checked; 78 passed, 0 failed, 1 optional PostgreSQL test skipped. Fake DOM tests construct 87 registered product screens and populated planning screens. SQLite transaction/ownership tests and numerical tests passed. Production PostgreSQL, Android visual interactions, notification delivery and actual deployment remain unverified.
