# Health 1 — Activity recording and initial coach

Base: Finance 4. Retain existing UI, release architecture and data. No new dependencies or environment variables. All future UI changes are reserved for the ecosystem-wide redesign.

## Mandatory Health requirements

- One account-scoped GPS recorder for the app document; route changes, dashboard refreshes and ordinary in-app screen changes do not stop tracking. Sign-out, pagehide and permission errors stop and pause it. Native Android/iOS must implement appropriate native background location and motion services, offline database, recovery, permissions and user-visible tracking controls; a PWA wrapper alone is not sufficient.
- Active recording/draft bar across authenticated workspace. Local draft snapshots, recovery paused, retry-safe account-scoped save; do not extrapolate gaps, no fake route. Browser background, locked screen, termination and reload cannot be guaranteed. Use one tab only; drafts are local browser storage, not encrypted. Clear device site data to remove local drafts (also removes other site data). Local draft is retained on sign-out for the same account.
- GPS quality filters, segmented route drawing, active duration, pace, GPS segment max speed, approximate elevation gain when samples exist, complete kilometre split interpolation, records from GPS/GPX source labels. GPS statistics are not independently verified. Route vector is not a street-map basemap. No calorie or heart-rate value is invented. No moving-time auto-pause algorithm yet. Route cap 4000 points or ~185k JSON characters; save then start a new activity when full. GPS active duration can include wait for fixes; splits use recorded intervals. A normal accepted GPS point may be omitted after long gaps or under noise threshold; test against real device.
- Existing step tracker remains foreground/screen-bound with improved pause accounting. GPX import requires strictly increasing timestamps, bounded route size; segments preserved; GPX elevation not imported. Manual swimming remains available. No automatic deduplication of imported files.
- Coach starter uses goal, experience, time, food preference, equipment and suitability selection for general wellness templates. No external AI or personal data transfer. No medical nutrition prescription, fixed calorie deficit, or allergy-specific diet. Medical restrictions are blocked from automated plan; individual guidance required. WHO general activity guidance https://www.who.int/initiatives/behealthy/physical-activity and general healthy diet guidance https://www.who.int/news-room/fact-sheets/detail/healthy-diet. Plan generation does not yet use recorded activity, body measurements or nutrition history. Scheduling opens the existing training editor; confirm correct date.

## Three Health batches (five sets each)

1. Health Hub; live GPS recording; route/pace/splits; activity history and personal records; step/GPX. Early coach preview included.
2. NOVA Quest with recovery-aware progression; Motion camera rep/form detection; Workout Studio; Training Planner; personalized workout coach (activity and recovery context, user preferences; no external AI required for templates).
3. Nutrition and diet planning; hydration and reminders; sleep and recovery; body measurements; analytics and device integration readiness. Health data sources/estimates must be labelled honestly. Background native work follows at mobile release. Real-device acceptance testing required for GPS, motion and camera; no claim of Strava-identical measurements.

## Deployment acceptance

Start recording in Health, switch to Learn and Life OS, check global indicator and return without restarting. Pause and resume, verify no connecting line across pause. Test network loss with page open, retry save after connection restored, reload and recover draft, check account isolation and sign-out stopping GPS. Compare with an independent GPS app outdoors. Check GPX round trip, steps and coach preference filters. PostgreSQL, Android/iOS sensors and actual browser UI remain unverified locally.
