# NOVA-X Learn 1 — Classroom and course discovery

Release: `1.0.0-learn.1`. Based on the Alpha.6 Life OS package. Commit message: `Learn 1: learning hub, course explorer, my learning and classroom`.

## Four features
- Learning Hub: optional learner preferences, recommendations by interest/category/language, course and focus summaries, upcoming exams. Preferences are private records, not registration requirements; the existing 18+ account policy is unchanged.
- Course Explorer: five starter entries, fourteen video lessons total, subject/provider/level/language filters. Each entry opens an in-app classroom. This is a curated catalog, not live internet-wide search.
- My Learning: saved, in-progress, completed views, manual course records retained, study-task creation, lesson completion and certificate reference. Users may add their own HTTPS YouTube video or playlist links (one `title | URL` per line). Only supported origins are accepted. When converting an older manual course into a structured checklist, manual counts are replaced by the checked lesson count; existing matching catalog courses map earlier recorded counts to the first N lectures.
- Classroom: YouTube iframe API loaded on user action, previous/next, fullscreen through provider player, manual lesson completion, device-local individual-video bookmarks, explicit account-synced last-lesson playback checkpoint. Playlists count as one entry and use YouTube's playlist controls; individual video positions are not tracked within a playlist. Provider exercises and certificates remain separate. The player can show branding, cookies, and ads; blocked/private/region-restricted videos cannot be played. No scraping, proxying or copying video files. Do not add content without permission to embed it, and review publisher terms before monetizing.

## Starter catalog sources
- CS50P 10 lectures: https://cs50.harvard.edu/python/ (official week pages `/weeks/0/` through `/weeks/9/` reference the videos). Lecture completion does not represent official course certification.
- Learn HTML & CSS: https://www.youtube.com/watch?v=a_iQb1lnAEQ (freeCodeCamp/Scrimba).
- Git & GitHub: https://www.youtube.com/watch?v=mAFoROnOfHs (freeCodeCamp).
- Algebra foundations single lesson: https://www.youtube.com/watch?v=vDqOoI-4Z6M (Khan Academy).
- MIT 6.006 Fall 2011 single introductory lecture: https://www.youtube.com/watch?v=HtSuA80QTyo; https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-fall-2011/video_galleries/lecture-videos/.

NPTEL/SWAYAM expansion is deferred until a larger source catalog is verified; users may add supported authorized URLs now. English-only initial curated catalog. No API key or new dependency. Existing exam, practice, assignments, roadmaps and resources screens retained, not yet refined.

## Deployment
Back up Neon. Confirm working tree is clean and review upstream changes. Extract the complete ZIP into a new folder, copy its NOVA-X contents over the existing Git checkout without overwriting `.git` or `.env`, review `git status`/`git diff --stat`, then `git add .`, `git commit -m "Learn 1: learning hub, course explorer, my learning and classroom"`, `git push origin main`. Keep existing Render service, Neon database, build/start commands, environment variables. `/health` should report `1.0.0-learn.1`. Schema definitions use existing owner-scoped JSON records; no SQL migration required. Security policy permits only the YouTube iframe origin and necessary YouTube script hosts; no arbitrary embeds. Referrer policy now sends origin only on HTTPS cross-origin requests for YouTube client identification.

## Acceptance checks on Android
1. Open NOVA Learn, edit learning preferences, reload and verify persisted details.
2. Search Python, tap Start class, Play class, then use provider play/fullscreen controls.
3. Watch a short portion; save playback position; navigate away and return. Check resume and next/previous lessons. Mark complete, reload, verify progress; mark incomplete.
4. Add a personal public embeddable YouTube video or playlist; reject a non-YouTube URL. Try a video with embedding disabled and verify graceful error rather than automatic redirect.
5. Plan study, confirm task in Life OS. Existing exam center and older course records remain accessible.

Local tests: 53 passed, 0 failed, 1 PostgreSQL integration skipped; 74 JS syntax checks and 84 screen-construction checks. These are model/HTTP/DOM construction tests, not live video playback, device layout or production tests. Actual external stream availability/embedding and Android UI need deployment testing. No automatic deployment was performed.
