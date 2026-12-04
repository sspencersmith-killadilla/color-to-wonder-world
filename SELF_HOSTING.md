# Self-hosting StoryWorld Live

The complete standalone installation guide now lives at:

**[docs/SELF_HOSTING.md](docs/SELF_HOSTING.md)**

It covers Docker Compose and Node.js installation, backend setup, environment variables, HTTPS, QR-code addressing, scheduled privacy deletion, security, backups, upgrades, recovery, multiple branches, monitoring, troubleshooting, and uninstallation.

For staff and family instructions, use **[docs/USER_MANUAL.md](docs/USER_MANUAL.md)**.

## Short Docker path

After preparing the backend and applying every migration in `drizzle/migrations/` in numeric order:

```sh
cp self-host/.env.example .env
# Edit .env with real private values, then:
docker compose up -d --build
```

The Compose file starts the web app on port 8080 and an hourly privacy-cleanup caller. Read the full guide before exposing the service to families or staff.
