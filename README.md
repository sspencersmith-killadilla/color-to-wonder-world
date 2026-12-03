# Color To Wonder World

Build "StoryWorld Live", an interactive coloring-sheet scanner and shared animated world for the children's area of a public library. Kids color a printed sheet, a library tablet scans it, and their character comes to life on a large TV in the room.

This is PHASE 1: a working end-to-end test with 7 characters across 4 zones. Build it so more characters and world themes can be added later without restructuring.

### Technical rules
- No AI APIs, LLMs, or paid image or background-removal services anywhere.
- All image processing (crop, perspective correction, paper removal, color boost) runs on the scanning device in the browser using HTML5 Canvas and deterministic pixel math.
- Use Lovable Cloud only to sync scans between devices: store each finished transparent PNG cutout and push it to the TV in realtime. Store only the cutout, never the original camera photo.

### Setup in the room
- One TV runs `/world` full screen in a browser all day, unattended.
- One library-owned tablet runs `/scan` as a kiosk. Families may also use their own phones by scanning a QR code shown on the TV that opens `/scan`.
- Staff manage everything from `/staff`.

### Routes
1. `/` Home: big, friendly cards for "Scan Your Drawing", "Print Coloring Sheets", and "Watch the Live World". A small "Staff" link in the footer.
2. `/templates` Printable coloring sheets.
3. `/scan` Scanner wizard (tablet and phone).
4. `/world` Live shared display for the TV.
5. `/staff` Staff dashboard, protected by a staff PIN (set and stored securely, never hard-coded in the app).

### Phase 1 characters (7 only)
1. Tropical Fish (ocean zone)
2. Rocket Ship (space zone)
3. Ringed Planet (space zone)
4. Songbird (sky zone)
5. Brave Knight (kingdom zone)
6. Royal Princess (kingdom zone)
7. Friendly Dragon (kingdom zone)

The Rocket Ship and Ringed Planet are two separate sheets that share the Space zone.

The Knight, Princess and Dragon are three separate printable sheets that all populate the same shared Kingdom zone, so kids coloring different sheets see their characters together in one fantasy scene.

### `/templates`
- Each template is bold, thick black SVG line art suitable for crayons and markers, on an 8.5" x 11" page (A4 also works) with 4 thick black L-shaped corner brackets and a light dashed safe-zone frame.
- Each template has "Print Sheet" (`window.print()` with `@media print` CSS that prints only the framed sheet) and "Download PNG".
- Each has a "Test on the TV" button that fills the sheet with bright demo colors and sends it to `/world` through the same sync path as a real scan, so staff can test without paper.

### `/scan` 3-step wizard (huge, friendly buttons)
- **Step 1, Pick & Capture:** choose which of the 7 characters was colored, then take a photo (`capture="environment"`) or upload one.
- **Step 2, Line Up & Clean Up:**
  - A 4-corner crop overlay the user drags to the printed corner brackets, plus "Rotate 90°". Apply perspective correction to a flat, upright image.
  - Paper removal: auto-levels / white-balance normalization for warm lights and shadows, then turn bright, low-saturation paper pixels transparent with a smooth feathered alpha ramp so outlines and colors stay crisp without halos.
  - Two sliders, "Paper Cleanup" and "Color Vibrancy", with an instant live preview on a sky backdrop.
- **Step 3, Name & Launch:** optional first name (max 16 characters, letters only, with a basic word filter) and a big "Launch into the World!" button with confetti. Show a friendly "Your character is on its way!" message, or "A grown-up will add it soon!" when approval mode is on.
- After launch, the kiosk tablet automatically returns to Step 1 after 20 seconds and clears the previous photo and name from memory.
- If the connection is down, say so kindly and let them retry. Never lose a finished cutout silently.

