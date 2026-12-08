# NOVA-X 1.0.0-alpha.3 — Life OS / Task Matrix

## Scope
This is a targeted upgrade based on the exact 89-file Alpha.2 tree on `main`, commit `50fab4bc68714859b54bd0d50d2ff68e660ae94b` (tree `6fa0673608445e8366a1bc78aabce022efa3aa6f`). It retains every existing product, account, route and the Alpha.2 unified identity. Only Task Matrix and its supporting code are refined. No new environment variables, dependencies or database schema migrations.

## Improvements
- Quick task form: title, optional deadline, priority and description. Checklist, recurrence, project, tags, status, start date, estimated duration, goal, prerequisite and file link are under More options. Existing task editor entry points use this same form.
- Default view: open tasks. Today (start or due), overdue, upcoming, unscheduled, completed and all, with counts; search, priority, project and list/board filters. Filters remain selected during app rerenders in memory. Completed items are excluded from open date filters.
- Actionable cards: start, complete, reopen, edit, duplicate, trash and start focus. Checklist toggles are persisted to the existing text field as Markdown-style checkboxes. Legacy plain lines remain readable. Unfinished checklist confirmation is shown for the card's completion action; completing via the advanced editor is still supported.
- Completion through PATCH is validated server-side: a prerequisite must be complete; invalid calendar dates and inverted start/deadline are rejected. Completion date is preserved on later edits. Existing task owner isolation and optimistic revision checking remain.
- Repeat creation moved from the browser to a database transaction. A transition from open to completed creates a single deterministic next occurrence, resets the checklist, clears the start/completion dates, retains links and preserves the original record. The date advances by one repeat interval from the due date (or completion date if no deadline); overdue recurring tasks may still be overdue. Month-end repeats clamp to the last day of the next month. Reopening/recompleting does not create another copy while the generated child exists. Permanently deleting that child permits regeneration. Historical recurring duplicates created before Alpha.3 are not retroactively removed; a legacy completed task reopened and completed may create an additional occurrence because older children have no deterministic linkage. Direct creation of an already completed historical record does not spawn a repeat.
- Reload all existing NOVA-X tabs after deployment: an old Alpha.2 tab may still contain the old client-side repeat creation code. No historical duplicate deletion is attempted.
- No changes to authentication, Google sign-in, real-money payment, or unrelated product workflows.

## Deploy from Android / Termux
Back up Neon and confirm Alpha.2 is healthy first. Keep the existing Git repo and `.env` if present. Download this complete ZIP to the Downloads folder. In Termux, start from the existing repo in internal storage. Check `git status` and stop if there are uncommitted changes. Run:

```sh
cd ~/NOVA-X
git fetch origin main
git merge --ff-only origin/main
```

If the branch has diverged, stop. Extract the new ZIP into a fresh temporary directory and overlay its `NOVA-X/` contents into your existing working folder. Do not delete `.git`. Review `git status`, `git diff --stat` and `git diff --check`, then stage and commit. Push normally. No force push. Use your GitHub PAT if prompted; never put it in a URL, file or chat.

Render build/start commands and Neon URL are unchanged. `/health` should return `version: 1.0.0-alpha.3` and `database: postgres`. Reload app and verify using the acceptance checks below.

## Acceptance checks
1. Login; Home, Money, Connect and other services still open.
2. From Home > Tasks, create a task using only its title. Verify it is unscheduled; optional dates do not default to today.
3. Create a task with a deadline, priority, project and two checklist lines. Tick one, reload, and verify it persists. Test search, today/overdue, project/priority filters and board layout.
4. Start and complete a non-recurring task; reopen it, move to trash and restore from Account > Data & Privacy.
5. Create a dependency pair; completing the dependent before its prerequisite should fail. Complete the prerequisite, then complete the dependent.
6. Create a daily repeat with checklist and deadline; complete it, check one next occurrence with unchecked checklist. Reopen/recomplete original, verify no second next occurrence. Test concurrent completion using two tabs.
7. Open Focus from a task and verify the linked task is selected. Verify new task appears in Chronos if it has a deadline.
8. Test the layout on your Android screen and desktop if available. Check dark/light themes.

## Verification limitations
Local SQLite tests cover recurrence, concurrent completion, persistence, validation and owner isolation. PostgreSQL transaction smoke test is provided for GitHub Actions but not executed locally (no disposable DB URL). No actual Render or real-device browser test was performed. Do not describe this as production-certified. Previous pending integrations are unchanged. Existing owner and record quota checks remain; the general quota is not guaranteed across unrelated concurrent creates. Browser notifications, shared calendar, habits, goals, notes, focus and all other product refinements are separate future updates.
