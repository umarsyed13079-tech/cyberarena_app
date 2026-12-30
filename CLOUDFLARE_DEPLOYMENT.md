# CyberArena — Cloudflare Pages Deployment Guide

This guide covers deploying **CyberArena** (Vite + React 19 + TypeScript + Tailwind CSS v4 + Supabase) to **Cloudflare Pages** with GitHub integration, public frontend environment variables, SPA route fallbacks, security headers, custom domains, and optional backend expansion.

---

## 1. Project Audit Summary (Current State)

| Area | Status | Notes |
| --- | --- | --- |
| **Framework** | Vite 8 + React 19 + TypeScript 7 + Tailwind CSS v4 | Static SPA output to `dist/` |
| **Supabase Auth & DB** | Wired in `src/utils/supabase.ts` & `src/utils/cloudProgress.ts` | Requires `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` at build time |
| **Fallback Behavior** | No silent local-auth fallback | If Supabase env vars are missing, cloud login/signup/reset are explicitly disabled with a clear config warning; **Demo Cadet** stays available as a clearly labeled local preview |
| **Backend / API Routes** | Not required for core auth/progress | Supabase handles Auth & RLS-protected PostgreSQL directly; future `/functions/api/*` routes can handle Gemini AI Mentor or admin deletion |
| **AI Mentor / Gemini API** | Not wired in `src/` yet | `GEMINI_API_KEY` must remain server-only when added |
| **Legacy Vercel / Worker Config** | Removed | Uses Cloudflare Pages-native `public/_redirects` and `public/_headers` only (no `wrangler.toml` or Worker deploy scripts) |
| **Performance** | Optimized | Route-level `React.lazy()` code splitting, vendor chunking (`vendor-react`, `vendor-three`, `vendor-icons`), `loading="lazy"` + `decoding="async"` on images |

---

## 2. Cloudflare Configuration Files Included

These files are automatically copied into `dist/` by Vite (or read directly by Cloudflare Pages):

1. **`public/_redirects`** — Minimal SPA fallback routing (`/* /index.html 200`). Static files (`/assets/*`, `/src/assets/*`, `/robots.txt`, `/sitemap.xml`) and Pages Functions (`/api/*`) are served automatically before this rule runs (no self-referencing rules).
2. **`public/_headers`** — Security headers (`Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy`, `Permissions-Policy`) plus immutable caching for hashed JS/CSS chunks and revalidation for `index.html`.
3. **`vite.config.ts`** — Keeps the `copy-unbundled-src-assets` plugin intact so `/src/assets/images/...` artwork resolves reliably in production, and splits vendor bundles cleanly.
4. **No `wrangler.toml` needed** — Keeping `wrangler.toml` out of the repo ensures Cloudflare treats this strictly as a Git-connected static **Pages** project (`*.pages.dev`) rather than a **Workers** project (`*.workers.dev`), and keeps all dashboard build and environment variable settings unlocked.

---

## 3. Environment Variables & Secrets Placement (Cloudflare Pages)

Configure variables in **Cloudflare Dashboard → Workers & Pages → `cyberarena-app` → Settings → Variables and Secrets**.

### Required Public Frontend Variables (Build-Time)
Add **both** variables to **Production** and **Preview** environments so Vite embeds them into the compiled frontend bundle during `npm run build`:

| Variable | Type in Cloudflare | Required? | Exposed to Browser? | Purpose |
| --- | --- | --- | --- | --- |
| `VITE_SUPABASE_URL` | Plain variable | **Yes** (for cloud auth & progress) | Yes (public project URL) | Your Supabase project URL (`https://your-project-ref.supabase.co`) |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Plain variable | **Yes** (for cloud auth & progress) | Yes (public RLS-safe key only) | Your Supabase publishable client key from **Supabase Dashboard → Project Settings → API** |

> **Important:** Vite inlines `VITE_*` variables at **build time**. Anytime you add or change `VITE_SUPABASE_URL` or `VITE_SUPABASE_PUBLISHABLE_KEY`, trigger a **redeploy** in Cloudflare Pages.

### Server-Only Variables & Secrets (NEVER Prefix with `VITE_`)
Do **NOT** expose these to the Vite frontend build. Configure them **only** when adding server-side **Cloudflare Pages Functions** (`/functions/api/*.ts`), where they are accessed via `context.env`:

| Variable | Type in Cloudflare | Exposed to Browser? | Purpose |
| --- | --- | --- | --- |
| `GEMINI_API_KEY` | Encrypted **Secret** | **NEVER** | Server-side AI mentor API route only |
| `APP_URL` | Plain variable (`https://your-domain.com`) | Server-side only | Canonical server origin for backend routes |
| `SUPABASE_SERVICE_ROLE_KEY` | Encrypted **Secret** | **NEVER** | Server-only admin tasks (e.g., deleting Auth users). Never place in frontend code or `VITE_*` vars |

---

## 4. Supabase Auth Setup Requirements

