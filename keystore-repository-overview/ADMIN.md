# KLINK admin

Open `/admin` (also linked from the footer). The first visit creates the owner password; use at least 10 characters. If `ADMIN_SETUP_KEY` is set on the server, you must also enter it, so set it before going public. The owner session is an HTTP-only cookie and expires after 14 days. There is one owner; setup cannot overwrite an existing password.

## Features

- Overview: real revenue, order count, stock totals and low-stock alerts.
- Products: add, edit, hide/show; upload up to 8 PNG/JPG/WebP photos (4 MB each) and one MP4/WebM/MOV video (20 MB stored in the database, 50 MB with Cloudinary). Uploading a new main photo keeps the old one in the gallery. The first photo is the main image. Hidden products retain order records. Stock edits are logged.
- Product detail pages: gallery thumbnails, swipe/keyboard navigation, fullscreen lightbox, video playback, stock, delivery details and related products.
- Orders: searchable history, customer details, status updates, delivery tracking, and CSV export. Cancelling returns stock. Reopening checks available stock first.
- Sales: online orders plus manually recorded cash/market/Instagram sales. Revenue excludes shipping and cancelled orders. Collected means delivered COD orders plus manual paid sales. Dates are UTC.
- Storage: download a full JSON backup of records and database photos. CSV inventory/order exports are also available.

## Free storage

The preview includes PostgreSQL. Uploaded photos and videos are stored as bytes in PostgreSQL when Cloudinary is not configured, so the app works without third-party credentials.

For cloud images, use Cloudinary's free tier (25 monthly credits; no card required). Add the environment variables shown in `.env.example` (see also `README.md` for the full setup checklist): `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY` and `CLOUDINARY_API_SECRET`, or `CLOUDINARY_URL`. The API secret stays on the server. New images are uploaded to `klink/products`. Existing images are not migrated or deleted, so historic order images stay intact. The Free plan has quotas; monitor usage in Cloudinary.

For a hosted database, Neon or Supabase have free PostgreSQL tiers. Set `DATABASE_URL`, run `npx drizzle-kit push` (it reads `DATABASE_URL` via `drizzle.config.ts`) to apply the schema, and restart. Changing DATABASE_URL does not migrate data: download a backup before switching and import records into your new database. The sandbox database is for preview; for a live store, use a persistent hosted database and regular backups.

## Data model

`products`, `orders`, `order_items`, `images`, `owner`, `sessions` are existing tables. `stock_movements` records all stock changes and `manual_sales` records paid offline sales. Checkout and stock changes use transactions and row locks to avoid overselling.

No payment gateway is connected. The existing checkout is cash on delivery. No email provider is connected. The owner checks new orders in `/admin`.
