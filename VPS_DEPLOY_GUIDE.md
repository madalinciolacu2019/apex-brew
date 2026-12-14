# Coffee × F1 — Permanent Cloud & 24/7 Production Hosting Guide

This repository supports **three permanent, 100% Antigravity-independent production deployment options** (zero Supabase, Stripe, or Vercel):

1. **Recommended Separated 3-Tier VPS (`docker-compose.prod.yml`)**: Dedicated **Caddy Auto-HTTPS Edge Proxy** + **Next.js App & API Server** + **Private PostgreSQL 16 Database** on an isolated Docker network.
2. **Compact Single-Node VPS (`docker-compose.yml`)**: Caddy Auto-HTTPS + Next.js App/API Server + Persistent SQLite Volume (`/app/data/prod.db`).
3. **Managed Container Cloud (`render.yaml` on Render or `fly.toml` on Fly.io)**: Automatic Git-push deploys, free managed TLS/HTTPS, and managed PostgreSQL or persistent volumes.

Once deployed on any of these three permanent hosts, your domain URL stays live **24/7 forever** even when your personal PC and Antigravity IDE are completely turned off, and any QR code printed from `/install-app` will never expire.

---

## 1. Point Your Domain to Your VPS

In your DNS provider (Cloudflare DNS, Namecheap, GoDaddy, Route53, etc.), create an **`A` record**:

- **Host / Name:** `app` (for `app.yourdomain.com`, or `@` for root domain)
- **Points to / IPv4:** `<YOUR_VPS_PUBLIC_IP>`
- **Proxy status (if Cloudflare DNS):** set to **DNS only** initially so Caddy can issue the Let's Encrypt SSL certificate directly on ports `80`/`443`.

Make sure firewall ports `80` (HTTP), `443` (HTTPS TCP/UDP), and `22` (SSH) are open on your VPS.

---

## 2. First-Time Server Setup (On the VPS)

Copy this repository to your VPS (e.g. via `git clone` or `scp`) into `/opt/coffeexf1`:

```bash
cd /opt/coffeexf1
chmod +x scripts/vps-setup.sh scripts/vps-update.sh scripts/docker-entrypoint.sh
./scripts/vps-setup.sh
```

Edit `.env.production` when prompted:

```ini
APP_DOMAIN=app.yourdomain.com
NEXT_PUBLIC_SITE_URL=https://app.yourdomain.com
```

Then run **one** of the commands below depending on whether you want **Separated PostgreSQL** or **Single-Node SQLite**:

- **Option A — Separated 3-Tier Stack (`Caddy` + `Next.js` + `Private PostgreSQL 16`):**
  ```bash
  docker compose -f docker-compose.prod.yml --env-file .env.production up -d --build
  ```
- **Option B — Compact Single-Node Stack (`Caddy` + `Next.js` + `SQLite`):**
  ```bash
  ./scripts/vps-setup.sh
  ```
- **Option C — Managed Cloud (Render or Fly.io, Zero Server Maintenance):**
  - **Render**: Connect your Git repo in Render -> **New Blueprint Instance** (uses `render.yaml`, automatically provisions Managed PostgreSQL + Docker Web Service + HTTPS).
  - **Fly.io**: Run `fly launch --no-deploy`, create volume `coffeexf1_data`, set `SESSION_SECRET` & `NEXT_PUBLIC_SITE_URL`, and run `fly deploy` (uses `fly.toml`).

On first boot, [docker-entrypoint.sh](file:///c:/coffeexf1/scripts/docker-entrypoint.sh) automatically runs `prisma migrate deploy` (SQLite) or `prisma db push` (PostgreSQL) and seeds the initial menu/locations/roles only if empty. All future customer data stays preserved across updates.

---

## 3. Get Your Forever-Lasting QR Code

Choose either option:

1. **In your browser:** Open `https://app.yourdomain.com/install-app` and click **Save QR PNG**.
2. **From the command line (on PC or VPS):**
   ```powershell
   npm.cmd run qr:generate -- https://app.yourdomain.com
   ```
   This creates:
   - `public/qr/coffee-x-f1-permanent-qr.svg` (crisp vector QR for posters/menus/packaging)
   - `public/qr/print-qr-stand.html` (printable table tent poster)

Because this QR points directly to `https://app.yourdomain.com` with valid auto-renewing HTTPS, it will work **forever** without expiring.

---

## 4. How to Publish Website Updates to All Phones Automatically

Whenever you change code, menu items in code, or branding:

```bash
cd /opt/coffeexf1
./scripts/vps-update.sh
```

Every phone that already installed the **Coffee × F1** PWA automatically checks `/api/pwa/version` and `/sw.js` (`no-store`), clears outdated runtime caches safely only after pre-flight verification passes, and displays **COFFEE X F1 UPDATE AVAILABLE** (`UPDATE NOW` / `UPDATE LATER`) without anyone re-scanning the QR code or reinstalling the app. Customer accounts, login sessions, reservations, orders, and preferences stay intact in the persistent `/app/data` database volume.

---

## 5. Required Production Services & 100% Antigravity / PC Independence

Once deployed using this guide, **Antigravity IDE, the local Next.js dev server, and your personal computer can all be completely powered off**. The installed smartphone app talks exclusively to your permanent domain over relative same-origin HTTPS routes.

| Layer | Required Production Service | Purpose | Independence Guarantee |
| :--- | :--- | :--- | :--- |
| **Compute Host** | Any 24/7 Cloud VPS (Hetzner, DigitalOcean, Linode, Oracle Cloud) or Docker container host (Fly.io, Render, Railway) | Runs the Next.js container (`PORT`, default `5173`) | Never touches localhost, LAN IPs, or your PC |
| **Domain & DNS** | Custom domain (`app.yourdomain.com`) with DNS `A` record | Permanent address for customers & printed QR codes | Never expires like `trycloudflare.com` quick tunnels |
| **HTTPS Proxy** | Included `Caddyfile` (Caddy 2 with Let's Encrypt TLS) | Automatic SSL renewal + `no-store` cache control on `/sw.js` and `/api/pwa/version` | Required for standalone Android/iOS PWA install & automatic updates |
| **Database & Storage** | Persistent Docker volumes (`coffeexf1_data` for SQLite `/app/data/prod.db`, `coffeexf1_uploads` for images) — or future Managed PostgreSQL (`DATABASE_URL`) | Stores users, sessions, reservations, orders, inventory & loyalty points | Preserved across every image rebuild and app update |
| **Optional Cloud AI & Email** | `OPENAI_API_KEY` (OpenAI API) / `RESEND_API_KEY` or SMTP | 24/7 AI Account Support & email notifications | Production safely skips localhost Ollama and degrades gracefully to Admin Support Tickets if omitted |

Verify deployment health anytime at:

```bash
curl -fsS https://app.yourdomain.com/api/health
```