Before testing live login and cloud persistence:
1. Run `supabase/migrations/20261229_auth_profile_trigger_fix.sql` in **Supabase Dashboard → SQL Editor**.
2. In **Supabase Dashboard → Authentication → URL Configuration**, add:
   - Your production custom domain (`https://your-domain.com` and `https://your-domain.com/login`)
   - Your Cloudflare Pages URL (`https://*.pages.dev` and `https://your-project.pages.dev/login`)
   - Local dev URL if testing locally (`http://localhost:3000/login`)

---

## 5. Push CyberArena to GitHub

1. Confirm `.env`, `node_modules`, and `dist` are ignored by `.gitignore`.
2. Never commit real keys to `.env.example` or source files.
3. Commit and push:
   ```bash
   git add .
   git commit -m "Standardize Supabase env config and Cloudflare Pages docs"
   git push -u origin main
   ```

---

## 6. Connect GitHub & Configure Cloudflare Pages

1. Sign in to the [Cloudflare Dashboard](https://dash.cloudflare.com/).
2. Navigate to **Workers & Pages → Create**.
3. Select the **Pages** tab (**NOT** Workers!) → **Import an existing Git repository** (**Connect to Git**).
4. Authorize GitHub and select **`umarsyed13079-tech/cyberarena_app`**.
5. Use these **exact build settings**:
   - **Project name:** `cyberarena-app` *(if Cloudflare says the name conflicts with your existing Worker, delete the old Worker or pick e.g. `cyberarena-pages`)*
   - **Production branch:** `main`
   - **Framework preset:** `Vite`
   - **Build command:** `bun run build` (or `npm run build`)
   - **Build output directory:** `dist`
   - **Root directory:** `/` (leave default)
   - **Deploy command:** *(None — Git-connected Cloudflare Pages deploys `dist/` automatically; never run `npx wrangler deploy` or `bun run deploy:pages`.)*
   - **Node.js version:** Add build env var `NODE_VERSION` = `22` (or `20`) if Cloudflare defaults to an older runtime.
   - **Package manager / lockfile note:** This repository includes `bun.lock` (and no `package-lock.json`). Cloudflare Pages automatically detects `bun.lock` and runs `bun install`; if you override the install command, use `npm install` (not `npm ci`, which requires `package-lock.json`).
6. Expand **Environment variables (advanced)** (or go to **Settings → Environment variables** after creation) and add **`VITE_SUPABASE_URL`** and **`VITE_SUPABASE_PUBLISHABLE_KEY`** for **both Production and Preview**.
   - Note: Variables saved on the old **Workers** project (`*.workers.dev`) do **not** transfer automatically to the new **Pages** project.
7. Click **Save and Deploy**. Your site will deploy to `https://<project>.pages.dev` (not `*.workers.dev`).

> **Why the old deployment failed:**
> A `*.workers.dev` URL plus the message *"Variables cannot be added to a Worker that only has static assets."* confirms the existing `cyberarena-app` resource was created as a **Cloudflare Workers** project instead of a **Cloudflare Pages** project. Creating a standard Git-connected **Pages** project fixes both issues without changing CyberArena's Vite SPA architecture.

---

## 7. Connect a Custom Domain & HTTPS

1. Open **Workers & Pages → `cyberarena-app` → Custom domains → Set up a custom domain**.
2. Enter your domain (e.g., `cyberarena.example.com` or root `example.com`).
3. Cloudflare automatically configures DNS (when hosted on Cloudflare nameservers) and issues a free **Universal SSL/TLS certificate**.
4. Verify **Always Use HTTPS** is enabled under **SSL/TLS → Edge Certificates**.
5. Add the new custom domain to **Supabase Auth → URL Configuration → Redirect URLs**.

---

## 8. Post-Deploy Verification Checklist

After deploying with `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` set:

- [ ] Homepage (`/`) loads with clean console (no missing Supabase env var warnings).
- [ ] Hard-refresh nested routes directly (no 404s):
  - `/learn`, `/learn/paths`, `/rooms`, `/academy`, `/ctf`, `/practice`, `/courses`, `/community`, `/skills`, `/guides`, `/pricing`, `/profile`, `/dashboard`, `/login`, `/admin/analytics`
- [ ] Confirm `/robots.txt` and `/sitemap.xml` return HTTP `200`.
- [ ] Confirm security headers appear in DevTools Network tab (`Strict-Transport-Security`, `X-Content-Type-Options`, `X-Frame-Options`).
- [ ] Register a real test user, confirm email (if enabled), verify a row appears in `public.profiles`.
- [ ] Complete a lesson, lab, CTF, room, academy lab, and daily challenge; refresh and sign in again to verify rows persist in `public.user_progress`.
- [ ] Confirm `VITE_SUPABASE_PUBLISHABLE_KEY` is the only Supabase key in the built JS bundle and that `SUPABASE_SERVICE_ROLE_KEY`, `GEMINI_API_KEY`, and `APP_URL` are completely absent from `dist/`.
