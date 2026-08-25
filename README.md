# Brazil osu! World Cup Hub

A portal for Brazil's osu! World Cup (OWC) efforts — part historical archive, part
operations console. It houses the team's yearly runs, tryout registration & studios,
a skill-based "Dan" course system with ranked leaderboards, a full mappool manager,
scheduling, news, and per-player public profiles. Built on the Base44 platform
(React + Vite + Tailwind, serverless backend), authenticated via osu! OAuth.

> Live site: <https://osubraziltryouts.base44.app>

---

## What's inside

### Public site
- **History / Archive** — every OWC edition Brazil appeared in, with banners,
  rosters, placements, match breakdowns (`EditionMatch`), highlight videos and a
  timeline of moments. Each year has its own detail page.
- **Rosters** — searchable roster wall across editions (players, avatars, ranks,
  reserves).
- **News** — staff-published announcements (anúncio, tryouts, roster, resultado,
  comunidade) with a sidebar.
- **Tryouts** — public registration powered by osu! OAuth (pulls rank, pp, acc,
  play count, country) with a BR-only gate. Registrants are reviewed in the admin
  Tryout Studio.
- **Schedule** — released weekly lobbies with referees, dates and player counts.
- **Mappool (public)** — released, visible pools with per-map audio previews,
  osu!direct links and attribute readouts.
- **Dans** — tiered skill courses (Dan #1 → #10). Each Dan unlocks by global rank
  and contains one or more skillset pools. Players submit scores; a custom ranking
  math (z-score impact + accuracy-weighted scaling, see `src/lib/danRanking.js`)
  builds the leaderboard. Progress and a cross-Dan meta-score are shown on player
  profiles. The math is documented in plain Portuguese on the "Como funciona?"
  pages (`/dans-math`, `/tryouts-math`).
- **Player profiles** — mirrors the osu! profile layout (banner, rank stats, bio,
  Dan progress/rank, bottom stats) using site design tokens.
- **Light / Dark mode** — full theme support via design tokens.

### Admin console (`/admin`)
Role-gated by osu! user ID against the `AdminUser` table (roles: `admin`,
`news`, `pooler`, `ref`). A live presence strip shows which staff are online and
what tab they're viewing (heartbeat-based `AdminPresence`).

- **Mappool manager** — the workhorse:
  - Three tabs per pool: **Sugestões** (add by beatmap ID, paste many at once, or
    import from an osu!Collector collection with mod-aware SR/BPM/AR/CS filtering),
    **Config** (skillsets, slot counts, enabled mods, staff/playtesters, pool SR
    range and Dan global requirement), and **Master Pool** (slot assembly or Dan
    drag-and-drop ordering).
  - Mods re-fetch real modded SR/attributes from the osu! API; a pool-wide
    **Recalc** button refreshes everything in bulk (throttled, back-off aware).
  - Per-skillset weight values feed the ranking math; primary/secondary skillset
    tags via a popover; disallowed-artist and out-of-SR-range flags.
  - Optimistic local updates + realtime subscriptions — no full-table reloads.
  - **Beta suggestions view** — a card-grid layout (one card per beatmapset, diff
    rows with BPM/SR badges) to test a more visual alternative to the table. Toggle
    "Padrão / Beta" on the Sugestões tab.
- **Tryout Studio** — import result data (score, skillset, custom, or
  multi-pool qualifiers formats), edit per-map scores, preview rankings.
- **Dans admin** — create/publish Dans, manage Dan pools & submitted scores.
- **Schedule** — build weeks, auto-generate lobby IDs, assign referees/pools,
  toggle per-lobby visibility.
- **Rosters, News, Users, Site settings** (maintenance mode, tryouts-closed flag).

### Backend functions (`base44/functions/`)
- `osu_api` — osu! API proxy: beatmap + modded attributes fetch, multiplayer match
  + scores, osu!Collector collection import with mod conversion, bulk
  modded-SR resolution. Staff-gated via the caller's osu! token + `AdminUser`.
- `osu_auth` — osu! OAuth handshake (callback `/signup?code=...`).
- `admin_api` — entity CRUD + admin operations used across the console.
- `pool_recalc` — background modded-SR resolution for bulk imports.
- `tryouts_2025_maps` / `tryouts_2025_skillsets` — import helpers for the 2025
  tryouts data shape.

Shared osu! API + attribute math lives in `base44/shared/osuApi.ts`; shared
ranking math in `base44/shared/ranking.ts`.

## Data model
Entities (`base44/entities/`): `TournamentYear`, `RosterPlayer`, `EditionMatch`,
`RoundVideo`, `PlayerCommentary`, `NewsPost`, `TryoutSignup`, `TryoutYear`,
`Mappool`, `PoolMap`, `Schedule`, `ScheduleLobby`, `LobbyScore`, `Dan`,
`DanScore`, `PlayerProfile`, `AdminUser`, `AdminPresence`, `SiteSettings`.
Row-level security keeps public reads open but restricts writes to admins/staff.

## Run locally

### Prerequisites
1. Clone the repository.
2. `npm install`
3. Install the Base44 CLI: `npm install -g base44@latest`

### Full local stack (backend + frontend)
```bash
base44 dev
```
`base44 dev` starts the local Base44 backend and (when `serveCommand` is set in
`base44/config.jsonc`) the frontend dev server too.

### Frontend only (against the hosted backend)
```bash
npm run dev
```
Create `.env.local`:
```bash
VITE_BASE44_APP_ID=your_app_id
VITE_BASE44_APP_BASE_URL=https://osubraziltryouts.base44.app
```

### Publish
After pushing changes to git, open the Base44 dashboard and publish:
```bash
base44 dashboard open
```

## Docs & Support
- Base44 + GitHub: <https://docs.base44.com/Integrations/Using-GitHub>
- CLI reference: <https://docs.base44.com/developers/references/cli/commands/introduction>
- Support: <https://app.base44.com/support>