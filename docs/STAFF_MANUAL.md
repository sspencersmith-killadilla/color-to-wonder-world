# StoryWorld Live — Staff Manual

This manual is for library staff and volunteers who run StoryWorld Live day to day. It explains every part of the staff dashboard, how to run the activity with families, and how to host other cities or library systems on the same site.

Public site: **https://storyworldlive.shrinkify.org**

---

## Contents

1. What StoryWorld Live is
2. The pages and who uses them
3. Signing in to the staff dashboard
4. The Approvals tab
5. The Settings & worlds tab
6. Screens (multiple TVs and rooms)
7. Worlds (built-in and uploaded backgrounds)
8. Characters and coloring sheets
9. Printing sheets and the sheet QR code
10. Helping a family scan a drawing
11. The take-home keepsake
12. Daily opening routine
13. Daily closing and privacy
14. Multi-city: hosting other libraries on this site
15. Running StoryWorld as a city (not the main site)
16. Troubleshooting
17. Quick-reference card
18. The Reports tab

---

## 1. What StoryWorld Live is

Children color a printed sheet. A grown-up scans it with a phone or tablet. The device straightens the photo, removes the paper, and sends only the finished cut-out character (and an optional first name) to the TV, where it joins an animated world.

Privacy promises you can repeat to families:

- The original camera photo never leaves the phone or tablet.
- We keep only the cut-out drawing and an optional first name. No accounts, emails, ages, or photos of people.
- Everything is deleted every night at closing time, and immediately when staff clear the world.

## 2. The pages and who uses them

| Page | Address | Who uses it |
| --- | --- | --- |
| Home | `/` | Everyone |
| Coloring sheets | `/templates?screen=SCREEN_ID` | Staff (to print) |
| Scanner | `/scan` (opened by the QR code on each sheet) | Families, kiosk tablet |
| TV display | `/world?screen=SCREEN_ID` | The TV in the room |
| Staff dashboard | `/staff` (main) or `/staff?city=WEB_NAME` (other cities) | Staff only |
| Keepsake | `/keepsake/...` | Parents, from the success-screen QR |
| New library sign-up | `/get-started` | Any library or city that wants its own StoryWorld (section 14) |

Tip: never type these by hand. Use the **Open TV**, **Copy link** and **Print sheets** buttons on the staff dashboard. Always use the storyworldlive.shrinkify.org address on library devices.

## 3. Signing in to the staff dashboard

