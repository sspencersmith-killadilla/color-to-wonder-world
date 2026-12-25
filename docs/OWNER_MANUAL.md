# StoryWorld Live site owner manual

## Owner page and privacy

Open `https://storyworldlive.shrinkify.org/owner`. Bookmark this link: it is deliberately not linked from public or staff navigation. Enter the separate owner password saved in the secure setup form. Library staff PINs do not unlock this page.

The password is checked on the server and is never included in page code. An encrypted, HTTP-only session keeps the page unlocked for up to eight hours, including refreshes. Tap **Lock owner page** when finished, especially on a shared computer. Each directory read, PIN reset and removal checks owner access independently.

Ordinary staff pages remain limited to their own library. The owner page does not expose coloring photographs, patron names or approval queues.

## Library directory and links

**Libraries** lists up to 50 libraries per page, with their name, web name, Active or Removed state and, for active libraries, how many drawings were scanned in the last 30 days (a count only; owners cannot see any library's drawings or names). Removing a library also deletes its report numbers. Use **Previous** and **Next** for additional pages. Removed libraries are shown for clarity but have no active management controls.

**Copy staff link** copies `/staff?city=WEB_NAME`. **Copy TV link** copies `/world?screen=WEB_NAME-main`. A library may have additional screens managed by its own staff. These buttons do not reveal its PIN.

New libraries still create themselves using **Set up your library** at `/get-started`. The one-library-per-network-per-hour limit still applies; the owner page does not bypass it or create libraries.

## Reset another library's staff PIN

1. Confirm the request comes from that library's administrator.
2. In its card, enter a new PIN of 4–12 digits in **New staff PIN**.
3. Tap **Reset staff PIN**.
4. Wait for the confirmation, then share the new PIN privately. Send the staff link separately.

Existing saved staff credentials will fail at their next server request. Staff must unlock with the new PIN. The owner page never displays the old PIN. The founding library uses its configured staff secret instead of a city PIN and is not listed for these operations.

## Remove a library

Use **Archive** in the library's own staff screen or world tools for temporary changes. **Remove library** on the owner page is different: it retires the workspace and cannot be undone here.

1. Verify the library has finished using the site and understands that today's drawings and names will be deleted.
2. Tap the trash button on its card.
3. Read the confirmation and choose **Remove library**, or **Keep library** to cancel.
4. Wait for **Library removed**.

Its screens become unavailable, stored drawing cutouts and their records are deleted, and its staff PIN stops working. Keepsake links expire when the associated drawing records are deleted. Its existing web name remains reserved. Other libraries are unchanged. The founding library cannot be removed.

If removal fails, do not assume completion: retry from the owner page. Screen links may already be disabled, but the library remains Active until cleanup succeeds. Picture deletion failures stop cleanup rather than silently discarding their records.

## Archives in staff portals

Staff can archive and restore coloring sheets, built-in or uploaded worlds, and screens for their own library only.

- **Worlds:** archive hides the world from new selection. Existing TVs keep their current world, artwork and area paths. Restore from **Archived worlds**.
- **Screens:** archive retains settings, original links and drawings but makes scan and sheet links unavailable. Restore from **Archived screens**. At least one screen must remain active.
- **Coloring sheets:** archive hides new print/scanner choices without deleting artwork; restore from **Archived sheets**.

Nightly drawing deletion continues for archived screens. Restoring never recovers drawings already deleted at closing.

## Password and hosting configuration

Lovable Cloud securely stores `OWNER_PASSWORD` and `OWNER_SESSION_SECRET`; do not put real values in code or a committed file. Change the owner password through the secure secret settings when needed. It must be at least 12 characters and different from the founding staff PIN. Changing it invalidates existing owner sessions at their next request. Rotating the session encryption key also invalidates them.

For self-hosting, set both values in your private deployment environment using `self-host/.env.example` as a list of variable names. Generate a private encryption key of at least 32 characters locally, preferably 64. Keep the owner password separate from every library staff PIN. Missing or invalid configuration denies owner access rather than granting it.

After changing secrets or application code on Lovable Cloud, publish the app so the published domain uses the new configuration. For self-hosting, restart the application with the updated private environment. No email account or user profile is needed for this password-only owner gate.

## Troubleshooting

- **Owner password rejected:** use the password you saved for owner access, not your staff PIN. Check secret configuration and publish after changes.
- **Library list fails:** unlock the page again; expired sessions do not grant directory access.
- **PIN reset fails:** confirm the library is Active and the new PIN is 4–12 digits, then retry.
- **Removal fails:** retry; no completion message means cleanup has not finished.
- **Screen says unavailable:** restore the archived screen from that library's staff page. Removed screens or removed libraries cannot be restored here.
