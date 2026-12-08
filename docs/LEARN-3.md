# Learn 3 — Final NOVA Learn feature refinement

Version: `1.0.0-learn.3`. Baseline: complete `NOVA-X-Learn-2.zip`.

## Changes
- Ten distinct local SVG icons for all visible NOVA Learn navigation cards, including Learning Hub. Legacy flash/mock routes remain hidden. Other product navigation is unchanged.
- Resource Library: search, type/subject filters, tags, favorites, edit/trash, owner-accessible Cloud attachment downloads, and opening supported YouTube resources in NOVA Classroom by saving a course if needed. Unsupported video resources are labeled rather than redirected. Books and non-video website references may open externally. Cloud quotas remain unchanged.
- Learning Analytics: 7/30/90-day and custom date ranges (up to 366 days); productive focus linked to tasks in the NOVA Learn project, daily targets, practice duration, weighted practice and MCQ-only accuracy, subject question mastery, course/assignment/path snapshot, and CSV export. No video watch-time inference, no official certification or exam prediction. Snapshot data is current; historical calculations reflect current stored records and targets.
- Catalog: ten entries, 21 video lesson entries. Added two CS50x introductory lectures, one NPTEL Operating System lecture, one Khan Academy India probability lesson, two Khan Academy India physics lessons, and one MIT physics-history lecture. These are selected classes, not full courses. Existing five catalog entries retained.
- Learning Hub: analytics shortcut and improved completed-course empty state.

## New catalog references
- https://cs50.harvard.edu/x/weeks/0/ — YouTube UuIEbpQms8o
- https://cs50.harvard.edu/x/weeks/1/ — YouTube SlqjA04_dpk
- https://www.youtube.com/watch?v=lmlLdGMrdGU — NPTEL IIT Bombay
- https://www.youtube.com/watch?v=dTQT4NFQOl4 — Khan Academy India
- https://www.youtube.com/watch?v=NLbeR8Rbqa0 — Khan Academy India
- https://www.youtube.com/watch?v=xNVK6uiwOic — Khan Academy India
- https://www.youtube.com/watch?v=PbITFIGLciI — MIT OpenCourseWare

No videos are copied or rehosted; only provider embeds are used. Source availability and permission to embed may change. Review provider terms and applicable content licenses before commercial release. Actual third-party video playback was not verified in this environment. No API keys or additional packages required.

## Deployment
Use the existing Git clone, Render service and Neon database. Back up the database and verify clean Git state; compare any changes made independently of Learn 2 before applying. Copy the contents of the new `NOVA-X/` folder over the existing project while preserving `.git` and `.env`. Commit `Learn 3: resource library, analytics, course expansion and feature icons`, push main, then check `/health` for `1.0.0-learn.3`. No new SQL tables or columns; tags and favorites are optional fields in existing JSON records. Existing resource records are retained.

## Acceptance
- All ten tool cards have separate icons in light and dark modes.
- Add/edit/favorite a resource; test filters and a permitted video resource in Classroom. Verify attachment download as owner and denial as another account.
- Log a study focus session linked to a NOVA Learn task, record practice, check analytics and export CSV.
- Test actual playback, fullscreen, lesson selection and persistence on Android for new and existing catalog entries.
- Check old Life OS, auth and other product functionality after deploy.

Local verification: 81 JavaScript files checked, 65 passing tests, 0 failures, 1 optional PostgreSQL test skipped. 86 registered screens constructed using fake DOM; not real-browser or device testing. Render deployment, live Neon and provider playback have not been verified.