1. Open `/staff` (or your city's staff link).
2. Enter your staff PIN and tap to unlock.
3. The PIN is remembered only in that browser tab. Tap **Lock** before walking away from a shared device.

Never write the PIN on a TV, sign, or scanner tablet. If the PIN stops working, ask whoever administers your site (for other cities, the main site's administrator can set a new PIN — see section 14).

The dashboard has two tabs:

- **Approvals** — opens first. The waiting count shows in the tab name.
- **Settings & worlds** — everything you set up once or occasionally.

## 4. The Approvals tab

### Approval queue

Each waiting drawing shows a large thumbnail, the first name (if given), the character, and which screen it is going to.

- **Approve** — the character appears on its TV. Its time on screen starts now.
- **Reject** — permanently deletes the drawing and name, and its keepsake link stops working.

### Why a drawing may be waiting even with approval mode off

The scanner compares the photo against the printed outline of the sheet the family selected. Drawings need a **25% match** or better to go straight to the TV. A drawing waits for a grown-up when:

- **"Outline needs review · N% match"** — the photo didn't line up well, the sheet is the wrong one, or it isn't a coloring sheet at all.
- **"This may be a photo of something else, not the coloring sheet."** — the picture scored enough to pass, but it does not look like a printed sheet: it resembles every sheet about equally (as ordinary camera photos do) or there is almost no blank paper in it. The note ends with the measurements that held it, for example *(lead over other sheets 3%, blank paper 40%, corner marks 2 of 4)*. Look at the thumbnail and reject it if it is not a drawing.

  This check is tiered. Ordinary photos and freehand drawings only reach low match scores, so the closer a drawing lines up with the printed outline, the less extra proof it needs: up to a 35% match the selected sheet must lead the typical other sheet by 12 points, the required lead shrinks steadily above that, and from a 55% match a 2-point lead is enough.
- **"Looks like Songbird, but Friendly Dragon was selected."** — the drawing matches a different sheet better. Approving keeps the character the family picked.

Common reasons a correct drawing scores low: corners not dragged onto the black brackets, heavy shadows, a crumpled page, very dark coloring over the lines, black scribbles covering the whole page and its corner brackets, or faint printing. You can approve it anyway if it looks right.

### On the TV now

A live list of characters showing on screens:

- **Hide name** / **Show name** — removes or restores the first name on the TV.
- **Remove** — takes the character off and deletes it and its keepsake right away.

### Clear the world

Use at the end of a session or in an emergency. After you confirm, it:

- deletes every family drawing and name and the whole queue;
- expires every keepsake link;
- hides the demo characters on **every** screen.

It does not delete your screens, worlds, custom sheets, or settings. Turn **Demo characters** back on per screen if you want them.

## 5. The Settings & worlds tab

### General settings (apply to all your screens)

| Setting | What it does | Default |
| --- | --- | --- |
| Approval mode | On: every drawing waits for staff. Off: matching drawings go straight to the TV; poor matches still wait. | On |
| TV sound | Gentle chimes when characters arrive. | Off |
| Minutes each character stays on the TV | How long after approval a character stays. 0 = no time limit. | 5 |
| Most characters per area | Cap per area (space, sky, grounds, ocean) on each screen. When full, a new arrival bumps the oldest in that area. 0 = no cap. | 0 |
| Nightly TV reload | When the TV quietly refreshes itself. | 3:00 AM |
| Delete all scans each night at | Closing-time privacy cleanup. | 9:00 PM |
| Library time zone | Used for cleanup and the "scans today" count. | Set per library |

The time limit and area cap work together: a character leaves at whichever comes first. A character leaving the TV does not delete its keepsake — that happens at nightly cleanup.

If a **Use …** time-zone button appears, tap it only if it shows your library's real time zone.

### Counters

- **Scans today** — submissions since midnight, library time. For earlier days, weeks and months, open the **Reports** tab (section 18).
- **Waiting for approval** — drawings in the queue.
- **On the TV now** (grouped by screen when you have more than one) — approved drawings currently showing.

## 6. Screens (multiple TVs and rooms)

Each TV is a "screen" with its own world, demo characters, and drawings. Your first screen is always there and can't be removed.

### Add a screen

1. Under **Screens**, type a name (e.g. "Story Corner") and tap **Add screen**.
2. Tap **Open TV** on the TV device, or **Copy link** and open it there.
3. Tap **Print sheets** to print sheets for that room. Their QR codes send drawings only to that screen.

### Manage a screen

- Tap a screen's card to select it — it shows **Editing**. The world you choose next applies to that screen.
- **Demo characters** switch — shows or hides the example characters on that TV.
- **Archive** — temporarily stops using the screen without deleting its settings or drawings. Find it under **Archived screens** and tap **Restore** to reuse the same links. Keep at least one active screen.
- **Remove** — retires the screen permanently (not available for the first screen). Use Archive when it will be used later.

Archived screen links stop accepting new drawings and printing sheets. They never switch to another library or screen. Restore the screen before using its old QR codes. Existing drawings still follow nightly deletion.

Important: a sheet printed for one room always sends drawings to that room's TV. Keep each room's sheets in that room.

## 7. Worlds (built-in and uploaded backgrounds)

### Choose a world

Select a screen, then pick a built-in world (such as the classic Wonderland, Ocean Reef, Outer Space, Enchanted Kingdom, or Sunny Town) or one you uploaded. The TV changes within seconds.

### Archive and restore a world

Use **Active worlds** and **Archived worlds** in the world picker. Tap **Archive** to hide a built-in or uploaded world from future selection. TVs already using it keep their scenery; no drawings, area paths or artwork are deleted. Open **Archived worlds** and tap **Restore** to offer it again. This affects only your library.

### Upload your own world

1. In the content studio, choose **add a world**, give it a name, and upload a wide JPG or PNG picture (landscape, like a TV).
2. Choose a look for effects and colors (the base theme).
3. Mark the areas (next section), then save.

### Mark where each area is

Every world has up to four areas: **Space**, **Sky**, **Grounds** and **Ocean**.

- **Presets**: All Ocean, Land & Sky, All Sky, All Space, Classic four-tier, and more. Start with the closest one.
- **Area switches**: turn areas on or off. Characters whose area is off won't be offered for that world.
- **Drag the markers** on the preview to set each area's top and bottom, and the walking line for grounds.
- **Draw a path**: pick an area and tap **Draw walking path** (swimming path for ocean, flying path for sky/space). Trace with a finger or mouse along a road, hill or riverbank. Characters follow it. **Use straight walking line instead** puts the straight line back.

You can edit a saved world's areas later with its edit button. Test a new world on one TV before using it everywhere.

## 8. Characters and coloring sheets

Built-in characters: Tropical Fish (ocean), Rocket Ship and Ringed Planet (space), Songbird and Friendly Dragon (sky), Brave Knight and Royal Princess (grounds).

### Add your own character sheet

1. Prepare black line art on a white background: thick, closed outlines, no shading or gray fills.
2. In the content studio, add a character: give it a name, choose **where it lives** (area), **how it moves**, and its size on the TV, then upload the PNG, JPG or SVG.
3. Choose at least one world under **Which worlds can this character appear in?**, then tap **Add sheet**. Only active worlds are offered. The choices are saved with the new character; you can change them later in **Which characters appear in each world**. Its area must also be enabled in the selected world.
   The art is trimmed and sized automatically to match the built-in sheets.
4. Print one, color it, and scan it to check the match before using it with families.

The area you choose decides where it lives on the TV. A grounds character given a flying movement hovers near the ground — it won't fly up into the sky.

### Choose which characters appear in which worlds

Each character can be limited to certain worlds. If none are chosen, it appears in all worlds. This controls the TV, the scanner, and the sheets page together. Characters are also hidden automatically from worlds whose area for them is switched off.

Archived coloring sheets and worlds are hidden from this settings list. Archived uploaded worlds also hide **Edit areas**. Restoring a sheet or world brings its settings back unchanged; editing an active world's assignments does not erase assignments to archived worlds.

### Archive and restore coloring sheets

In **Settings & worlds**, scroll to **Coloring sheets** below the add-sheet form. **Active sheets** lists both built-in and uploaded sheets for your library.

1. Tap the archive icon next to a sheet to put it away without deleting its artwork.
2. It is no longer offered on your library's coloring-sheet page or in the scanner. An old printed sheet cannot submit a new drawing while it is archived; restore it first.
3. Tap **Archived sheets** to find it later, then tap its restore icon to bring it back. Its world assignments still apply.

Archives affect every screen in your library, but never another library. Drawings already on the TV and their keepsakes remain available until the usual time limit or deletion. The full outline reference catalog is retained for matching.

### Remove a custom character

The trash button on uploaded sheets removes them from the catalog. Use **Archive** instead when you may want them back later. Built-in sheets can be archived, not deleted.

## 9. Printing sheets and the sheet QR code

1. On the dashboard, tap **Print sheets** on the screen you want.
2. Choose a character and tap **Print Sheet** (or **Download PNG** to print later).
3. Print at 100% / "actual size" on Letter or A4. All four black corner brackets must be visible.

Each sheet has a QR code in the top corner, outside the drawing area. Scanning it opens the scanner on storyworldlive.shrinkify.org with that character already picked and that room's TV as the destination. There is no QR code on the TV.

Printed codes never change. If you add a new screen or city, print new sheets from that screen's **Print sheets** button.

## 10. Helping a family scan a drawing

1. **Scan the QR** on the colored sheet with a phone, or use the kiosk tablet and pick the character.
2. **Take a photo** from straight above, in good even light, whole page visible.
3. **Line up the corners**: drag the four dots onto the four black corner brackets. Use **Rotate 90°** if needed.
4. **Clean up**: adjust **Paper Cleanup** and **Color Vibrancy** until the preview looks good.
5. **Name** (optional): first name only, letters, up to 16.
6. Tap **Launch into the World!**

Messages they may see: "Your character is on its way!" (sent), "A grown-up will add it soon!" (waiting for approval), or a friendly connection message with a retry button — the drawing is not lost. The kiosk resets itself after 20 seconds.

Coloring tips for best matches: color inside the lines, don't trace over the black outlines with dark crayon, keep the corner brackets clean, avoid folding.

## 11. The take-home keepsake

After launching, the success screen shows a QR code. A parent scans it to save the character image to their phone. The link works until the drawing is deleted (nightly cleanup, Clear the world, Reject or Remove). It cannot be recreated afterwards.

## 12. Daily opening routine

- [ ] Turn on each TV and stop it from sleeping.
- [ ] Open each screen's TV link and tap **Start display** (browsers require one tap).
- [ ] Check the tiny status dot: green = connected, amber = reconnecting.
- [ ] Sign in to the staff dashboard.
- [ ] Check each screen's world and demo characters.
- [ ] Check approval mode, time limit, area cap, sound.
- [ ] Put that room's printed sheets out.
- [ ] Do one test scan and confirm it reaches the right TV, then remove it.

## 13. Daily closing and privacy

- At your cleanup time, all drawings, names and keepsake links are deleted automatically (the check runs every hour, so it happens within an hour after closing).
- TVs reload themselves overnight.
- Optional: tap **Clear the world** if you want everything gone right away.
- Lock the staff dashboard.
- The numbers on the **Reports** tab are not deleted: they are counts only and contain no drawing, name or anything about a person.

If a family asks for a drawing to be deleted immediately, find it under **On the TV now** (or the queue) and tap **Remove** / **Reject**.

## 14. Multi-city: hosting other libraries on this site

The main site can host other cities or library systems. Each gets its own fully separate StoryWorld: its own staff PIN, screens, worlds, characters, settings, approval queue and closing-time cleanup. Cities never see each other's drawings or settings.

Libraries create their own workspace at `https://storyworldlive.shrinkify.org/get-started` — no permission, no account, and no main PIN involved. Staff dashboards do not list, change PINs for, or remove other cities, including the founding library's dashboard.

### Self-service sign-up: /get-started

Anyone at a library — a librarian, a branch manager, a volunteer — can open the sign-up page and create their own StoryWorld in about a minute. They reach it from the **Set up your library** button in the top bar of every public page, or by typing `/get-started`.

They fill in four things:

| Field | What they enter |
| --- | --- |
| Library or city name | 2–48 characters, e.g. "Frisco Public Library" |
| Web name | Filled in automatically from the name; they can shorten it, e.g. `frisco`. Lowercase letters, numbers and dashes, starting with a letter. It must not already be taken, and it can't be changed later. |
| Staff PIN | 4–12 digits, typed twice. They choose it themselves — nobody else is told it, and the main PIN never opens their dashboard. |
| Time zone | Used to delete their drawings at their closing time each night. |

Then they tap **Launch our StoryWorld**. Their workspace is created immediately with one TV screen, ready to sign in to.

### One library per network, per hour

To keep the page from being flooded with test entries, one network may create **one** library per hour. The page looks at the visitor's network address and keeps only a scrambled (hashed) copy of it plus the time — the address itself is never stored.

So if an attempt is refused with "A library was just set up from this network. Please try again in an hour.", it means someone on that same network already created a library within the last hour. A library's Wi-Fi counts as one network, so staff Wi-Fi and public Wi-Fi usually count as the same one. Nothing is lost: they wait it out and try again.

If a library needs a second workspace inside that hour (for example two branches sharing one Wi-Fi), wait an hour or sign up from a different network.

Other refusals they may see: "That web name is already taken. Try another." and "We don't recognise that time zone. Try something like America/Chicago."

### The launch page: the links they get

After a successful sign-up, the page shows a launch kit with three links, each with a **Copy** button:

| Link | Address | What it's for |
| --- | --- | --- |
| Staff dashboard | `/staff?city=WEB_NAME` | Sign in with the PIN they just chose |
| TV display | `/world?screen=WEB_NAME-main` | The full-screen world for their first TV |
| Coloring sheets to print | `/templates?screen=WEB_NAME-main` | Sheets whose QR codes send drawings to that TV |

Below them are **Go to your staff dashboard** and **Print this page**. Ask them to print or bookmark the launch page before closing it: it's the only place the three links appear together, and their PIN is not repeated there.

If they close the page too soon, nothing is broken — the links can be typed again. Their first screen is always `WEB_NAME-main`, so the TV link is `/world?screen=WEB_NAME-main` and the sheets link is `/templates?screen=WEB_NAME-main`.

### Site owner management

The site owner uses a separate `/owner` page, protected by a private owner password, not any library staff PIN. Only the owner can list libraries, reset another library's PIN or remove its workspace. This does not put a Cities list back in staff portals. See [Owner manual](OWNER_MANUAL.md) for the owner's instructions.

### Staff privacy between libraries

Every library's staff portal shows only its own screens, settings, worlds, coloring sheets, archives and approval queue. This also applies to the founding library: its staff have no directory of other cities and cannot change another library's PIN or remove its workspace. Creating another library is only possible through **Set up your library**.

Public TV and coloring-sheet links remain public so families can use them; this does not grant staff access to another library's private queue or settings.

## 15. Running StoryWorld as a city (not the main site)

If you are staff at a library that has its own StoryWorld — set up through `/get-started`:

1. Always use your own staff link (`/staff?city=YOUR_WEB_NAME`). Your PIN only works there; the main PIN does not open your dashboard, and your PIN doesn't open anyone else's.
2. Your dashboard works exactly as described in sections 4–13. You see only your library's information.
3. Set your time zone and cleanup time first.
4. Add screens for each room, and **always print sheets from your own screen's Print sheets button** so the QR codes send drawings to your TVs.
5. Your first screen can't be removed.
6. Keep your library PIN safely with your library's administrator. Other libraries cannot reset it from their staff portal.

If your library set itself up at `/get-started`, everything above applies to you too — you are the administrator of your own workspace, and the main site never had to approve it. Your launch page (section 14) has your staff, TV and sheets links; your first screen is always `WEB_NAME-main`.

## 16. Troubleshooting

| Problem | What to do |
| --- | --- |
| Drawing went to the wrong TV or city | The sheet was printed for a different screen. Reprint from the correct screen's **Print sheets**. |
| Lots of drawings need review | Check lighting, corners on the brackets, printing at 100%, and that families pick the right sheet. |
| TV shows an amber dot | It's reconnecting; it will catch up. If it stays amber, check the TV's Wi-Fi. |
| TV went dark or asleep | Disable sleep on the device, reopen the TV link, tap **Start display**. |
| Character missing from scanner | It may be limited to other worlds, or its area is off in this screen's world. |
| Character left the TV early | Time limit or area cap bumped it. Adjust in settings. |
| QR opens a sign-in page | The sheet is old. Reprint from storyworldlive.shrinkify.org. |
| PIN rejected | Check you're on the right staff link (main vs. city). Ask your administrator. |
| City staff link says nothing works | The city may have been removed or the web name mistyped. |
| Keepsake link expired | Expected after cleanup, Remove, Reject or Clear the world. |
| Sign-up page says a library was just set up from this network | One library per network per hour. Wait an hour and retry, or use a different network. |
| Sign-up page says the web name is taken | Choose a different web name, e.g. add the city name: `frisco-library`. |

## 17. Quick-reference card

**Open:** TV link → Start display → sign in → check screen, world, demos, settings → sheets out → test scan.

**During the day:** Watch the **Approvals** tab. Approve or reject. Hide names if needed. Remove anything inappropriate.

**Close:** Automatic deletion at closing time. Optional **Clear the world**. **Lock** the dashboard.

**Archive sheets:** Settings & worlds → Coloring sheets → archive icon. Bring them back from **Archived sheets**.

**New library, no permission needed:** `/get-started` → name, web name, own PIN, time zone → print the launch page. One library per network per hour.

**Numbers for a board report:** Reports → pick the period → **Daily numbers (CSV)**, **Sheets (CSV)** or **Print**.

## 18. The Reports tab

**Reports** sits between **Approvals** and **Settings & worlds**. It shows long-term numbers for your library only, so you can answer "how many children took part this summer?" without keeping a single drawing.

### What is and isn't kept

- Kept: **counts** — how many drawings were scanned, on which day and hour, for which coloring sheet, screen and world, and what happened to them.
- Never kept: drawings, names, photos, ages, accounts, devices or anything that identifies a person. Pictures and names are still deleted every night and by **Clear the world**; the counts stay.
- Counting began on the day Reports was switched on. Earlier days are empty.
- Staff of another library can never see your numbers, and you can never see theirs.

### Choose a period

Tap **Today**, **7 days**, **30 days** or **This year**, or enter **From** and **To** dates and tap **Show these dates**. Days follow your library time zone. A custom period can be up to 800 days and cannot run into the future.

### The headline numbers

| Number | Meaning |
| --- | --- |
| Drawings scanned | Every drawing sent from the scanner, with the change against the same number of days just before. |
| Went straight to the TV | Drawings that appeared without staff approval. |
| Held for staff | Drawings that waited in the Approval queue. |
| Approved by staff | Held drawings you approved, with the typical wait between sending and approval. |
| Rejected by staff | Held drawings you rejected. "Left undecided" were still waiting at cleanup; "removed from the TV" were taken down after showing. |
| Busiest day | The day with the most drawings, and the daily average for the period. |

### The charts and lists

- **Drawings each day** — one bar per day; periods longer than about three months are grouped by month.
- **Busiest hours** and **Busiest days of the week** — when to staff the scanner.
- **Coloring sheets** — most scanned first, with each sheet's average outline match and how many were held or rejected. A sheet with a low average match or many holds may need simpler, bolder line art.
- **By screen** and **By world** — which room and which background the drawings were sent to.
- **Why drawings were held** — approval mode was on, the outline match was too low, it looked like a different sheet, or it didn't look like a coloring sheet at all.
- **How families took part** — started from the QR code on a sheet or picked the sheet on the scanner, how many added a first name, and how many times a take-home keepsake page was opened.

A sheet, screen or world you have since removed still counts, labelled "Removed sheet", "Removed screen" or "Removed world".

### Download or print

- **Daily numbers (CSV)** — one row per day; opens in Excel, Numbers or Google Sheets.
- **Sheets (CSV)** — one row per coloring sheet.
- **Print** — prints the report you are looking at (or saves it as a PDF from the print window).
