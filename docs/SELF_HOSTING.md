# Self-hosting and administration guide

This guide explains how a library, city, or partner can run StoryWorld Live from the source repository without a Lovable account or Lovable hosting.

It covers a production installation, not just a development preview. Commands assume a Linux server and a user with Docker or Node administration privileges. Adapt paths, service managers, and firewall commands to your environment.

For daily staff operation, see the [User manual](USER_MANUAL.md).

## Contents

1. [What independent hosting means](#1-what-independent-hosting-means)
2. [Architecture and data flow](#2-architecture-and-data-flow)
3. [Requirements](#3-requirements)
4. [Prepare the backend](#4-prepare-the-backend)
5. [Recommended installation: Docker Compose](#5-recommended-installation-docker-compose)
6. [Alternative installation: Node.js without Docker](#6-alternative-installation-nodejs-without-docker)
7. [Network, addresses, QR codes, and HTTPS](#7-network-addresses-qr-codes-and-https)
8. [First-run configuration and verification](#8-first-run-configuration-and-verification)
9. [Privacy cleanup and data retention](#9-privacy-cleanup-and-data-retention)
10. [Security checklist](#10-security-checklist)
11. [Backups, upgrades, and recovery](#11-backups-upgrades-and-recovery)
12. [Multiple screens, sites, and branches](#12-multiple-screens-sites-and-branches)
13. [Monitoring and logs](#13-monitoring-and-logs)
14. [Administrator troubleshooting](#14-administrator-troubleshooting)
15. [Configuration reference](#15-configuration-reference)
16. [Uninstallation](#16-uninstallation)

## 1. What independent hosting means

A standalone installation uses:

- this repository's web application;
- a Supabase-compatible backend providing PostgreSQL, PostgREST, Storage, and Realtime; and
- an hourly caller for the privacy-cleanup endpoint.

The backend can be hosted by Supabase or run on premises using the official self-hosted Supabase Docker stack. In either case, no Lovable runtime service is needed.

Some package and environment names retain historical `Lovable` labels. For example, `LOVABLE_CRON_SECRET` is simply the local secret shared by the app and your cleanup scheduler. It does not connect the installation to Lovable.

The source includes a Lovable-related development build package and error-reporting integration, but normal operation does not require a Lovable login, project, API key, or hosted deployment.

The code in this repository is released under the [MIT License](../LICENSE): any library may copy, modify, redistribute, and run it, including commercially, with no permission to request. The documentation, character line art, and sample artwork are covered by the same license.

## 2. Architecture and data flow

```text
 Printed sheet
      |
      v
 Tablet / phone browser
 - perspective correction
 - lighting normalization
 - paper and speck removal
 - color adjustment
      |
      | finished transparent PNG + optional first name only
      v
 StoryWorld Live web server
 - validates submissions
 - checks staff PIN on every staff operation
 - writes database rows and private cutout files
      |
      +--------------------+---------------------+
      |                    |                     |
      v                    v                     v
 PostgreSQL            Private Storage        Realtime
 scans and settings    cutouts bucket         data-free change signal
      |                    |                     |
      +--------------------+---------------------+
                           |
                           v
                    TV browser (/world)
             refetches public-safe world state
```

### Important boundaries

- Original camera photos are not sent to StoryWorld Live by the application.
- The browser uploads only the finished PNG cutout and an optional first name.
- Patrons do not receive direct table access. Server functions use the privileged backend key.
- The `cutouts` storage bucket is private. The server creates temporary signed image URLs.
- Realtime messages contain no drawing, name, scan ID, or settings payload. They are only a doorbell that tells browsers to refetch.
- Staff authentication is a shared PIN, not individual staff accounts.
- A single installation supports multiple screens. Separate branches should normally use separate installations and backends.

## 3. Requirements

### Application host

Recommended:

- Linux computer or virtual machine that stays on during library hours;
- 2 CPU cores and 4 GB RAM for a small branch installation, excluding the backend;
- Docker with the Compose plugin;
- a reliable network connection to the TVs, scanners, and backend; and
- enough disk space for the application image and logs.

The application itself is lightweight. Image processing happens on the scanner, not the server. A self-hosted Supabase stack has additional requirements documented by Supabase.

### Backend

A complete Supabase deployment must provide:

- PostgreSQL;
- PostgREST;
- Storage;
- Realtime with database broadcast support; and
- the API gateway that exposes these services at `SUPABASE_URL`.

PostgreSQL alone is not sufficient.

Choose one:

1. **Hosted backend:** Create a Supabase project and use its API URL and keys. This is simpler but sends cutouts and names to that provider.
2. **On-premises backend:** Run the official self-hosted Supabase Docker stack on library-controlled infrastructure. This can keep drawings on the local network.

Follow the official installation and key-generation documentation for the backend version you deploy:

- [Supabase self-hosting with Docker](https://supabase.com/docs/guides/self-hosting/docker)
- [Supabase API keys](https://supabase.com/docs/guides/api/api-keys)

Configure the backend before applying StoryWorld Live's migrations, because the migrations create Storage and Realtime-related objects.

### Room devices

- TV browser or connected stick/mini PC;
- scanner tablet/phone with a camera;
- staff browser;
- printer; and
- network access to the application and backend addresses.

### Software for direct installation

If not using Docker:

- Bun 1.x for installing dependencies and building;
- Node.js 22 for running the built server; and
- a process manager such as systemd.

### Source code

Clone the repository and choose a release or commit your library intends to run:

```sh
git clone <your-repository-url> storyworld-live
cd storyworld-live
```

If receiving a source archive instead, extract it and run all commands from the project root.

## 4. Prepare the backend

### 4.1 Collect the API address and keys

You need:

| Value          | Example form                                                 | Exposure                                 |
| -------------- | ------------------------------------------------------------ | ---------------------------------------- |
| API URL        | `https://backend.example.org` or `http://supabase-host:8000` | Used by browsers and server              |
| Public key     | Anon JWT or publishable key                                  | Embedded in browser code; not a password |
| Privileged key | `service_role` JWT or secret key                             | Server only; bypasses row-level security |

Use the backend's actual values. Do not invent keys or copy example placeholders into production.

For a traditional self-hosted Supabase installation, the public key is usually the `anon` JWT and the privileged key is the `service_role` JWT. Newer hosted key systems may provide publishable and secret keys instead. The application accepts either style supported by its backend client.

### 4.2 Apply database migrations

Run every file in `drizzle/migrations/` in numeric order, exactly once. Apply them to the PostgreSQL database behind your Supabase deployment, not to the web application database or a different project.

Using the SQL editor:

1. Open `0000_migration.sql` and run it.
2. Continue through `0001`, `0002`, `0003`, `0004`, and `0005` in order.
3. When upgrading to a later source version, apply only migrations that have never run on this backend.

Using `psql`:

```sh
export DATABASE_URL='postgresql://postgres:YOUR_PASSWORD@DATABASE_HOST:5432/postgres'
for file in drizzle/migrations/*.sql; do
  echo "Applying $file"
  psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f "$file" || exit 1
done
unset DATABASE_URL
```

The shell glob sorts the numbered migration files in the required order for this repository. Stop on the first error and resolve it before continuing. Do not blindly rerun already-applied migrations; several contain non-idempotent `CREATE TABLE` and `ALTER TABLE` statements.

Keep a record of the last migration applied to each installation.

### 4.3 Create private cutout storage

After all migrations, run:

```sh
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f self-host/storage-setup.sql
```

Or run `self-host/storage-setup.sql` in the SQL editor.

This creates a private bucket named `cutouts`. Do not make it public.

### 4.4 Verify the schema

The backend should contain these application tables:

- `public.scans`
- `public.world_settings`
- `public.custom_characters`
- `public.custom_worlds`
- `public.screens`

It should also have the private `cutouts` bucket and the `public.ring_world()` trigger function used by application-table triggers.

Row-level security is enabled on application tables. Deliberately, there are no anonymous or authenticated table policies for patron reads or staff management; the server performs those operations with the privileged key.

## 5. Recommended installation: Docker Compose

The supplied Compose file starts:

- `app`: the StoryWorld Live web server on port 8080; and
- `cleanup`: an hourly caller for nightly privacy deletion.

### 5.1 Create the private environment file

From the project root:

```sh
cp self-host/.env.example .env
chmod 600 .env
```

Edit `.env`:

```dotenv
SUPABASE_URL=https://backend.example.org
SUPABASE_PUBLISHABLE_KEY=YOUR_PUBLIC_ANON_OR_PUBLISHABLE_KEY
SUPABASE_SERVICE_ROLE_KEY=YOUR_PRIVILEGED_SERVICE_OR_SECRET_KEY
STAFF_PIN=USE_A_PRIVATE_STAFF_PIN
LOVABLE_CRON_SECRET=USE_A_LONG_RANDOM_SECRET
```

Generate the cleanup secret locally, for example:

```sh
openssl rand -hex 32
```

Use a unique value and put it only in `.env`. The Compose file passes it to both the app and cleanup containers.

Choose a staff PIN that staff can enter on the dashboard. Six or more digits are recommended. The application accepts a string, so a longer PIN or passphrase is also possible.

**Never commit `.env` or real keys to a public repository.** Check your fork's ignore rules before running `git add`. The privileged key and cleanup secret must not appear in screenshots, tickets, chat, or logs.

### 5.2 Build and start

```sh
docker compose up -d --build
```

The Docker build injects `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` into browser code as `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`. The privileged key is used only at runtime and is not a build argument.

Check startup:

```sh
docker compose ps
docker compose logs --tail=100 app
docker compose logs --tail=30 cleanup
```

Open:

```text
http://SERVER_ADDRESS:8080/
```

If the server has a firewall, allow the required devices to reach TCP port 8080, or place the app behind a reverse proxy as described below.

### 5.3 Restart or stop

```sh
docker compose restart app
docker compose restart cleanup
docker compose down
```

`docker compose down` stops the application but does not delete backend database rows or cutout files. Privacy cleanup still needs to run or be performed manually.

### 5.4 Change configuration

After changing `.env`:

```sh
docker compose up -d --build app
docker compose up -d --force-recreate cleanup
```

A public backend URL or public key change requires rebuilding the app because those values are embedded in browser code. A staff PIN, privileged key, or cleanup secret change requires recreating the relevant containers; rebuilding is safe but not always necessary.

If rotating the cleanup secret without downtime, the app also accepts `LOVABLE_CRON_SECRET_PREVIOUS` during transition. Set the previous value temporarily, update the scheduler to the new secret, verify cleanup authentication, and then remove the previous variable.

## 6. Alternative installation: Node.js without Docker

Use this route when Docker is unavailable.

### 6.1 Install and build

From the project root:

```sh
bun install --frozen-lockfile
```

Build with the public backend values and the Node server target:

```sh
VITE_SUPABASE_URL='https://backend.example.org' \
VITE_SUPABASE_PUBLISHABLE_KEY='YOUR_PUBLIC_KEY' \
NITRO_PRESET=node-server \
bun run build
```

This produces `.output/server/index.mjs` and its assets.

The public URL and key are compiled into browser assets. Rebuild whenever either changes.

### 6.2 Run the server

Provide runtime values in the service environment, not in a world-readable shell history or public unit file:

```sh
SUPABASE_URL='https://backend.example.org' \
SUPABASE_PUBLISHABLE_KEY='YOUR_PUBLIC_KEY' \
SUPABASE_SERVICE_ROLE_KEY='YOUR_PRIVILEGED_KEY' \
STAFF_PIN='YOUR_STAFF_PIN' \
LOVABLE_CRON_SECRET='YOUR_LONG_RANDOM_SECRET' \
NODE_ENV=production \
HOST=0.0.0.0 \
PORT=8080 \
node .output/server/index.mjs
```

For production, configure a systemd service or another supervisor to:

- start after the network is available;
- restart on failure;
- load secrets from a root-only environment file;
- run with an unprivileged service account;
- write logs to the system journal; and
- start on boot.

Test the exact service configuration before relying on it in a public room.

### 6.3 Schedule privacy cleanup without the Compose sidecar

Run this request every hour:

```sh
curl --fail --silent --show-error \
  --request POST \
  --header "Authorization: Bearer ${LOVABLE_CRON_SECRET}" \
  "http://127.0.0.1:8080/api/public/nightly-cleanup"
```

Use cron, systemd timers, Windows Task Scheduler, or another trusted scheduler. Do not expose the cleanup secret in a public URL query string.

A systemd timer is preferable to a long-running shell loop because it provides logs, dependencies, and restart policy. The supplied Docker Compose file already provides the hourly caller; do not add a second caller unless you want redundant checks. The cleanup operation is safe to call more than once per day.

### 6.4 Local development

Development needs both runtime variables and browser-prefixed variables. Add these to your private local environment:

```dotenv
VITE_SUPABASE_URL=https://backend.example.org
VITE_SUPABASE_PUBLISHABLE_KEY=YOUR_PUBLIC_KEY
```

Also supply the five variables from `self-host/.env.example`, then run:

```sh
bun install
bun run dev
```

Use `bun run test` for the automated tests and `bun run build` with the production variables before packaging a deployment.

## 7. Network, addresses, QR codes, and HTTPS

### 7.1 Use an address every device can reach

Sheet QR codes are generated from the address in the browser used to print or download coloring sheets. If staff open:

```text
http://localhost:8080/templates
```

the sheet's QR code will also contain `localhost`, which means the phone itself—not the library server. The QR code will not work for families.

Instead, open Coloring Sheets through a stable address such as:

```text
https://storyworld.library.example.org/templates?screen=main
```

or, for a controlled local network:

```text
http://192.168.1.50:8080/templates?screen=main
```

Use a DNS name or reserved address so the QR destination does not change unexpectedly.

### 7.2 Backend reachability

Both the server and room browsers need access to `SUPABASE_URL`:

- the server uses database, storage, and administrative APIs;
- TVs use the public key and Realtime connection;
- scanners submit through the app server, but still load public catalog data through app functions; and
- keepsake phones need access to the app's public address and signed storage URLs.

For a fully local installation, keep the backend API address resolvable on the library network. Do not use a backend URL that only the application container can resolve while browsers cannot.

### 7.3 HTTPS

HTTPS is strongly recommended for any address used by families and staff. It protects the staff PIN and optional first names in transit and is required by some browser capabilities outside localhost.

A typical deployment is:

```text
Internet or library LAN
          |
          v
 HTTPS reverse proxy, port 443
          |
          v
 StoryWorld Live app, port 8080
```

Configure the reverse proxy to pass the original Host and forwarding headers and to support normal streaming HTTP responses. Realtime WebSocket connections go to `SUPABASE_URL`, so a self-hosted backend gateway must also proxy WebSockets correctly.

After enabling HTTPS, update `SUPABASE_URL` if the backend address changes, rebuild the app, and reprint sheets from the HTTPS Coloring Sheets address so their QR codes update.

### 7.4 Firewall guidance

- Expose only the app HTTP/HTTPS ports needed by room devices.
- Expose the backend API gateway only to networks that need it.
- Do not expose PostgreSQL directly to public networks.
- Do not expose Storage administration or privileged keys.
- If families use their own phones on guest Wi-Fi, confirm that guest isolation still permits access to the intended app and backend addresses.

## 8. First-run configuration and verification

### 8.1 Staff setup

1. Open `https://YOUR_APP_ADDRESS/staff`.
2. Enter the configured staff PIN.
3. Set the library time zone.
4. Set **Delete all scans each night at** to the library's closing time.
5. Set **Nightly TV reload**; the default is 03:00.
6. Choose approval mode. It defaults to on.
7. Set the character minute limit. It defaults to 5; 0 means no time limit.
8. Set the per-area cap. It defaults to 0; 0 means no cap.
9. Leave sound off until the room is ready.
10. Add and name any additional screens.

### 8.2 TV setup

For each screen:

1. Use its staff-card **Open TV** link.
2. Tap **Start display**.
3. Confirm that the scene fills the display.
4. Print from `/templates?screen=SCREEN_ID` and confirm the sheet's QR opens the scanner for that same screen and character. The TV has no scanner QR.
5. Confirm that the small connection dot becomes green.
6. Turn demo characters on or off as desired.

### 8.3 End-to-end test

1. Print a built-in sheet.
2. Color part of it and scan the QR on the sheet printed for the intended screen.
3. Verify that the original photo is not uploaded by inspecting the browser's network requests if your policy requires technical confirmation.
4. Confirm that the cleaned character reaches the approval queue or TV.
5. Approve it if needed.
6. Confirm the optional name appears below the character.
7. Hide/show the name from Staff.
8. Open the keepsake QR on a phone and save the PNG.
9. Remove the drawing and confirm that its keepsake expires.
10. Submit another test, then use **Clear the world** and confirm that all screens are empty of patron characters and demos.
11. Re-enable demos per screen.

### 8.4 Cleanup test

Test without waiting for nighttime:

1. Create a disposable test scan.
2. In the staff dashboard, temporarily set the cleanup time to a time already passed in the library time zone.
3. Ensure `last_cleanup_date` has not already recorded cleanup for today. On a new installation it is empty; if cleanup already ran, use a test backend or wait until the next local day rather than manually weakening production controls.
4. Call the authenticated cleanup endpoint.
5. Confirm that the test scan and its keepsake are gone.
6. Restore the real closing time.

A successful response when cleanup runs has this shape:

```json
{ "ran": true, "removed": 1 }
```

When it is not yet due, it returns:

```json
{ "ran": false }
```

## 9. Privacy cleanup and data retention

### What is deleted

Nightly cleanup deletes:

- every `scans` row;
- every stored transparent cutout in those rows;
- every stored optional first name;
- all pending and approved submissions; and
- the validity of every keepsake link.

It does not remove:

- built-in or custom coloring sheets;
- uploaded worlds;
- screen definitions;
- staff settings; or
- the cleanup schedule.

### When it runs

The cleanup caller invokes the endpoint every hour. The endpoint compares:

- the current time in `world_settings.timezone`;
- `world_settings.cleanup_time`; and
- `world_settings.last_cleanup_date`.

It deletes once per local date on the first check at or after cleanup time. If the server or scheduler is off at closing, cleanup runs the next time the endpoint is called after that time.

### Immediate deletion

Staff can trigger complete deletion from **Clear the world**. This also hides demo characters on every screen. Rejecting or removing one scan deletes just that drawing and its cutout.

### Backups and retention

A backup made before cleanup can contain drawings and names even after the live system is cleaned. Treat backend backups as sensitive and define a short retention period consistent with library policy. If the privacy promise is same-day deletion with no retained copies, avoid backups that include `scans` and the `cutouts` bucket, or ensure those backups are securely destroyed within the promised period.

## 10. Security checklist

### Required

- [ ] Use a unique private staff PIN.
- [ ] Use a long random cleanup secret.
- [ ] Keep `.env` and service environment files readable only by administrators.
- [ ] Never expose `SUPABASE_SERVICE_ROLE_KEY` in browser code, screenshots, logs, or tickets.
- [ ] Keep the `cutouts` bucket private.
- [ ] Keep row-level security enabled.
- [ ] Do not add broad anonymous `SELECT`, `UPDATE`, or `DELETE` policies to application tables.
- [ ] Use HTTPS when devices traverse untrusted networks.
- [ ] Keep Node, Docker, the backend, browsers, and dependencies patched.
- [ ] Restrict backend administration to named IT administrators.
- [ ] Confirm that guest Wi-Fi cannot reach unrelated backend management interfaces.
- [ ] Test restore and cleanup procedures before launch.

### Staff PIN limitations

The shared PIN is intentionally simple and has no per-user audit trail. Every staff server function verifies it, and wrong guesses receive a short delay, but this is not a replacement for organizational identity management.

For higher-risk deployments:

- limit `/staff` to a staff network at the reverse proxy;
- use a longer passphrase;
- rotate it when staff change roles; and
- consider adding authenticated individual staff accounts as a separate development project.

Do not place the PIN in a URL, QR code, source file, or printed patron instructions.

### Public endpoint

`POST /api/public/nightly-cleanup` is publicly routable but requires the cleanup Bearer secret. Requests without a valid secret return 401. If no current secret is configured, the endpoint returns a server configuration error rather than performing cleanup.

### Content safety

Staff-uploaded character SVGs are stored as base64 data and displayed through SVG image embedding rather than injected as executable markup. Still, only accept uploads through staff controls and use artwork from trusted sources.

## 11. Backups, upgrades, and recovery

### 11.1 What to back up

For rebuilding the room experience, the valuable persistent configuration is:

- `world_settings`;
- `screens`;
- `custom_characters`;
- `custom_worlds`;
- source revision and applied migration list; and
- environment variable names, with secrets stored separately in a password manager.

The scans and cutouts are intentionally ephemeral.

A configuration-only SQL export can be made with:

```sh
pg_dump "$DATABASE_URL" \
  --data-only \
  --table=public.world_settings \
  --table=public.screens \
  --table=public.custom_characters \
  --table=public.custom_worlds \
  --file=storyworld-config.sql
unset DATABASE_URL
```

Protect this file: custom content and operational settings may still be sensitive. A configuration-only export does not include the `cutouts` bucket.

Restoring data-only dumps requires reconciling rows created by migrations, especially `world_settings` and the Main screen. Test restoration on a separate backend first. Do not run an untested data dump over a production installation during public hours.

### 11.2 Backend backup

Use your backend provider's supported backup system or PostgreSQL tooling. If backing up the entire database and Storage:

- schedule backups after nightly cleanup where practical;
- encrypt them;
- restrict access;
- document their deletion period; and
- practice a full restore on an isolated backend.

Remember that database backup alone does not include files in Storage unless your backend backup system explicitly includes them.

### 11.3 Upgrade procedure

1. Read the new source revision's documentation and migration list.
2. Record the currently running commit and last applied migration.
3. Make a tested backend backup or configuration export.
4. Schedule the upgrade outside public hours.
5. Update the source on the application host.
6. Apply only new SQL migrations in numeric order.
7. Re-run `self-host/storage-setup.sql` only when instructed; its bucket creation is safe to repeat.
8. Rebuild and restart:

```sh
docker compose up -d --build
```

9. Check app and cleanup logs.
10. Run the end-to-end scan, approval, TV, keepsake, and deletion tests.

Do not assume a code rollback can undo a database migration. Restore a compatible database backup only under a tested recovery plan.

### 11.4 Recovery on a replacement server

1. Install Docker and Compose.
2. Restore or prepare the backend and apply all migrations in order on a new backend.
3. Restore configuration using the tested procedure for your backup format.
4. Ensure the private `cutouts` bucket exists.
5. Clone the same source revision used by the backup, or a compatible newer revision with its migrations applied.
6. Create a new `.env` from `self-host/.env.example` and fill in secrets from the library's password manager.
7. Start the app and cleanup service.
8. Update DNS if the server address changed.
9. Reopen every TV through the correct public URL and reprint sheets if the public address changed.
10. Run the complete acceptance test before admitting submissions.

### 11.5 Credential rotation

**Staff PIN:** Change `STAFF_PIN`, restart/recreate the app, then have staff lock and sign in again.

**Cleanup secret:** Use `LOVABLE_CRON_SECRET_PREVIOUS` during transition if needed, recreate the app, update the scheduler, test an authenticated call, and remove the previous value.

**Privileged backend key:** Rotate using the backend's supported process. Update the server environment, recreate the app, and verify submissions and staff operations. Never put the old or new key in browser build arguments.

## 12. Multiple screens, sites, and branches

### Multiple TVs in one installation

Use **Screens** on the staff dashboard. Each screen has:

- its own `/world?screen=...` display URL;
- its own scanner destination;
- its own world theme;
- its own demo-character switch; and
- its own set of displayed submissions.

Approval mode, sound, character time limit, per-area cap, and character-to-world rules are room-wide settings for that installation.

### Separate rooms with shared administration

Additional screens work well when one staff team manages all TVs and wants one catalog and one cleanup policy.

### Separate branches

Run one application and backend per branch when branches need:

- different staff PINs;
- independent administrators;
- separate catalogs;
- separate privacy settings;
- separate network availability; or
- no shared backend failure domain.

Do not point unrelated branches at one backend unless shared data and administration are intentional.

## 13. Monitoring and logs

### Docker health checks

```sh
docker compose ps
docker compose logs --since=1h app
docker compose logs --since=1h cleanup
curl --fail --silent http://127.0.0.1:8080/ >/dev/null
```

For a public HTTPS deployment, also check the public URL and certificate expiry.

### Cleanup monitoring

The Compose cleanup container logs failed curl calls but intentionally keeps looping. Monitor it rather than assuming a running container proves successful cleanup.

Check periodically that:

- the cleanup container or external scheduler is running;
- authenticated calls succeed;
- the app returns `ran:false` before closing and performs deletion after closing;
- the configured time zone is correct; and
- test keepsakes expire after deletion.

### TV status

The TV shows only a small connection dot. It polls world data and refetches after Realtime reconnection. A green dot indicates the current client-side connection state; it is not a full server health monitor.

### Log privacy

Do not log cutout contents, names, privileged keys, the staff PIN, or cleanup secrets. Before sharing diagnostic logs, redact backend URLs if your library considers internal hostnames sensitive and confirm that no signed image URLs are included.

## 14. Administrator troubleshooting

### App reports missing backend environment variables

Confirm that the runtime service receives:

- `SUPABASE_URL`;
- `SUPABASE_PUBLISHABLE_KEY`; and
- `SUPABASE_SERVICE_ROLE_KEY`.

For browser errors, also confirm that `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` were supplied at build time. Rebuild after changing them.

### Staff PIN never works

- Verify `STAFF_PIN` in the app's runtime environment, not only in a developer shell.
- Recreate/restart the app after changing it.
- Have staff lock the page and sign in again.
- Do not print or log the PIN while diagnosing.

### Submissions fail while pages still load

Check, in order:

1. app-to-backend connectivity;
2. privileged backend key validity;
3. `public.scans` and `public.world_settings` presence;
4. private `cutouts` bucket presence;
5. Storage API availability;
6. database trigger errors; and
7. app logs.

The scanner retains its completed cutout for retry while the launch page remains open.

### TV does not update in real time

- Verify that the TV can reach `SUPABASE_URL` and establish Realtime WebSocket connections.
- Check reverse-proxy WebSocket support for a self-hosted backend.
- Confirm that migration triggers and `realtime.send` are available.
- Confirm that the small status dot changes after network restoration.
- Even if Realtime fails, the TV polls world data every 60 seconds; use that behavior to distinguish a broadcast problem from a complete backend outage.

### All TVs show the same submissions

Check the URL on each TV. Additional screens must use their own `/world?screen=...` link. Print sheets from `/templates?screen=...` for that same screen; families use the sheet's QR code. Plain `/world`, `/templates`, and `/scan` use Main.

### Wrong world changed

On Staff, select the intended screen in **Screens** and confirm its **Editing** badge before choosing a theme.

### Nightly cleanup does not delete

- Check the scheduler/container logs.
- Confirm that the endpoint is called hourly with `Authorization: Bearer ...`.
- Confirm that app and scheduler use the same cleanup secret.
- Check `world_settings.timezone`, `cleanup_time`, and `last_cleanup_date`.
- Call the endpoint manually with the secret and inspect the JSON response.
- Use **Clear the world** for immediate deletion while repairing the scheduler.

### Cleanup returns 401

The Bearer secret is missing or does not match either the current or previous accepted secret. Correct the scheduler or app environment. Do not disable endpoint authentication.

### Sheet QR code does not work on phones

The sheets were likely printed through `localhost`, a private hostname, or a guest-Wi-Fi-inaccessible address. Reopen Coloring Sheets using the URL families can reach and reprint the sheets with newly generated codes.

### Storage images fail but database rows exist

Confirm that the bucket is private rather than missing, Storage is running, and the privileged key can create signed URLs. Signed URLs are time-limited; refreshing the app should obtain fresh ones while the underlying scan still exists.

### Keepsake expired unexpectedly

Check whether the scan was rejected, removed, cleared, or cleaned up. Character time limits and per-area bumping alone do not delete a keepsake.

### Build or startup fails after an upgrade

- Confirm Bun and Node versions.
- Confirm that `NITRO_PRESET=node-server` is set for the standalone build.
- Apply only new migrations, in order.
- Review build/runtime logs without exposing secrets.
- Restore the previous compatible application revision only with a compatible database state.

## 15. Configuration reference

### Runtime environment

| Variable                       | Required           | Purpose                                                                           |
| ------------------------------ | ------------------ | --------------------------------------------------------------------------------- |
| `SUPABASE_URL`                 | Yes                | Backend API base URL used by the server and as a browser fallback                 |
| `SUPABASE_PUBLISHABLE_KEY`     | Yes                | Public anon/publishable key used by the browser fallback and server public client |
| `SUPABASE_SERVICE_ROLE_KEY`    | Yes                | Privileged server key for tables and private Storage                              |
| `STAFF_PIN`                    | Yes                | Shared secret checked by every staff server operation                             |
| `LOVABLE_CRON_SECRET`          | Yes                | Bearer secret for the hourly cleanup caller; no Lovable service involved          |
| `LOVABLE_CRON_SECRET_PREVIOUS` | No                 | Previous cleanup secret accepted during rotation                                  |
| `HOST`                         | Docker default set | Listen address; Docker image uses `0.0.0.0`                                       |
| `PORT`                         | Docker default set | App port; Docker image uses `8080`                                                |
| `NODE_ENV`                     | Docker default set | Docker image uses `production`                                                    |

### Build-time environment

| Variable                        | Required for standalone build | Purpose                                                       |
| ------------------------------- | ----------------------------- | ------------------------------------------------------------- |
| `VITE_SUPABASE_URL`             | Yes                           | Public backend URL embedded in browser assets                 |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Yes                           | Public key embedded in browser assets                         |
| `NITRO_PRESET`                  | Yes                           | Must be `node-server` for the supplied Docker/Node deployment |

Never use the privileged key as a `VITE_` variable or Docker build argument.

### Files

| Path                                       | Purpose                                                |
| ------------------------------------------ | ------------------------------------------------------ |
| `Dockerfile`                               | Builds the browser/server app and runs the Node server |
| `docker-compose.yml`                       | Runs the app and hourly cleanup caller                 |
| `self-host/.env.example`                   | Environment template without real secrets              |
| `self-host/storage-setup.sql`              | Creates the private `cutouts` bucket                   |
| `drizzle/migrations/*.sql`                 | Ordered database schema and trigger migrations         |
| `src/routes/api/public/nightly-cleanup.ts` | Authenticated cleanup endpoint                         |
| `docs/USER_MANUAL.md`                      | Staff and family operating instructions                |
| `docs/SELF_HOSTING.md`                     | This guide                                             |

## 16. Uninstallation

1. Stop accepting scans.
2. Use **Clear the world** or call the authenticated cleanup endpoint after it is due, and verify deletion.
3. Stop the application:

```sh
docker compose down
```

4. Remove application images and source only after confirming that no branch still uses them.
5. To delete all retained configuration and content permanently, remove the backend database and Storage according to the backend provider's documented procedure.
6. Revoke backend keys and remove DNS/firewall rules no longer needed.
7. Delete environment files, backups, and exported configuration according to library retention policy.

Stopping the app alone does not delete stored drawings or expire the backend data. Verify deletion explicitly.
