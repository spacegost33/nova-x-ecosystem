# Acceptance checklist

## Automated validation performed locally

- JavaScript syntax and relative import checks.
- Live HTTP tests against an isolated SQLite database: accounts, cookies, unauthorized requests, owner isolation, references, revisions, invalid data, cross-origin writes, cloud access sharing/revocation, messages/blocking, group membership, meeting signaling, free orders, disabled paid orders, scoped API keys, AI consent, admin restriction, trash and logout.
- Domain tests: calendar recurrence, habit streak, goals, XP, past paper ranking, account balances, GPS distance, pose angle, quest progression, UPI parser.
- Lightweight DOM construction smoke tests for all 83 product routes. This does not test browser CSS layout, event handling or camera/GPS.
- Local browser navigation could not run due to the container's managed browser policy. Package registry DNS was unavailable, so PostgreSQL dependency installation and full live integrations could not be exercised here.

## After deployment (use test accounts and test data)

1. Health endpoint reports postgres; Render logs have no startup failures. Admin sign-in works. Remove bootstrap password. Verify old repo/database unaffected.
2. Register two test accounts during controlled signup; close registration afterwards. Login, reload, logout, password update, session revoke. Verify user B cannot access A's private records/files through direct API calls. Test invalid inputs, cross-origin writes, rate limits and security headers.
3. Desktop and mobile: landing, login/register, adaptive sidebar, product selector, search, icon, responsive layout. Inspect browser console; verify PWA install and relaunch. Offline must display offline notice, never stale private data.
4. Life OS: create goal, link task/habit, complete task, view goal progress and XP; dependency rejection; note versions; calendar recurrence; focus save; planner blocks; reminder while open; export/report; trash/restore.
5. Learn: save official course, track lesson, enter subject/paper/questions, compare ranking, review flashcards, self-grade test, create revision task, view exam in Chronos.
6. Finance: create two accounts; add income, expense and transfer; compare balances; budget and savings; bills and reports; export.
7. Health: measure a known outdoor route with screen open; compare distance; stop/resume; import/export GPX; try phone motion counter; calibrate camera push-ups/squats with safe controlled exercise; quest recovery progression; manual swim record. Verify no camera footage is sent by application. Do not infer medical accuracy.
8. Cloud: upload/download test file, share with B, revoke; confirm C cannot download. Try limits. Attach to Life OS and Learn.
9. Connect: direct messages and read status with two accounts; test block; create/join/leave community; verify membership requirement. Use no private or sensitive messages until further security review.
10. Meet: two accounts join new room; check microphone/camera permission, audio/video, screen share, close room; test restrictive networks with TURN. Do not mark video calling verified until actual calls succeed.
11. Store: publish free digital product, acquire with B, download from shared files; publish dropshipping listing, verify paid checkout cannot execute; compare margins. No real orders or payments.
12. Developer: create key, call task endpoint, revoke, repeat rejected request. Save project/docs/snippet and export.
13. Pay: decode test UPI URI, QR image on supported browser, verify no real payment executed; manual payment, invoice, split, copy into Finance.
14. AI: configure one supported provider with spending limit; verify explicit consent, no key in browser, one test response, saved history, unavailable provider handling. No sensitive information sent to providers.
15. Account/admin: preferences, data export, deletion in sacrificial account, restrict admin routes; verify feedback stored. Review retention, consent, moderation and data access before general signup.

## Before stable public release

Security audit, multi-user concurrency and load tests, real PostgreSQL tests, cost controls, file handling and malware policy, privacy/legal policies, backup/restore drill, reliable background jobs, error monitoring, browser accessibility, dependency lockfile and vulnerability review, regulated payment design and external integrations. The current alpha is not a stable release.
