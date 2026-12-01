# Starbucks Mug Tracker

A lightweight, self-hosted Docker web app for tracking your Starbucks location mug collection across **Countries**, **States/Provinces**, and **Cities/Landmarks** — built for homelabs, Proxmox mini PCs, and tiny `e2-micro` cloud VMs.

I'm a pilot and pick up Starbucks mugs for my wife on trips, so I built a quick, zero-bloat tracker to see our collection on a map and check from my phone on the go whether we already have a mug for wherever I happen to be standing.

---

## Features

- **Multi-Layer Interactive Map**:
  - Shaded **Country** polygons (`world-atlas`)
  - Shaded **US State** polygons (`us-atlas`) + region badges for non-US provinces
  - Clustered **City & Landmark** pins with quantity badges and edit popups
  - Toggleable **Unowned Catalog** overlay + live **Series** and **Size** filters
  - 100% open-source **MapLibre GL JS + OpenFreeMap** vector map styles (Positron Light & Dark) with zero API keys or rate limits
- **On-the-Go "Near Me" 3-Tier Lookup**:
  - Uses phone GPS (or instant manual city/place search) to check **City**, **State/Province**, **Country**, and **Nearby Spots** (25 / 50 / 100 mi) simultaneously
  - Shows owned vs. starter-catalog mugs with 1-tap **"+ I Bought This"**
- **Hybrid Starter Catalog + Custom Mugs**:
  - Pre-seeded with 240+ popular mugs across `Discovery Series`, `Been There`, and `You Are Here` (all 50 US states + DC, major US cities/parks, Canadian provinces/cities, and popular international destinations)
  - Add custom locations anytime with place search auto-fill or manual coordinates
- **Collection Stats Dashboard**:
  - KPI totals, US States progress (`X / 50`), Country & Series breakdowns, catalog completion %, and monthly acquisition timeline
- **Homelab-Ready & Tiny Footprint**:
  - Single-container `node:24-alpine` image powered by Node 24's built-in `node:sqlite` (zero native C++ build dependencies)
  - Tuned with `--max-old-space-size=128` (~45–65 MB idle RAM) and a single `/data/mugs.db` volume
  - Optional `ADMIN_PASSWORD` cookie login with `PUBLIC_READONLY` share mode
  - **JSON & CSV** backup export and merge/replace import
  - Mobile-first **PWA** (Add to Home Screen on iOS & Android)

---

## Quick Start (Docker Compose)

```bash
git clone https://github.com/drag-required/starbucks-mug-tracker.git
cd starbucks-mug-tracker
docker compose up -d --build
```

Open `http://localhost:3000` (or `http://<your-server-ip>:3000`).

Your collection is persisted in the `mug_data` volume at `/data/mugs.db`.

---

## Phone GPS ("Near Me") Over Remote Access

Mobile browsers (iOS Safari & Android Chrome) block `navigator.geolocation` on plain `http://` pages except `localhost`. For one-tap phone GPS while traveling, front the container with **HTTPS**, such as:

- **Tailscale Serve**: `tailscale serve https / http://127.0.0.1:3000`
- **Caddy / Nginx Proxy Manager / Traefik**: reverse-proxy `https://mugs.example.com` to port `3000`
- **Cloudflare Tunnel**: route `https://mugs.example.com` -> `http://localhost:3000`

*(If accessed over plain HTTP, the **Near Me** screen automatically highlights the manual city/place search bar so everything still works seamlessly.)*

---

## Environment Variables

| Variable | Default | Description |
| --- | --- | --- |
| `PORT` | `3000` | HTTP port inside the container |
| `DATA_DIR` | `/data` | Directory where `mugs.db` is stored |
| `APP_TITLE` | `Starbucks Mug Tracker` | Custom title in header and browser tab |
| `ADMIN_PASSWORD` | *(empty)* | Optional password to protect edits (or entire app) |
| `PUBLIC_READONLY` | `true` | When `ADMIN_PASSWORD` is set: `true` allows read-only browsing, `false` locks the whole app |
| `SESSION_SECRET` | *(auto-generated)* | HMAC key for session cookies (persisted in SQLite if omitted) |
| `MAP_STYLE_LIGHT_URL` | OpenFreeMap Positron | Optional custom MapLibre light-mode style URL |
| `MAP_STYLE_DARK_URL` | OpenFreeMap Dark | Optional custom MapLibre dark-mode style URL |
| `NOMINATIM_URL` | `https://nominatim.openstreetmap.org` | Optional self-hosted Nominatim URL |

---

## CSV Import Format

Export your current collection from **Settings → Export CSV** for an exact template. Supported columns:

```csv
name,level,series,size,countryCode,countryName,stateCode,stateName,city,latitude,longitude,quantity,acquiredDate,notes,catalogId
Seattle,city,Been There,14oz Mug,US,United States,US-WA,Washington,Seattle,47.6062,-122.3321,1,2026-05-12,"Pike Place trip",
```

---

## Local Development, Testing & Secrets Hygiene

Requires **Node.js 24 LTS** (for built-in `node:sqlite`).

```bash
npm install
npm run dev          # Starts Hono API (:3000) + Vite client (:5173)
npm run build        # Builds shared, client, and server
npm run typecheck    # TypeScript checks across all workspaces
npm run test         # Unit, API, and component tests (Vitest)
npm run test:e2e     # Full Playwright browser E2E suite (desktop + mobile)
npm run check:secrets
```

### Secrets & PII Protection
- A pre-commit hook (`.githooks/pre-commit`) runs `scripts/check-secrets.mjs --staged` (and `gitleaks` if installed) on every commit to block `.env` files, `.db` files, API keys, local user paths, and non-noreply git emails.
- GitHub Actions runs **Gitleaks**, `npm run check:secrets`, **Vitest**, **Playwright E2E**, and a **Docker smoke test** on every push and PR.
- When publishing on GitHub, also enable **Settings → Code security → Secret scanning** and **Push protection**.

---

## License

[MIT](LICENSE)
