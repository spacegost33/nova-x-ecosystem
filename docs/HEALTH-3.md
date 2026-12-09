# Health 3 — wellness and reporting

Version 1.0.0-health.3; based on Health 2. Existing theme and navigation remain. No new dependency, environment variable, external AI key or SQL migration. The new collections are stored in the existing owner-scoped JSON records table. Existing nutrition, water, sleep and measurements remain in place; optional fields default when edited.

## Five feature sets
- Nutrition: daily food and macros, optional user-defined goals, saved user-entered label templates with per-serving scaling, manual meal records, seven-day meal examples for vegetarian, vegan, egg-inclusive and mixed diets with general fitness/endurance/strength preferences; save, edit, export text plans. The templates are general examples, not a calorie prescription, food composition database, allergy-safe recommendation or a conversational AI. Users with declared restrictions are blocked from generated plans. Food label source: https://www.fda.gov/food/nutrition-facts-label/serving-size-nutrition-facts-label
- Hydration: 150/250/500 ml quick log and custom portions, daily totals, dated optional personal goals and goal history, daily reminder via Life OS. Water needs vary; no forced intake or dehydration detection. https://www.cdc.gov/healthy-weight-growth/water-and-healthier-drinks/
- Sleep: daily self-reported total hours, quality, energy, notes, optional target and bedtime reminder. Latest updated record per day is used instead of adding overlapping sleep entries. Poor quality, low energy or short sleep informs the existing coach. Not a diagnosis or wearable sleep stage measurement. https://www.cdc.gov/sleep/about/
- Body: optional weight, height, waist, hip and chest; at least one nonzero value required. Latest measurement and last 30 entries, change; no automatic body fat or medical score. Zero is an unlogged field.
- Health analytics: 7/30/90 day or custom 366-day range; recorded distance, activity duration, steps, workout counts, logged calorie/water/sleep averages, days logged, hydration goal adherence, daily table, bar display for activity minutes and private CSV report. Last 31 days displayed, all selected days exported. Sensor-only walking distance and duration are excluded from activity aggregates to reduce overlap. Separate logs can still overlap; do not assume steps or imported sessions are deduplicated. Blank nutrition/water/sleep values mean unlogged, not zero. No wearable connection or device-verified records yet.

## Mobile release requirements retained
GPS service stays independent of screen navigation. Screen-off/background recording requires native Android location foreground service and iOS background location, local durable storage, permissions, battery handling and consent. Health Connect and HealthKit adapters must be implemented in the native app, with granular consent, source identifiers, deduplication and disconnect. https://developer.android.com/health-and-fitness/health-connect

## Verification and limitations
108 JS files checked, 114 tests passed, 0 failed, 1 optional PostgreSQL test skipped (115 total). Fake DOM construction and simulated GPS/camera logic are not real phone tests. Render deployment not performed. Real camera/sensor accuracy, notification delivery, browser appearance, and production Postgres are pending. No live calorie burn estimate, street-map basemap, automatic moving time, automatic food recognition, live food database, background steps, wearable heart-rate/VO2/sleep/swimming telemetry, or native background GPS. Existing browser storage and route-size limits still apply. Quick water or meal records are manual additions; avoid logging the same portion twice. Personal targets are user-supplied and not medically validated. Health data exports are private; users choose where to store them. Existing record quota applies.

## Acceptance checklist
1. Start GPS then navigate to Learn and back; confirm active indicator, stop and save.
2. Save food label, record 1.5 servings, compare with label; generate seven-day plan, verify dietary preference and save.
3. Log 250 ml and 150 ml, check 400 ml total and goal, set a Life OS reminder.
4. Log sleep, change quality and check recovery context; log weight and waist independently.
5. Open health analytics, select dates, compare CSV with source records, verify private account isolation.
6. Verify device screen does not claim Health Connect/HealthKit connections or background native tracking.
