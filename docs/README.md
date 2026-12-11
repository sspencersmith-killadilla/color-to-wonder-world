# StoryWorld Live documentation

StoryWorld Live turns a child's printed coloring sheet into an animated character on a shared library display. The scanning device does the image cleanup; the server stores only the finished transparent cutout and an optional first name.

No Lovable account, Lovable hosting, AI service, or paid image-processing service is required to run your own copy.

## Choose a guide

| Guide                                                    | Audience                                              | What it covers                                                                                                                                                     |
| -------------------------------------------------------- | ----------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| [Owner manual](OWNER_MANUAL.md) | Site owner only | Separate password, library directory, private staff PIN resets and confirmed library removal |
| [Staff manual](STAFF_MANUAL.md) | Library staff and volunteers | Step-by-step dashboard guide, approvals, screens, worlds, sheets, daily routines, and hosting other cities — including libraries signing themselves up |
| [User manual](USER_MANUAL.md)                            | Librarians, library staff, volunteers, and caregivers | Room setup, printing, scanning, approvals, multiple TVs, custom sheets and worlds, daily opening/closing, privacy, and troubleshooting                             |
| [Self-hosting and administration guide](SELF_HOSTING.md) | IT staff, system administrators, and library partners | Docker and Node installation, backend setup, environment variables, HTTPS, scheduled privacy cleanup, security, backups, upgrades, recovery, and multiple branches |

## Recommended reading order

### For a library preparing a launch

1. Read [Room and device setup](USER_MANUAL.md#2-room-and-device-setup).
2. Have IT complete [Docker installation](SELF_HOSTING.md#5-recommended-installation-docker-compose).
3. Complete the [first-run acceptance test](USER_MANUAL.md#4-first-run-acceptance-test).
4. Train staff with [Daily opening checklist](USER_MANUAL.md#5-daily-opening-checklist) and [Approving and managing drawings](USER_MANUAL.md#9-approving-and-managing-drawings).
5. Keep [Troubleshooting](USER_MANUAL.md#15-troubleshooting) available at the service desk.

### For a technical evaluator

- [Architecture and data flow](SELF_HOSTING.md#2-architecture-and-data-flow)
- [Requirements](SELF_HOSTING.md#3-requirements)
- [Security checklist](SELF_HOSTING.md#10-security-checklist)
- [Privacy cleanup](SELF_HOSTING.md#9-privacy-cleanup-and-data-retention)
- [Backups, upgrades, and recovery](SELF_HOSTING.md#11-backups-upgrades-and-recovery)

## Source documents

These files are versioned with the application. When upgrading StoryWorld Live, use the documentation from the same source revision as the code.

## License

StoryWorld Live is open source under the [MIT License](../LICENSE). You may copy, modify, redistribute, and operate it, including commercially, provided the copyright and license notice are kept with the software. Third-party fonts and packages keep their own licenses, listed in the [repository README](../README.md#third-party-materials).
