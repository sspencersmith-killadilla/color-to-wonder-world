<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules
- Crowd avoidance uses pure `src/lib/crowd-spacing.ts` helpers and smoothed offsets separate from velocity/poses. Why: testable spacing preserves animation.
- Assigned zones, not motions, control habitat bounds and depth; only walkers pin feet to paths. Why: flying poses must not reclassify ground characters.
- Characters live in `src/lib/characters/registry.ts` (+ line art in `art.ts`); add a character by adding an entry and art, reusing or adding a `MotionId` in `src/components/world/engine.ts`. Why: phases add characters/themes without restructuring.
- All scan image processing is pure functions in `src/lib/image-processing.ts`, run in the browser. Why: no AI/paid services; testable.
- Real scans use neutral stroke edges with strict precision, regional coverage and exterior-color checks in `src/lib/outline-match.ts`, cross-checked against the full merged catalog; low scores or a confident better character set `review_reason` and stay pending even with approval mode off. Why: partial matches and unrelated content must not auto-pass, without uploading camera photos.
- Patrons never touch tables directly: `scans` and `world_settings` have RLS on with no anon/authenticated policies; all reads/writes go through server functions in `src/lib/world.functions.ts` using the admin client. Why: patrons may only submit.
- Staff auth: PIN checked server-side per staff function; credential `pin` (main, `STAFF_PIN`) or `city:pin` (hash in `cities`); `requireStaff` returns the city, all staff queries filter `city_id`. Public pages derive city from `?screen=`; staff use `/staff?city=`. Why: no accounts; cities isolated; QR URLs unchanged.
- Live updates: data-free broadcast doorbell (topic `world`) from DB triggers; clients refetch. Why: no private data in the channel.
- Nightly deletion runs from an hourly managed schedule hitting `/api/public/nightly-cleanup`, which deletes once per day after `cleanup_time` in `world_settings.timezone`. Why: storage files must be deleted via API, not SQL.
- Staff-added characters live in `custom_characters` (art as a base64 data URL validated by `ART_DATA_URL`, placed only via SVG `<image href>`); UI gets the merged list from `useCatalog()`, never `CHARACTERS` directly. Why: no code deploy needed, and uploaded SVG can't run script.
- World themes are entries in `src/lib/themes.ts` that restyle the same four zones; the engine paints from the theme palette. Why: every character fits every theme.
- Uploaded-world normalized area bands and walking baselines live in `custom_worlds.areas`; validate and resolve habitats through `src/lib/world-areas.ts`, shared by catalog filtering and the engine. Optional freehand `areas.paths[zone]` (33 evenly spaced heights) override the straight walking line / roaming band via `actorBounds(..., x)`. Why: presets, scanner availability, TV movement and zone caps must agree without changing built-in layouts.
- Self-hosting: `Dockerfile`/`docker-compose.yml` build with `NITRO_PRESET=node-server`; full docs in `docs/SELF_HOSTING.md`, with a pointer at root `SELF_HOSTING.md`. Keep env needs listed in `self-host/.env.example` in sync. Why: any library can run its own copy.
- Staff-uploaded worlds live in `custom_worlds` (JPEG/PNG data URL, `base_theme` supplies palette/effects); `world_settings.theme` holds a built-in or `w-…` id; images load separately via `getWorldImage`. Why: keep the catalog small.
- Per-world characters: `world_settings.character_worlds` map (missing/empty = all worlds), checked with `allowedInWorld` on TV, scanner and sheets (`useCatalog().available`). Why: one rule everywhere.
- Keepsake links `/keepsake/<scan id>` expire when nightly cleanup deletes the scan. Why: no expiry state.
- Paper removal flood-fills only edge-connected paper (`removeBackground`), so white inside closed outlines stays opaque; then `despeckle` drops tiny islands. Why: kids leave areas uncoloured.
- Multiple TVs: `screens` table (id `main` always exists) owns theme + show_samples per TV (`world_settings.theme/show_samples` deprecated); `/world?screen=<id>` and `/scan?screen=<id>`; scans carry `screen_id`. "Clear the world" hides samples on all screens. Why: one central staff page, many rooms.
- Printable sheets embed a vector QR outside the scan frame using `sheetScanUrl` with the printing origin, character, and screen; this installation's preview and published Lovable origins resolve to its public custom domain while self-hosted origins stay local. The scanner preselects only catalog-available characters. Why: families must not hit preview sign-in, and self-hosted copies must remain independent.
- Characters leave the TV `world_settings.character_minutes` after approval (0 = no limit) and/or when `zone_limit` newer ones fill their zone (0 = no cap), via `charactersOnScreen` on the TV; rows still live until nightly cleanup so keepsakes work. Why: staff-set rotation.
- The project is MIT-licensed via the root `LICENSE`; keep every dependency, font, and asset permissively licensed (MIT/ISC/Apache-2.0/BSD/OFL/CC-BY) and list attribution in the README's third-party materials table. Why: any library can copy, modify, and redistribute the whole installation.
- Self-service city sign-up at `/get-started` (`registerCity`) is public; it is limited to one per visitor IP per hour via salted IP hashes in `city_signups`. Why: libraries onboard without the main PIN, bots can't flood web names.
