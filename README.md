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
- **Private Studio Dashboard (`/admin`, unlisted from public navigation):**
  - **Real Authentication:** Protected via Supabase Auth (`ADMIN_ALLOWED_EMAILS`) or salted `scrypt` credentials in `.env.local`, signed `HttpOnly` `SameSite=Strict` cookies, and brute-force rate limiting. Zero hardcoded/default passwords exist.
  - **Product Analytics:** Live visit counts, average visitor linger time, total dwell duration, and WhatsApp/Call/Quote click tracking per item.
  - **Catalog Manager:** Add, edit, hide, or delete products, paste Unsplash placeholder URLs, or upload local artwork files.
  - **Inquiry Inbox:** View and triage customer quote requests.
  - **Studio Details:** Update phone, WhatsApp number, Instagram handle, address, hours, and Google Maps link without touching code.

---

## Quick Start & Admin Authentication Setup

1. Install dependencies:
   ```bash
   pnpm install
   ```
2. **Set up your private Studio Admin account** (pick one option):
   - **Local Mode (No cloud account needed yet):**
     Run the setup helper to save your own email and salted password hash into `.env.local` (ignored by Git):
     ```bash
     node scripts/create-admin.mjs
     ```
   - **Supabase Cloud Mode ($0/month live hosting):**
     1. Create a free project at [supabase.com](https://supabase.com).
     2. Run [`supabase/schema.sql`](./supabase/schema.sql) in the Supabase SQL Editor.
     3. Create your admin user under **Authentication → Users**.
     4. Copy `.env.example` to `.env.local` and fill in `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `ADMIN_ALLOWED_EMAILS`, and a random 32+ char `ADMIN_SESSION_SECRET`.
3. Start the server:
   ```bash
   npm run dev
   ```
4. Open [http://localhost:3000](http://localhost:3000) for the storefront, and navigate directly to `/admin` to sign in to your Studio Dashboard.
