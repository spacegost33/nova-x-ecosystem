# Store 1 — 1.0.0-store.1

Based on Connect 1. Store now precedes Meet in the development sequence. One original NOVA-X storefront inspired by Flipkart and Gumroad; no copied assets. Retains all previous products and registration settings.

## Included
- Unified active Digital, Physical and Dropshipping listings, category and type filters, search, price and rating sorts, free-download filter, original text-based product covers, product details dialog.
- Persistent wishlist and cart with catalog total, unavailable items and per-item free digital checkout. No cart payment or quantity management yet.
- Seller metadata editing (title, description, category, price, reported stock, publish status). Digital file and product type remain immutable to preserve existing entitlements. Cloud deletion and publishing serialize against the seller account lock.
- Order filtering, buyer-only direct download link, sales and listing summary. Existing Cloud access controls still apply; unpublishing does not revoke previously acquired files.
- One editable rating and review per recorded free-download buyer; public display contains no reviewer account identifier. Reviews are available on active listings (or to listing owner); moderation/reporting and review editing on unpublished listings remain pending.
- Existing supplier and sourcing records with estimated cost and margin in paise. Stock is seller-reported, not verified; no shipment, inventory reservation or money movement.

## Deployment
Existing Render and Neon; additive migration creates nx2_store_reviews and adds category, stock and updated columns to nx2_listings. Existing data retained. Back up before deploying. No new dependencies or environment variables. Registration unchanged. Health endpoint 1.0.0-store.1.

## Limitations and acceptance tests
Paid checkout, seller payouts, physical order creation, fulfillment, POD/dropshipping APIs, product images, variants, refunds, review moderation and production security review pending. Catalog/order fetches retain existing 500-row limit; review fetch limit 100. Free digital files retain Cloud's 1 MiB/file and 10 MiB/account limits. PostgreSQL integration skipped; real browser and Android layout not tested. Test seller listing creation, category filters, edit/unpublish, cart/wishlist persistence, free download as a second account, review eligibility and protected file access. Do not use for live commerce until provider integration and acceptance tests are complete.

Next product: NOVA Meet. Final product-by-product visual inspection remains scheduled after pending product refinement.
