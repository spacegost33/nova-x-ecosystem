# Downloads 1 — website distribution

Prerequisite: download the existing signed APK from Expo build 35fc0759-d88b-4fe3-8587-73f0f2d24130, test it on Android, then publish a public GitHub Release in spacegost33/nova-x-ecosystem. Do not publish the signing key or credentials.

- Tag: `life-os-android-v0.1.0` (target the commit used for the APK if known)
- Release title: `NOVA-X Life OS Android v0.1.0`
- Asset filename: `NOVA-X-Life-OS-0.1.0.apk`
- Direct URL: https://github.com/spacegost33/nova-x-ecosystem/releases/download/life-os-android-v0.1.0/NOVA-X-Life-OS-0.1.0.apk

Publish the release (not a draft) before deploying this patch. Verify the download in an incognito browser. The APK itself is not included in this update. The source intentionally pins a versioned tag instead of using a global latest-release link, because Health and Life OS will have independent releases.

Apply this ZIP over the existing repository on main. It changes only website files, documentation and a focused test; it does not replace app.json, EAS settings, lockfiles, database or backend. The backend health version remains 1.0.0-mobile.1. Preserve local Expo project linking changes separately; do not accidentally discard them.

Life OS offers Download Android APK and Install PWA on landing, sign-in and workspace pages. Other products offer one Android APK action only; unreleased products are disabled. The PWA action uses the existing browser installation handler (or installation instructions for Safari/iOS). To release another native app, add its own tag, asset and version to androidReleases in web/core/app-downloads.js after publishing its APK. This does not mark the app as connected to an account.

Checks: `node --test tests/app-downloads.test.mjs` and `npm run build`. Real browser, actual release download and Android installation must be verified after publication. No new backend deployment configuration is necessary.
