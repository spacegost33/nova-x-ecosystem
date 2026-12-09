# Cloud 1 — functional file workspace

Version `1.0.0-cloud.1`, based on Unified 1. The existing NOVA-X design tokens, product navigation, account configuration and all other products remain intact. Google Drive is a functional reference, not a source of copied branding or code.

## Five feature sets
1. Cloud Hub and responsive file workspace: list/grid, search, file-type filters, sorting, file-type SVG icons and disclosure actions.
2. Nested organization: breadcrumbs, folder rename/move/star, cycle prevention, owner-only destination checks, file copy, empty-folder deletion.
3. Batch file management: select up to 100 visible owned files; move, star/unstar, archive/restore in a single DB transaction. Upload batches are individually committed, not atomic, and partial progress is reported.
4. File information, preview and recent access: details, owner/recipient distinction, creation/modification times; safe image/text and supported audio/video preview. PDF, office and other unsupported files download only. Recent files reflect authenticated content requests after upgrade, not pre-existing historical opens. Opening a preview counts as access, even when the format cannot be rendered. Per-user history is included in account metadata export.
5. Storage and sharing: owned-byte quota, largest-file sorting, archived-byte count, existing account email sharing/revocation and protection of files already attached to Store listings from ordinary deletion. Existing order access cannot be revoked through the normal revoke endpoint. This is not a comprehensive marketplace entitlement or security audit.

## Storage and safety
- Limits remain 1 MiB per file, 10 MiB of owned file bytes per account, 500 folders per account. Copies count against quota; shares do not. Files use the existing base64 database storage model. Larger uploads require object storage and a separate rollout.
- Archive is not Trash: archived files remain accessible to existing attachments and share recipients. No folder-wide sharing, public links, true trash lifecycle, collaborative editing, PDF/office inline viewer, full-text indexing, or resumable upload protocol yet.
- Existing email-based sharing remains in place; verify the recipient email independently. No external email delivery is needed to share with an existing account. No new registration or Gmail changes are included.
- Permanent deletion of ordinary files can break attachments; the UI warns users. Store-linked files are blocked from ordinary deletion. An already downloaded copy cannot be revoked.
- Additive migrations: nullable `updated` on files/folders, `starred` on folders, new `nx2_file_access` table with account and file foreign keys and per-user access timestamps. Back up Neon first. No new environment variables or dependencies.

## Local verification
`npm run build` and `npm test` (Node 22.16.0). SQLite integration and lightweight DOM construction tests only; PostgreSQL test skipped because a test database was not configured. Actual browser previews, mobile layout, permissions and live deployment are unverified. See LOCAL-TEST-RESULTS.txt.

## Deploy and acceptance
Use the full ZIP over the clean existing repository. Review git diff, commit and push. Existing Render commands are unchanged. Check `/health` for `1.0.0-cloud.1`. On a phone, create parent/child folders, upload a small image/text file, copy/move/star it, open it, confirm Recent files, archive/restore it, check storage, and test sharing with a second trusted existing account. Do not upload sensitive documents during alpha testing.