### `/world` Live display (TV)
- One full-screen, edge-to-edge HTML5 Canvas "Wonderland" panorama with parallax layers: space and stars at the top, sky with drifting clouds, a Kingdom zone with a storybook castle, towers with fluttering flags, a drawbridge and rolling green castle grounds, and ocean with sunbeams at the bottom.
- Character motion:
  - **Fish:** swim in the ocean zone with a sine-wave tail wag, gentle bobbing, and rising bubbles.
  - **Rocket:** cruise diagonally through space with a glowing animated flame and a sparkle trail.
  - **Planet:** float slowly in the space zone with gentle rotation, a soft bob, and twinkling stardust around its ring. Planets drift more slowly than rockets and keep spaced apart so space doesn't get crowded.
  - **Space interactions:** rockets sometimes curve around a planet in a short loop-the-loop orbit before flying on.
  - **Songbird:** fly across the sky with wing-flap squash/shear and gentle swoops.
  - **Knight:** march and patrol along the castle grounds with a bouncy squash-and-stretch walk, occasional brave sword-raise poses, and little hops.
  - **Princess:** stroll and twirl along the castle grounds with a gentle bouncing walk, occasional spins, and sparkle trails.
  - **Dragon:** swoop through the sky above the castle with wing-beat deformation and occasional harmless puffs of golden sparkles.
  - **Kingdom interactions:** when a Knight and Princess pass near each other they pause and wave; when the Dragon flies low, ground characters look up and wave or cheer. Keep these brief, friendly and never scary.
- **Arrival:** when a new character arrives, show a spotlight, a celebration burst, and a floating nameplate ("Leo's Fish", or just "New Fish!" with no name) that fades after 10 seconds.
- **Tap/click:** a character spins or emits hearts and briefly shows its name.
- **Crowd:** smooth 60fps with at least 30 characters, gentle separation so they don't pile up. Above 35, the oldest drift off-screen to make room.
- Pre-load 9 sample characters (1 Fish, 1 Rocket, 1 Planet, 1 Songbird, 2 Knights, 2 Princesses, 1 Dragon) so the world never looks empty and the Kingdom feels lively from the start.
- A small, unobtrusive QR code in a corner that opens `/scan`.
- Sound: synthesized Web Audio chimes only, no audio files, and **muted by default**. Staff can turn sound on from `/staff`.

### Unattended-display reliability
- Use the Screen Wake Lock API to keep the TV awake. Include a "Start display" button that enters full screen and starts the wake lock, since browsers require one tap.
- Reconnect to realtime automatically after network drops, and catch up on any approved characters that arrived while disconnected. Never show an error screen on the TV; at most a tiny status dot.
- Reload the display once a night at a configurable time (default 3:00 AM local) to clear memory.
- Keep memory steady over a full day: release images for characters that leave the screen.
- Slowly drift the scene and UI positions over time to avoid burn-in.

### `/staff` dashboard (PIN protected)
- **Approval mode** toggle: when on, new scans wait in a queue with large thumbnails and names until staff tap Approve or Reject. When off, scans go straight to the TV. Default: on.
- **Live list** of characters currently on the TV, each with Remove and Hide name buttons that take effect immediately.
- **Clear the world** button (with a confirmation step) that removes all patron characters and keeps the samples.
- Sound on/off for the TV and nightly reload time.
- Today's count of scans.

### Privacy and data retention
- Collect only the artwork cutout and an optional first name. No accounts, emails, ages, photos of people, or device tracking.
- Never store the original camera photo.
- Automatically delete all scans and names every night at closing (configurable, default 9:00 PM local), and when staff press "Clear the world".
- Show a short plain-language note on `/scan`: "Your drawing and first name appear on the screen in the children's area today and are deleted tonight."
- Lock down database access rules so patrons can only submit new scans; only staff can approve, remove, or read the queue.

### Look and feel
Warm, joyful storybook-meets-museum-exhibit style: rounded type (Fredoka or Nunito, paired with Plus Jakarta Sans), sky teal, warm coral, and sunny gold, touch targets of at least 48px, no clutter, smooth micro-animations.

### Later phases (not now; structure the code for them)
More characters (Dog, Cat, Airplane, Car), switchable world themes (Ocean Reef, Outer Space, Enchanted Kingdom, Sunny Town), and automatic corner-bracket detection.

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://color-to-wonder-world.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/83245c73-328d-421d-b8dc-2ebd204e2914).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
