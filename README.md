# Starbucks Mug Tracker

A lightweight, self-hosted Docker web app and **installable mobile PWA** for tracking your Starbucks location mug collection across **Countries**, **States/Provinces**, and **Cities/Landmarks** — built for homelabs, Proxmox mini PCs, and tiny VMs.

I'm a pilot and pick up Starbucks mugs for my wife on trips, so I built a quick, zero-bloat tracker to see our collection on a map and check from my phone on the go whether we already have a mug for wherever I happen to be standing.

---

## Screenshots

![Interactive dark-mode mug map showing shaded regions, clustered pins, and location popup](docs/screenshots/map-dark.png)

| Stats Dashboard (Light Mode) | Collection & Mug Details |
| --- | --- |
| ![Stats dashboard in light mode showing KPIs, series progress, and top countries](docs/screenshots/stats-light.png) | ![Mug detail editor showing series, coordinates, acquisition date, and travel notes](docs/screenshots/collection-detail.png) |

<details>
<summary>More screenshots: On-the-Go "Near Me" Lookup</summary>

![Near Me 3-tier lookup showing owned mugs and one-tap catalog additions for Seattle](docs/screenshots/near-me.png)

</details>

---

## Features

- **Installable Mobile PWA**:
  - Add directly to your iPhone or Android Home Screen for a full-screen, app-like experience on the go
  - Safe-area-aware mobile layout with locked header and bottom navigation bar (with a dedicated **Near Me** tab) so only the map moves when panning
- **Multi-Layer Interactive Map**:
  - Shaded **Country** polygons (`world-atlas`) with pin fallbacks for smaller island/city-state nations
  - Shaded **State, Province & Nation** polygons (`us-atlas` + Natural Earth boundaries covering US states, Canadian provinces/territories, UK constituent nations, and Australian states)
  - Clustered **City & Landmark** pins with quantity badges and edit popups
  - Toggleable **Unowned Catalog** overlay + live **Series** and **Size** filters
  - 100% open-source **MapLibre GL JS + OpenFreeMap** vector map styles (Positron Light & Dark) with zero API keys or rate limits
- **On-the-Go "Near Me" 3-Tier Lookup**:
  - Uses phone GPS (or instant manual city/place search) to check **City**, **State/Province**, **Country**, and **Nearby Spots** (25 / 50 / 100 mi) simultaneously
  - Shows owned vs. starter-catalog mugs with 1-tap **"+ I Bought This"**
- **Hybrid Starter Catalog + Custom Mugs**:
  - Pre-seeded with 320+ popular mugs across `Discovery Series`, `Been There`, and `You Are Here` (all 50 US states + DC, major US cities/parks, Canadian provinces/cities, UK nations, and popular international destinations)
  - Add custom locations anytime with place search auto-fill or manual coordinates
- **Collection Stats Dashboard**:
  - KPI totals, US States progress (`X / 50`), Country & Series breakdowns, catalog completion %, and monthly acquisition timeline
- **Homelab-Ready & Tiny Footprint**:
  - Single-container `node:24-alpine` image powered by Node 24's built-in `node:sqlite` (zero native C++ build dependencies)
  - Tuned with `--max-old-space-size=128` (~25–45 MB idle RAM) and a single `/data/mugs.db` volume
  - Optional `ADMIN_PASSWORD` cookie login with `PUBLIC_READONLY` share mode
  - **JSON & CSV** backup export and merge/replace import

---

## Quick Start (Docker Compose)

Save a `docker-compose.yml` anywhere on your server:

```yaml
services:
  starbucks-mug-tracker:
    image: ghcr.io/drag-required/starbucks-mug-tracker:latest
    container_name: starbucks-mug-tracker
    restart: unless-stopped
    ports:
      - "3000:3000"
    volumes:
      - mug_data:/data
    environment:
      - PORT=3000
      - DATA_DIR=/data
      - APP_TITLE=Starbucks Mug Tracker
      # Optional: set ADMIN_PASSWORD in your .env file to lock edits behind a login cookie
      # - ADMIN_PASSWORD=${ADMIN_PASSWORD:-}
      # - PUBLIC_READONLY=true
    deploy:
      resources:
        limits:
          memory: 192M

volumes:
  mug_data:
```

Then start it:

```bash
docker compose up -d
```

Open `http://localhost:3000` (or `http://<your-server-ip>:3000`).

- **Persistence**: The `mug_data` Docker volume is created automatically and stores your SQLite database at `/data/mugs.db`. If you prefer a host bind mount (`./data:/data`) instead, create it with non-root container ownership first: `mkdir -p data && sudo chown -R 1000:1000 data`.
- **Build from source**: Clone this repo and run `docker compose up -d --build` (uncomment `build: .` in `docker-compose.yml`).

---

## Install on Your Phone (PWA)

Installing **Starbucks Mug Tracker** as a Progressive Web App gives you instant Home Screen access when checking mugs while traveling:

- **iPhone / iPad (Safari)**: Open your HTTPS URL → tap **Share** → **Add to Home Screen**.
- **Android (Chrome)**: Open your HTTPS URL → tap **Menu (`⋮`)** → **Install app** (or **Add to Home screen**).

> **HTTPS Required for Full PWA Install & Phone GPS**: Mobile browsers require **HTTPS** (outside `localhost`) both to enable full PWA installation and to allow `navigator.geolocation` for **Near Me**. Front the container with HTTPS using:
> - **Tailscale Serve**: `tailscale serve https / http://127.0.0.1:3000`
> - **Caddy / Nginx Proxy Manager / Traefik**: reverse-proxy `https://mugs.example.com` to port `3000`
> - **Cloudflare Tunnel**: route `https://mugs.example.com` -> `http://localhost:3000`
>
> *(If accessed over plain HTTP, the **Near Me** screen automatically highlights the manual city/place search bar so everything still works seamlessly.)*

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

## License

[MIT](LICENSE)
