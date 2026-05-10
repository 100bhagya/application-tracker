# Application Tracker

Local-first job application tracker built with Next.js + SQLite.

## Getting started

```bash
npm install
npm run dev
```

## Local data

- SQLite DB will live under `./data/` (created when you run migrations).
- Uploaded files (if enabled) will live under `./data/uploads/`.

## Deploy for free (no payment method)

**Fly.io and similar clouds require adding a credit card** (even for “free” tiers). If you don’t want to add a card, run the app at home and expose it with a free tunnel:

1. On your Mac/PC (or a Raspberry Pi), in the project folder:
   ```bash
   npm install
   npm run build
   npm start
   ```
2. Install [Cloudflare Tunnel](https://developers.cloudflare.com/cloudflare-one/connections/connect-apps/install-and-setup/tunnel-guide/) (free, no card).
3. Create a tunnel and point it at `http://localhost:3000`. Cloudflare gives you a public URL (e.g. `https://your-tunnel-name.trycloudflare.com`).
4. Open that URL from any device. Your data stays on your machine; nothing is paid.

Keep the machine and terminal running when you want the app reachable. No code changes needed.

---

## Deploy to Fly.io (may charge when you add a card)

The app is set up to run on [Fly.io](https://fly.io) with a persistent volume. **Fly.io can charge you (e.g. $5) when you add a card for verification**—so it is not free if you want to avoid any payment. For zero cost, use the self-host + tunnel option above.

If you already use Fly or are okay with adding a card and possible charges:

1. Install [flyctl](https://fly.io/docs/hands-on/install-flyctl/) and run `fly auth login`.
2. Add a payment method in the [Fly dashboard](https://fly.io/dashboard).
3. In the project folder:
   ```bash
   fly launch --no-deploy
   fly volumes create data --size 1 --region <your-region>   # use region from previous step
   fly deploy
   ```
4. Open the URL Fly prints (e.g. `https://application-tracker.fly.dev`).

Later: `fly deploy` to redeploy.

