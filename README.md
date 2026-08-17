# Clean Slate 2027 — Debt Console + Daily Session Tracker

A small full-stack app: Express/JSON backend + vanilla JS PWA frontend, in the same
studio-console style. Works as a real app on your phone (installs to your home screen,
opens full-screen, no browser chrome).

```
session-tracker/
  server/     Express API (Node) — stores debts + routine data
  client/     Frontend PWA — talks to the API
```

## 1. Run it locally with Claude Code

Open this folder in Claude Code and say something like:
> "cd server, npm install, then run it"

Or manually:

```bash
cd server
npm install
npm start
```

You should see `Session tracker API running on port 4000`.

Then serve the client (any static server works — easiest is VS Code's Live Server,
or):

```bash
cd client
npx serve .
```

Open the printed localhost URL in your phone's browser (as long as your phone
and computer are on the same WiFi — use your computer's local IP, e.g.
`http://192.168.1.23:3000`, not `localhost`, so your phone can reach it).

## 2. Deploy it for real (so it works from anywhere, not just home WiFi)

You already know this flow from Zeraph — same pattern:

**Backend → Render**
1. Push this repo to GitHub.
2. In Render: New → Web Service → connect the repo → root directory `server`.
3. Build command: `npm install`. Start command: `npm start`.
4. Deploy. Copy the resulting URL (e.g. `https://clean-slate-api.onrender.com`).

**Frontend → Vercel**
1. In `client/app.js`, replace `YOUR-BACKEND-URL.onrender.com` with the real Render
   URL from above.
2. In Vercel: New Project → same repo → root directory `client` → deploy as a
   static site (no build step needed).
3. Copy the resulting URL (e.g. `https://clean-slate-2027.vercel.app`).

## 3. Install it on your phone as an app

Once the frontend is live at your Vercel URL:

**iPhone (Safari):**
1. Open the Vercel URL in Safari.
2. Tap the Share icon → **Add to Home Screen**.
3. Name it "Clean Slate" → Add.
4. It now opens full-screen from your home screen like a real app.

**Android (Chrome):**
1. Open the Vercel URL in Chrome.
2. Tap the ⋮ menu → **Add to Home screen** (or **Install app** if it prompts
   automatically).
3. Confirm.

Because it's a PWA with a manifest + service worker, it'll cache its shell and
open instantly even on a spotty connection — only the live debt/routine data
needs network.

## Notes
- Data lives in `server/db.json`. On Render's free tier this resets on redeploy —
  fine for now, but when you're ready for it to be permanent, swap `lowdb` for
  Postgres (same pattern as Major Gallery).
- The four debts already seeded: FlexaPay $772, Synchrony Bank $755.61,
  Xfinity WiFi $270.96, Mom $1,500.
