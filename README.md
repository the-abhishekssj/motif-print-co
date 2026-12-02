# Motif Print Co. — Showcase & Studio Dashboard

A minimalist, monochromatic light-theme showcase website, daylight 3D preview engine, and private Studio CMS built for **Motif Print Co.**

## What's Included

- **Editorial Storefront (`/`):** Warm gallery alabaster & ink typography with airy collection cards, category filters, and direct WhatsApp, Phone, and Studio Walk-In links.
- **Interactive 3D Object Previews (`/products/[slug]` & 3D Craft Lab):** Rotate and zoom real-time 3D models for:
  - Ceramic Mugs (360° photo wrap)
  - Frosted / Clear Mason Jar Mugs
  - Insulated Print Flasks / Bottles
  - Archival Framed Prints & Textured Canvases (+ **View in Room** wall-scale mode)
  - Heavyweight Canvas Tote Bags
  - Gallery Heavyweight T-Shirts
  - Optical Sublimation Acrylic Keychains
  - Includes a zero-cost **"Try Your Own Photo"** button that previews visitor photos right in their browser.
- **Private Studio Dashboard (`/admin`):**
  - **Product Analytics:** Live visit counts, average visitor linger time, total dwell duration, and WhatsApp/Call/Quote click tracking per item.
  - **Catalog Manager:** Add, edit, hide, or delete products, paste Unsplash placeholder URLs, or upload local artwork files.
  - **Inquiry Inbox:** View and triage customer quote requests.
  - **Studio Details:** Update phone, WhatsApp number, studio address, hours, and Google Maps link without touching code.

---

## Quick Start (Local Instant Mode — $0 Setup)

1. Install dependencies (already installed if you are in the project workspace):
   ```bash
   pnpm install
   ```
2. Start the website:
   ```bash
   npm run dev
   ```
3. Open [http://localhost:3000](http://localhost:3000) in your browser.
4. Open your private Studio Dashboard at [http://localhost:3000/admin](http://localhost:3000/admin):
   - Default local passcode: **`motif-studio-2026`** (change it anytime by setting `ADMIN_PASSCODE` in `.env.local`).

---

## Going Live Online for Free ($0/month Supabase Setup)

Local Instant Mode saves edits and analytics to `data/motif-db.json` and `public/uploads/`. When you deploy online (for example on Vercel), connect a free Supabase project so data persists in the cloud:

1. Create a free project at [supabase.com](https://supabase.com).
2. In your Supabase project, open **SQL Editor** and paste & run the contents of [`supabase/schema.sql`](./supabase/schema.sql).
3. Copy `.env.example` to `.env.local` (or set Environment Variables in your host) and paste:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `ADMIN_PASSCODE` (pick your own secret passcode)
   - `ADMIN_SESSION_SECRET` (any long random string)
4. Restart the app—it switches from Local Mode to Supabase Cloud Mode automatically.
