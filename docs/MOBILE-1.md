# Mobile 1: native Life OS candidate

Based on Main 1 commit d8e9452e9e20fda683c8737764475964f142920a. Backend version 1.0.0-mobile.1. New app at apps/life-os-mobile, independently installed dependencies; root Render build commands unchanged. See its README for Expo setup, APK build, limitations and acceptance. Existing cookie sessions remain compatible. Mobile endpoint issues a random bearer token via HTTPS, stores its digest in the same session table, and supports expiry/revocation. No native session token is returned by web login. The mobile auth endpoints are subject to existing IP auth rate limits and reject browser Origin/cookie headers. No new env vars or schema migration required. Existing registration policy unchanged.

Keep existing Render production and Neon. No beta infrastructure changes. Deploy backend, verify /health, build APK, validate with dedicated test account before distributing. No compiled artifact included. Do not publish signing keys or tokens.
