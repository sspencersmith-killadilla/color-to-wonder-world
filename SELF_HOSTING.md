# Self-hosting StoryWorld Live

Any library or city can run its own copy. There are no AI or paid image services:
scans are processed on the tablet itself, so the only server pieces are a small web app and a
Supabase backend (database, file storage and live updates).

## What you need
- A computer that stays on in the branch (a mini PC is plenty) with Docker installed, **or** any
  host that runs Node 22.
- A Supabase backend. Pick one:
  - **Fully offline / on-premises:** run Supabase's official self-hosted Docker setup on the same
    machine (https://supabase.com/docs/guides/self-hosting/docker). Drawings never leave the building.
  - **Hosted:** a free or paid project at supabase.com.
- A TV with a browser (or a stick PC) and a tablet with a camera, on the same network.

## Setup (about 30 minutes)
1. **Database.** In your Supabase SQL editor (or `psql`), run every file in `drizzle/migrations/`
   in number order, then `self-host/storage-setup.sql`.
2. **Settings.** Copy `self-host/.env.example` to `.env` in the project folder and fill in your
   Supabase URL and keys, a staff PIN and a long random cleanup secret.
3. **Start.** `docker compose up -d --build`
4. **Use it.**
   - TV: open `http://<computer-address>:8080/world`, tap **Start display**.
   - Tablet: open `http://<computer-address>:8080/scan` (the TV shows a QR code for this).
   - Staff: `http://<computer-address>:8080/staff` with your PIN — approve scans, switch the world
     theme, add your own coloring sheets, set closing time and time zone.

The `cleanup` container calls the app every hour; it deletes all scans once a day after the closing
time set on the staff page (in the library's time zone).

## Without Docker
```
bun install
VITE_SUPABASE_URL=... VITE_SUPABASE_PUBLISHABLE_KEY=... NITRO_PRESET=node-server bun run build
SUPABASE_URL=... SUPABASE_PUBLISHABLE_KEY=... SUPABASE_SERVICE_ROLE_KEY=... STAFF_PIN=... LOVABLE_CRON_SECRET=... \
  PORT=8080 node .output/server/index.mjs
```
Schedule an hourly `POST /api/public/nightly-cleanup` with header
`Authorization: Bearer <LOVABLE_CRON_SECRET>` (cron, Task Scheduler, etc.).

## Several branches
Run one copy per branch (each with its own Supabase project or self-hosted stack). Each branch then
has its own TV, PIN, theme and sheets.

## Privacy
Only the transparent cutout and an optional first name are stored, and everything is deleted
nightly. No accounts, emails or tracking.
