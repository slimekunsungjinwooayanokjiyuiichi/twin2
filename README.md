# a little love for you — cozy NYE gift-box studio

Pack a 3D parcel with a letter, die-cut stickers, cross-stitch cloth, a cassette,
a resin keychain and photo keepsakes; seal it with a passkey and one private link.

## Stack & Free-Tier Limits
Next.js 15 (App Router) · Tailwind CSS v4 · Supabase (Postgres + private Storage) · Vercel.
All 3D is pure CSS `preserve-3d` + inline SVG + 2D canvas + Web Audio. No WebGL.
Media uploads are compressed client-side and capped at **3.8 MB per parcel** (4 MB bucket limit) so every request stays safely inside Vercel's 4.5 MB Serverless Function limit and Supabase's free tier.

## Studio Themes
Switch anytime from the top-right stationery pill (saved locally with zero flash):
- **Candlelit Eve** (default warm parchment)
- **Daylight Studio** (crisp sunlit cutting mat)
- **Midnight Velvet** (cozy deep NYE navy desk with warm cream stationery)
- **Rose Linen** (soft blush paper for mom & bestie)

## Setup
1. `npm install`
2. Create a Supabase project -> SQL editor -> run `supabase/schema.sql`.
   If the bucket insert is blocked, create it in the dashboard:
   Storage -> New bucket -> `box-media` -> Public OFF -> 4 MB file limit.
3. Env vars (`.env.local` locally, Vercel project settings in prod):
   - `NEXT_PUBLIC_APP_URL` — deployed origin (e.g. `https://your-app.vercel.app`)
   - `SUPABASE_URL` — project URL
   - `SUPABASE_SERVICE_ROLE_KEY` — server-only secret
   - `BOX_SESSION_SECRET` — `openssl rand -base64 48`
   - optional: `KLIPY_API_KEY` / `GIPHY_API_KEY`
4. `npm run dev`

## Verify & Deploy
```bash
npm run typecheck && npm run build
```
Push to GitHub -> import repo in Vercel -> add the 4 env vars -> Deploy.
