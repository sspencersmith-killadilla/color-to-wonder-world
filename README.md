# StoryWorld Live

StoryWorld Live is an interactive coloring-sheet scanner and shared animated world for a public library children's area. A child colors a printed sheet, a tablet or phone scans it, and the character appears on a large TV.

The application uses no AI APIs, LLMs, or paid image-processing services. Crop, perspective correction, paper removal, and color adjustment run on the scanning device with browser Canvas operations. Only the finished transparent cutout and an optional first name are stored.

## Documentation

The complete documentation is versioned with the source in [`docs/`](docs/README.md):

- **[User manual](docs/USER_MANUAL.md):** room setup, daily opening and closing, printing, scanning, approvals, keepsakes, multiple TVs, custom sheets and worlds, privacy, and troubleshooting.
- **[Self-hosting and administration guide](docs/SELF_HOSTING.md):** independent Docker or Node deployment, backend setup, scheduled deletion, HTTPS, security, backups, upgrades, and recovery.

Any library can run its own installation without a Lovable account or Lovable hosting. A Supabase-compatible backend is still required for the database, private cutout storage, and live-update signals.

## What is included

- Seven built-in characters across space, sky, castle grounds, and ocean.
- Printable letter/A4 sheets with four scanning corner brackets.
- A three-step tablet/phone scanner with on-device cleanup and retry-safe submission.
- A live Canvas world with character animation, arrival names, tap interactions, QR scanning, and optional synthesized sound.
- Staff approval, name privacy controls, immediate removal, and complete world clearing.
- Multiple independently addressed TVs with per-screen themes and submissions.
- Staff-set character time limits and per-area capacity limits.
- Staff-uploaded line art, background worlds, and character-to-world availability rules.
- Take-home PNG keepsakes whose links expire when the drawing is deleted.
- Hourly scheduled nightly deletion of drawings and names.
- Docker Compose and standalone Node.js hosting paths.

## Quick start

For a real installation, follow the **[Self-hosting and administration guide](docs/SELF_HOSTING.md)**. The short Docker path is:

```sh
cp self-host/.env.example .env
# Fill .env with your backend URL, public and privileged keys, staff PIN,
# and a long random cleanup secret. Apply the database migrations first.
docker compose up -d --build
```

Then open:

- TV: `http://SERVER_ADDRESS:8080/world`
- Scanner: `http://SERVER_ADDRESS:8080/scan`
- Staff: `http://SERVER_ADDRESS:8080/staff`

Use an address that every intended device can reach. Do not use `localhost` on the TV when families will scan its QR code with other devices.

## Local development

Prerequisites: Bun 1.x for development/building and Node.js 22 for a standalone production server.

```sh
git clone <your-repository-url>
cd <repository-name>
bun install
```

Prepare a backend using the self-hosting guide and provide the runtime environment plus the browser build variables `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`.

```sh
bun run dev
bun run test
```

For a standalone production build:

```sh
VITE_SUPABASE_URL=... \
VITE_SUPABASE_PUBLISHABLE_KEY=... \
NITRO_PRESET=node-server \
bun run build
```

Run the resulting server with the runtime variables documented in the guide:

```sh
node .output/server/index.mjs
```

## Repository map

```text
docs/                         User and administrator documentation
drizzle/migrations/           Ordered backend schema migrations
self-host/                    Environment template and private Storage setup
src/components/scan/          Scanner capture/crop interface
src/components/staff/         Staff content and screen management
src/components/world/         Canvas animation and sound
src/lib/characters/           Character registry, line art, and sheet layout
src/lib/image-processing.ts   Deterministic on-device scan processing
src/routes/                   Home, sheets, scanner, world, staff, keepsake, API
Dockerfile                    Standalone Node server container build
docker-compose.yml            App plus hourly privacy-cleanup caller
```

## Privacy and safety model

- No patron accounts, emails, ages, or device tracking.
- The application never stores the original camera photo.
- The cutout bucket is private; images use temporary signed URLs.
- Patrons can submit through the app, while staff operations require the server-side PIN.
- Nightly cleanup deletes scans, names, files, and keepsake validity.
- **Clear the world** immediately deletes all submissions and hides demos on every screen.

Backend backups require a matching retention policy: a backup made before cleanup may still contain drawings and names.

## Project development

The repository can be developed with standard local tooling. Its connected Lovable project is optional for operating a self-hosted installation.

## License

StoryWorld Live is open source software released under the [MIT License](LICENSE).

You may copy, modify, redistribute, and operate this software, including for commercial use, as long as the copyright notice and license text stay with it. No patent grant is implied beyond the license text, and the software comes with no warranty.

This covers the application source, the character line art and sample artwork, and everything in `docs/`.

## Third-party materials

Bundled and referenced materials keep their own licenses, all permissive:

| Material                                                                                     | License                                          |
| -------------------------------------------------------------------------------------------- | ------------------------------------------------ |
| npm dependencies (React, TanStack, Radix, Tailwind, Supabase client, `qrcode`, and the rest) | MIT, ISC, Apache-2.0, BSD-2/3-Clause, or MPL-2.0 |
| `@lovable.dev/vite-tanstack-config` (development build tooling)                              | MIT                                              |
| Fredoka and Plus Jakarta Sans web fonts, loaded from Google Fonts                            | SIL Open Font License 1.1                        |
| `caniuse-lite` (transitive browser-support data)                                             | CC-BY-4.0                                        |

The fonts are loaded at runtime from Google Fonts rather than bundled; a self-hosted installation may vendor them under the SIL Open Font License.
