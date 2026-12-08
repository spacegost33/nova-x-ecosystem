# NOVA-X Alpha.4 — integrated life planning

Base: complete Alpha.3 Task Matrix source. Version: `1.0.0-alpha.4`.

## Changes

- Knowledge Vault retired from Life OS navigation, home, activity, global search and trash UI. Existing note data, API, note history and account export are retained. The old route falls back to the home screen. No data migration or deletion is performed.
- Chronos: month/week/day views, selectable dates, event count and agenda, today and period navigation, source filter, red Sundays and holidays, timed/all-day events, personal holidays, simple recurring events, edit/trash and linked reminder creation. Unified agenda reads deadlines, plans, exams, training, meetings, reminders and scheduled habits from existing records without duplicating them. Home shows today's agenda.
- Optional holiday calendars: India fixed holidays (Republic Day, Independence Day, Gandhi Jayanti, Christmas), Bengaluru 2026 reference (LPSC Bengaluru, https://www.lpsc.gov.in/holidaysBangalore2026.html), or none. Sundays are always red, not necessarily a user's nonworking day. Regional list is only for 2026 and may differ from other institutions; festival dates can change. Future years only show the fixed dates until a new list is added. Personal holiday events are editable and saved to the account. Calendar view and region are remembered within the browser tab, not synced preferences.
- ICS: export saved Chronos events and import up to 100 local-time or all-day events in a 250 KB file. Supports simple daily/weekly/monthly recurrence only. No external live sync, UTC/TZID, recurrence exceptions or complex rule support. Import creates new records and may duplicate existing events; partial imports are reported. Monthly recurrence in Chronos clamps to month-end; external clients may skip unavailable month-days. ICS does not export other product records or the special personal-holiday flag.
- Habit Circuit: daily, weekday, weekly and custom weekday schedules; start date; one-tap completion/undo, editable total, quantity goals, 28-day history, streaks, pause/archive, and manually configured reminders. Avoidance tracks successful avoidance. One-tap daily total uses an owner-scoped transaction with a lock on the habit for PostgreSQL. Explicitly changing a legacy multi-entry day consolidates its entries (extra entries go to trash). The current schedule/target is used for historical consistency; edits do not create a historical version of the schedule. Current streak calculation has a 366-day lookback. Past check-ins use the account timezone on the server.
- Mission Core: active/paused/completed filters, checkable milestones, goal-linked tasks/habits, calendar shortcut, progress mode Auto (legacy task-based if linked tasks exist, otherwise manual), Manual, Tasks, Milestones and Habits (28-day consistency). Completed status overrides progress at 100%. Users explicitly mark a goal complete. No external verification.
- Reminders use the existing browser-notification system: the app must be open. No closed-app push scheduling or external notifications.

## Deploy

No new dependencies, SQL tables or columns, Render/Neon services, build/start command changes, or environment variables. New optional record fields live in existing JSON records. Preserve the `.git` directory and local `.env` file; back up Neon before deployment. If GitHub contains additional changes not included in this ZIP, inspect them before overwriting.

Android/Termux, using the existing repository from the Alpha.2/3 deployment:

```sh
cd ~/NOVA-X
git status
git pull --ff-only origin main
mkdir -p ~/nova-alpha4
unzip ~/storage/downloads/NOVA-X-Alpha-4-Life-Planning.zip -d ~/nova-alpha4
cp -a ~/nova-alpha4/NOVA-X/. ~/NOVA-X/
git status
git diff --stat
git add .
git commit -m "feat(life): refine Chronos, Habit Circuit and Mission Core"
git push origin main
```

Proceed only with a clean working tree, stop if a command fails, and review staged files for secrets. Use your existing GitHub PAT if prompted. Do not reinitialize Git or force-push. Verify Render deployed the new commit and `/health` reports `1.0.0-alpha.4` with `database: postgres`.

## Deployment smoke tests

1. Home has no Notes tile or quick note button. Search and Activity do not expose old notes. Account export still contains owned old records.
2. Open Chronos; December 25 is red with the India calendar enabled. Switch week/day/month, select dates, create a personal holiday and a repeated event, edit/delete an event, and create a reminder. Confirm existing task/goal/exam/meeting/training items appear once per source record.
3. Create a custom habit, check in on an eligible day twice from two tabs, verify one daily total, change quantity, undo, pause and unarchive. Verify a different account cannot modify the habit.
4. Create a goal, link tasks and habits, check a milestone, switch progress methods and mark complete/reopen. Verify the goal deadline appears on Chronos.
5. Reload the page on mobile. Check readability, buttons, dark/light mode and existing Task Matrix workflows.

Automated syntax/import checks, SQLite API regression tests and lightweight DOM construction passed. PostgreSQL integration test skipped (no disposable connection string). Real browser/device and live Render/Neon tests remain outstanding. No deployment or repository push was performed by the assistant.
