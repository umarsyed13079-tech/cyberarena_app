# Publishing CyberArena for Free on Vercel

This guide walks you through deploying **CyberArena** (Vite + React 19 + TypeScript + Tailwind CSS v4) for **$0/month** on **Vercel's Hobby (Free) tier** with automatic deployments from **GitHub**.

---

## 1. Prerequisites

- A free **GitHub** account ([github.com](https://github.com)).
- A free **Vercel** account ([vercel.com](https://vercel.com)) — choose **Continue with GitHub** so integration is automatic.
- *(Optional, for local checks)* **Node.js 20+** and **Git** installed on your computer.

---

## 2. How CyberArena Is Built

CyberArena builds to a fast static SPA (`dist/`) with client-side routing and browser `localStorage` persistence:

| Setting | Value |
| --- | --- |
| **Framework Preset** | `Vite` |
| **Root Directory** | `./` (repository root) |
| **Install Command** | `npm install` |
| **Build Command** | `npm run build` |
| **Output Directory** | `dist` |
| **Node.js Version** | `20.x` (recommended) |

A ready-to-use **`vercel.json`** is already included at the project root. It configures:
- Exact Vite install/build/output settings.
- **SPA rewrites** to `/index.html` so refreshing deep links (`/academy`, `/rooms`, `/learn`, `/ctf`, `/dashboard`, `/login`, `/courses/...`) never returns a `404`.
- Exclusion rules for `/assets/` and `/src/assets/` so production images copied by `vite.config.ts` resolve correctly.
- Baseline security headers (`X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`).
- Immutable cache headers for static image assets.

---

## 3. Step-by-Step: Push CyberArena to GitHub

### Option A — Directly from AI Studio (Fastest)
1. Click the **GitHub** sync button in the AI Studio toolbar.
2. Authorize GitHub and choose to create a **new repository** (e.g., `cyberarena`) — public or private both work with Vercel's free plan.
3. Wait for the initial push to finish. Verify that `package.json`, `vite.config.ts`, `vercel.json`, `index.html`, and `src/` appear in your GitHub repo.

### Option B — Upload / Push from Your Computer
If you downloaded the project archive instead:

```bash
# 1. Unzip and enter the project folder
cd cyberarena

# 2. Initialize Git and commit your files
git init
git add .
git commit -m "Initial CyberArena commit"

# 3. Create an empty repository on github.com, then link and push
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/cyberarena.git
git push -u origin main
```

> **Tip:** Make sure `.gitignore` excludes `node_modules/` and `dist/` so your repository stays small and clean.

---

## 4. Step-by-Step: Deploy Free on Vercel

1. Go to [vercel.com/new](https://vercel.com/new) and sign in with GitHub.
2. Under **Import Git Repository**, find your `cyberarena` repository and click **Import**.
   - If you don't see it, click **Adjust GitHub App Permissions** and grant access to the repository.
3. Confirm the **Configure Project** settings:
   - **Project Name:** `cyberarena` (this gives you `https://cyberarena.vercel.app`, or similar available subdomain).
   - **Framework Preset:** `Vite` (auto-detected).
   - **Root Directory:** `./`.
   - **Build and Output Settings:** Leave defaults (or match `npm run build` and `dist`, automatically enforced by `vercel.json`).
4. **Environment Variables:**
   - **None required** for the current browser-only build.
   - Do **not** commit real API keys or add unused secrets. *(If you later add server-side Gemini/backend routes, add those secrets in Vercel → Project Settings → Environment Variables.)*
5. Click **Deploy**.
6. Wait ~30–90 seconds for the build to complete. Once you see **"Congratulations!"**, click the generated `*.vercel.app` URL to open your live CyberArena site.

---

## 5. Verify Your Live Deployment

Open your deployed URL and confirm these routes load and refresh cleanly:

- `/` — Cinematic 3D homepage
- `/welcome` — Interactive 3D onboarding flow
- `/learn` — Interactive 3D Training World
- `/learn/paths` — 4 Beginner Learning Paths
- `/rooms` — 20 Interactive Training Rooms
- `/academy` — Web Security Academy (simulated apps, toolkit, mystery labs, exams)
- `/ctf` — CTF Arena
- `/practice` — Practice Arena
- `/dashboard` — Student Dashboard
- `/login` — Registration & Login

Also check:
- Course & welcome images load properly (no broken thumbnails).
- Browser console shows zero unexpected 404s.
- Progress saves in `localStorage` across page refreshes.

---

## 6. Automatic GitHub CI/CD Updates

Once connected, every Git push triggers Vercel automatically:

- **Push to `main`** → Automatically builds and publishes to your **Production URL**.
- **Push to a feature branch or open a Pull Request** → Automatically creates an isolated **Preview URL** so you can test changes safely before merging.

To check status or redeploy manually, go to **Vercel Dashboard → Your Project → Deployments**.

---

## 7. Optional: Add a Free Custom Domain (HTTPS Included)

1. In Vercel, open your project → **Settings → Domains**.
2. Enter your domain (e.g., `cyberarena.example.com`).
3. Follow the DNS record instructions (`A` record for root domain or `CNAME` for `www`/subdomains) at your registrar.
4. Vercel automatically issues and renews a **free SSL/TLS certificate**.

---

## 8. Local Pre-Deployment Check (Optional)

Before pushing big updates, run these checks locally:

```bash
npm install
npm run lint    # Runs tsc --noEmit
npm run build   # Builds production bundle into dist/
npm run preview # Serves dist/ locally to test before pushing
```

---

## 9. Troubleshooting Common Vercel Issues

| Problem | Cause | Fix |
| --- | --- | --- |
| **404 on `/academy` or `/rooms` when refreshing** | Missing SPA rewrite rule | Ensure `vercel.json` is committed at the **repository root** and redeploy. |
| **Images return 404 in production** | `copy-unbundled-src-assets` skipped or rewrite caught `/src/assets/` | Confirm `vite.config.ts` keeps the `copy-unbundled-src-assets` plugin and `vercel.json` excludes `src/assets/`. |
| **Build fails with Node version error** | Older Node runtime selected | In Vercel → **Settings → General → Node.js Version**, select **`20.x`** (or `22.x`) and redeploy. |
| **TypeScript warnings/errors** | Run lint before push | Fix any issues shown by `npm run lint` locally, then commit and push. |
| **Users don't see progress on another device** | Browser `localStorage` persistence | Expected in the free static build; users' accounts/progress are stored per browser. |
| **3D WebGL scene looks flat on low-power devices** | WebGL unavailable or software renderer | Expected graceful fallback—CyberArena automatically displays its CSS 3D fallback. |

---

## 10. Free Tier Limits to Keep in Mind

Vercel's Hobby (Free) plan is ideal for personal projects, portfolios, and early-stage learning platforms:
- Free HTTPS certificates and global CDN.
- Automatic GitHub deploys and preview links.
- No credit card required to get started.
- Note: Hobby tier is intended for non-commercial personal use; if CyberArena grows into a commercial product or adds a heavy backend, review Vercel's latest pricing or move static assets to Cloudflare Pages.
