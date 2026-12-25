# StoryWorld Live user manual

This manual is for library staff, volunteers, and caregivers running StoryWorld Live in a children's area. No programming knowledge is needed.

For installation and server administration, see the [Self-hosting and administration guide](SELF_HOSTING.md).

## Contents

1. [What StoryWorld Live does](#1-what-storyworld-live-does)
2. [Room and device setup](#2-room-and-device-setup)
3. [Page and address guide](#3-page-and-address-guide)
4. [First-run acceptance test](#4-first-run-acceptance-test)
5. [Daily opening checklist](#5-daily-opening-checklist)
6. [Printing coloring sheets](#6-printing-coloring-sheets)
7. [Helping a child scan a drawing](#7-helping-a-child-scan-a-drawing)
8. [Saving the take-home keepsake](#8-saving-the-take-home-keepsake)
9. [Approving and managing drawings](#9-approving-and-managing-drawings)
10. [Staff settings reference](#10-staff-settings-reference)
11. [Using multiple TVs and rooms](#11-using-multiple-tvs-and-rooms)
12. [Choosing and uploading worlds](#12-choosing-and-uploading-worlds)
13. [Adding your own coloring sheets](#13-adding-your-own-coloring-sheets)
14. [Daily closing and privacy](#14-daily-closing-and-privacy)
15. [Troubleshooting](#15-troubleshooting)
16. [Staff quick-reference card](#16-staff-quick-reference-card)

## 1. What StoryWorld Live does

A child colors a printed sheet. A tablet or phone takes a picture of it, straightens the page, removes the paper around the drawing, and sends the finished character to a shared animated world on a TV.

The built-in characters are:

| Character       | Area of the world    | Movement                              |
| --------------- | -------------------- | ------------------------------------- |
| Tropical Fish   | Ocean                | Swims and bobs                        |
| Rocket Ship     | Space                | Zooms with a flame and sparkle trail  |
| Ringed Planet   | Space                | Floats and turns slowly               |
| Songbird        | Sky                  | Flies and glides                      |
| Brave Knight    | Castle grounds       | Marches, hops, and raises a sword     |
| Royal Princess  | Castle grounds       | Walks and twirls                      |
| Friendly Dragon | Sky above the castle | Soars and swoops with golden sparkles |

Staff can add more sheets and background worlds without changing the software.

### Privacy in plain language

- The original camera photo is processed in the browser and is not uploaded by StoryWorld Live.
- Only the cleaned, transparent drawing and an optional first name are stored.
- There are no patron accounts, email addresses, ages, or advertising trackers.
- The first name is optional, limited to 16 letters, and checked against a basic inappropriate-word list.
- Every drawing and name is deleted at the nightly cleanup.
- Removing or rejecting a drawing also deletes it. Clearing the world deletes every drawing and name immediately.
- A take-home keepsake link stops working when its drawing is deleted.

## 2. Room and device setup

### Equipment

- A TV or large display with a modern browser, or a small computer connected to the TV.
- A library tablet with a camera. A phone can also be used.
- A printer and plain letter or A4 paper.
- A reliable network connection between the devices and the server.
- One staff device for the dashboard.

### Basic one-TV arrangement

1. On the TV, open `/world` at your library's StoryWorld Live address.
2. Tap **Start display**. This requests full screen, enables sound support, and asks the browser to keep the screen awake.
3. Leave that browser window open.
4. On the tablet, open `/scan`.
5. On a staff device, open `/staff` and enter the staff PIN.
6. Print sheets from `/templates`.

Each coloring sheet has a QR code above the drawing frame. Families scan it with their own phone to open the scanner with that character and destination screen selected. There is no scanner QR on the TV.

### Browser notes

- Chrome, Edge, Safari, and Firefox are reasonable choices, but test the exact devices used in the room.
- The browser may require a tap before full screen, sound, or wake lock can start. **Start display** provides that tap.
- Do not let the TV device turn off its display, sleep, or close the browser. Browser wake lock is helpful, but device power settings still matter.
- If the TV sleeps despite wake lock, adjust its operating-system power settings.
- Use a browser profile that does not show personal bookmarks, passwords, or notifications to the room.

## 3. Page and address guide

Replace `https://storyworld.example.org` with your own address.

| Purpose                | Address                           | Intended user                             |
| ---------------------- | --------------------------------- | ----------------------------------------- |
| Home                   | `https://storyworld.example.org/` | Everyone                                  |
| Coloring sheets        | `/templates`                      | Staff and families                        |
| Main scanner           | `/scan`                           | Tablet or family phone                    |
| Main live display      | `/world`                          | Main TV                                   |
| Staff dashboard        | `/staff`                          | Staff only                                |
| Another TV             | `/world?screen=SCREEN_ID`         | A specific additional TV                  |
| Scanner for another TV | `/scan?screen=SCREEN_ID`          | The tablet or phone sending to that TV    |
| Take-home keepsake     | `/keepsake/SCAN_ID`               | A family using the QR code after a launch |

Use the staff dashboard's **Open TV** and **Copy link** buttons rather than typing a screen ID by hand.

## 4. First-run acceptance test

Complete this test before opening the activity to families.

1. **Sign in:** Open `/staff` and enter the PIN. Confirm that the dashboard loads.
2. **Set the library clock:** Check the library time zone, nightly cleanup time, and nightly TV reload time.
3. **Choose the starting behavior:** Turn approval mode on or off as your library prefers.
4. **Start the TV:** Open `/world`, tap **Start display**, and confirm that the animated scene fills the screen.
5. **Print:** Open `/templates`, print one sheet, and confirm that the whole page and all four black corner marks are visible.
6. **Test a real scan:** Color part of the printed sheet, scan it, align all four corner dots, adjust the preview, and launch it.
7. **Check the name:** Add a first name and confirm that it appears below the character when it arrives. It fades after about 10 seconds.
8. **Check staff controls:** Hide and show the name, then remove the test drawing.
9. **Check the keepsake:** Launch another test and scan the success-screen QR code with a phone. Save the PNG.
10. **Check deletion:** Use **Clear the world** only when ready. Confirm that every drawing disappears and all keepsake test links expire.
11. **Restore demos if wanted:** Turn **Demo characters** back on for each screen.


## 5. Daily opening checklist

- [ ] Turn on the TV device and disable sleep where necessary.
- [ ] Open the correct screen's **Open TV** link.
- [ ] Tap **Start display**.
- [ ] Confirm that the small status dot is green rather than amber.
- [ ] Open `/staff` and sign in.
- [ ] Select the intended screen in **Screens**.
- [ ] Choose its world theme.
- [ ] Turn **Demo characters** on or off as desired.
- [ ] Check approval mode, character time limit, area limit, and sound.
- [ ] Print enough sheets.
- [ ] Submit one test drawing and confirm it reaches the intended TV.
- [ ] Clear old test drawings if necessary.

The world is designed to recover after a network interruption and reload itself once each night. A tiny amber status dot means it is reconnecting; it should not replace the scene with an error page.

## 6. Printing coloring sheets

1. Open **Coloring Sheets** from the home page, or go to `/templates`.
2. Choose a character.
3. Tap **Print Sheet**.
4. Use the browser's print dialog:
   - Choose letter or A4 to match your paper.
   - Print at 100% or **Actual size** when possible.
   - Use portrait orientation.
   - Do not print multiple pages per sheet.
   - Keep all four corner brackets visible.
5. To print elsewhere, tap **Download PNG** and print the downloaded image.

For a particular room, use **Print sheets** on its Staff screen card, or open `/templates?screen=SCREEN_ID` before printing. The QR code in both printed sheets and downloaded PNGs selects that room and character. Open the sheets page using the address families can reach, not `localhost`. Reprint sheets if the site address or destination screen changes. Keep the QR uncovered and outside the four scan brackets.

### Coloring guidance for best results

- Use crayons, colored pencils, or markers with clear, solid color.
- Stay inside the printed frame.
- Do not cut off or cover the black corner brackets.
- Closed black outlines help preserve uncolored white areas inside the character.
- Very pale yellow or pale blue may be mistaken for paper under difficult lighting. A second pass with stronger color usually helps.
- Avoid folding the sheet through the character.

Only sheets available in the currently selected world appear on the scanner and Coloring Sheets page. Staff control this with **Which characters appear in each world**.

## 7. Helping a child scan a drawing

### Step 1: Pick and capture

1. Open `/scan`, preferably through the QR code on the coloring sheet printed for the intended room.
2. The sheet's character is already selected. If using the library tablet directly, tap the character that was colored.
3. Tap **Take a Photo** or **Upload a Photo**.
4. Lay the sheet flat and square to the camera.
5. Fill most of the picture with the sheet while keeping all four black corners visible.
6. Avoid shadows, glare, hands over the art, and a cluttered background.

### Step 2: Line up and clean up

1. Drag each corner dot onto the matching black corner bracket.
2. Use **Rotate 90°** if the page is sideways. Realign the dots afterward.
3. Use **Reset dots** if the crop becomes confusing.
4. Inspect the preview against the sky-colored background.
5. Adjust **Paper Cleanup**:
   - Increase it to remove more surrounding paper or shadow.
   - Decrease it if faint outlines or pale colors disappear.
6. Adjust **Color Vibrancy** to restore washed-out colors. Start low; too much can make colors unnatural.
7. Check that the surrounding page is gone but the character remains complete.
8. Read the sheet check. **Outline matched** means the photographed strokes match the selected sheet. The tablet separates neutral dark stroke edges from colored fills and checks the full character catalog, including staff-added characters. A different character that matches confidently and substantially better is suggested for staff review; the selection is never changed automatically. Unclear matches also wait for staff, even with approval mode off. You can still launch it; no camera photo leaves the tablet.
9. Tap **Looks good**.

The cleaner removes paper connected to the outside of the drawing. White areas enclosed by a dark outline, such as an uncolored belly or window, normally stay white. Tiny disconnected specks are removed as background noise.

If the outline has a large gap, outside paper can leak into that area. Reprint the sheet or fill the gap with a dark pen before scanning.

### Step 3: Name and launch

1. Enter an optional first name, or leave it blank.
2. Names may contain up to 16 letters. Numbers, spaces, and symbols are not accepted.
3. Tap **Launch into the World!**
4. If approval mode is on, the success message says **A grown-up will add it soon!** Staff must approve it.
5. If approval mode is off and the outline matched, the character is sent directly to the TV. A mismatched outline waits for staff approval instead.
6. Keep the success screen open long enough for a grown-up to scan the keepsake QR code.

If the connection fails, the scanner says the character is safe and keeps the finished cutout. Tap **Launch into the World!** again after the connection returns. Do not retake the photo unless the cutout was lost by leaving or resetting the page.

After 20 seconds, the success screen returns to Step 1 and clears the previous photo and name from the scanner's memory. Tap **Scan another** to reset immediately.

## 8. Saving the take-home keepsake

After a successful launch, the scanner displays a QR code labeled **Grown-ups: scan to save it to your phone**.

1. Scan it with the phone's camera.
2. Open the keepsake page.
3. Tap **Save to my phone**.
4. Depending on the phone, choose a share destination or save the downloaded PNG.
5. On some devices, pressing and holding the picture also offers a save option.

The keepsake contains the transparent drawing and optional first name. It is not the original camera photo.

The link expires when the drawing is deleted:

- at the nightly cleanup;
- when staff reject or remove it; or
- when staff use **Clear the world**.

A character can leave the TV because of its time limit or area limit while its keepsake continues to work until deletion.

## 9. Approving and managing drawings

Open `/staff` and enter the staff PIN. The PIN is remembered only for that browser tab session. Use **Lock** when leaving a shared staff device.

### Approval queue

When approval mode is on, new drawings wait in **Approval queue**.

- Check the thumbnail, optional first name, character type, and destination screen.
- Tap **Approve** to show it on its destination TV. Its time limit starts at approval.
- Tap **Reject** to delete it permanently and expire its keepsake.

When approval mode is off, submissions whose outlines match the selected sheet are approved automatically. A photo that does not match still waits in the queue with an **Outline needs review** warning, even when approval mode is off. Check the thumbnail and character choice before approving or rejecting it.

The warning may say **Looks like Songbird, but Friendly Dragon was selected.** This is a suggested outline match, not a guarantee. Check the drawing before approving; approval keeps its selected character and movement. Heavy black coloring, faint printing, shadows, or poor alignment may cause a correct sheet to need review. The stricter check applies to new submissions, not ones already approved.

Automatic approval now requires at least a **25% match**. The check is led by whether the printed lines are present, so coloring or scribbling outside the lines is allowed; heavy stray dark strokes count only lightly, checks individual parts of the drawing so missing details cannot be hidden by a matching body. A confident alternative only four percentage points better also triggers review. This deliberately favors staff review over letting uncertain photos onto a TV; correctly colored sheets may need review too. This is an outline check, not a guarantee about image content.

Ordinary camera photos (people, pets, rooms) can overlap enough lines by chance to reach 25%, so the scanner also asks whether the picture looks like a printed sheet at all. It is held with **This may be a photo of something else, not the coloring sheet.** when the selected sheet does not stand out from the other sheets in the catalog, or when under 12% of the picture is blank paper. The required lead is tiered by the match score, because ordinary photos and freehand drawings only reach low scores: up to a 35% match the selected sheet must have 12 percentage points more of its lines found than the typical other sheet, the requirement shrinks steadily above that, and from a 55% match 2 points are enough. Seeing at least three of the four black corner brackets caps the requirement at 5 points. The staff note lists the measurements that held the picture. All of this still runs on the tablet; the photo is never uploaded. A sheet scribbled over in black from edge to edge, corners included, may also be held.

### On the TV now

For each listed approved drawing, staff can:

- **Hide name:** Keep the character visible but remove its first name from the TV.
- **Show name:** Restore a previously hidden name.
- **Remove:** Delete the character, drawing, name, and keepsake immediately.

### Clear the world

**Clear the world** is the emergency and end-of-session reset.

It:

- deletes every patron drawing and first name;
- deletes the approval queue;
- expires every keepsake link; and
- hides demo characters on every screen.

It does **not** delete custom coloring sheets, uploaded worlds, screen definitions, or staff settings.

To bring examples back afterward, enable **Demo characters** separately for each screen.

## 10. Staff settings reference

### Room-wide settings

These settings apply to all screens.

| Control                                | Meaning                                                                                                                        | Default or range                        |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------- |
| Approval mode                          | On: staff approve each drawing. Off: matching outlines go straight to their TV; mismatches still wait for review.                | On                                      |
| TV sound                               | Synthesized arrival chimes on the TVs.                                                                                         | Off                                     |
| Minutes each character stays on the TV | Time from approval until the character leaves the TV.                                                                          | 5 minutes; 0–600; 0 means no time limit |
| Most characters per area               | Maximum per zone on each screen: sky, ocean, space, and grounds count separately. A new arrival bumps the oldest in that zone. | 0, meaning no area cap; 0–30            |
| Nightly TV reload                      | Local device time at which the TV browser reloads to clear memory.                                                             | 03:00                                   |
| Delete all scans each night at         | Library-local closing time after which scheduled cleanup deletes all scans.                                                    | 21:00                                   |
| Library time zone                      | Time zone used for cleanup and the scans-today counter.                                                                        | America/New_York until changed          |

If the staff device's time zone differs from the saved library time zone, a **Use …** button appears. Select it only when it names the library's correct time zone.

The time and area limits can work together. A character leaves when its time expires or when a newer character bumps it, whichever happens first. Leaving the TV does not itself delete the scan or keepsake.

### Per-screen settings

These are selected in **Screens**:

- Screen name
- World theme
- Demo characters on/off
- TV link and scanner destination

### Reading the counters

- **Scans today:** Submissions counted on the current library-local date.
- **Waiting for approval:** Pending drawings across all screens.
- **On the TV now:** Approved drawings currently returned by the staff display list.

### Reports

The **Reports** tab keeps anonymous counts after the nightly deletion: drawings scanned per day, busiest hours and weekdays, the most-used coloring sheets, screens and worlds, how many drawings were held and why, approval waits, QR-code starts and keepsake page opens. Choose **Today**, **7 days**, **30 days**, **This year** or custom dates, then download **Daily numbers (CSV)** or **Sheets (CSV)**, or **Print**. No drawing, name or personal detail is stored in these numbers, and each library sees only its own. See section 18 of the staff manual.

## 11. Using multiple TVs and rooms

One staff dashboard can manage several independent displays. Each screen can have its own world and receives only submissions sent to that screen.

### Add a screen

1. On `/staff`, find **Screens**.
2. Enter a clear name such as **Story Corner** or **Discovery Room**.
3. Tap **Add screen**.
4. Select the new screen. **Editing** shows which screen you are changing.
5. Choose its theme and demo setting.
6. On the physical TV, use **Open TV** on that screen's card.
7. Tap **Start display** on the TV.

The Main screen cannot be removed. Other screens can be removed from their card after confirmation.

### Send a drawing to a particular screen

The simplest and safest method is to print sheets from `/templates?screen=SCREEN_ID` for that room and scan the QR on the sheet. It opens a scanner linked to that screen with the printed character selected.

Alternatively, use the screen's scanner link:

```text
https://storyworld.example.org/scan?screen=SCREEN_ID
```

Opening plain `/scan` sends to the Main screen.

### Change one screen's environment

1. In **Screens**, tap that screen's card.
2. In **World theme**, tap a built-in or uploaded world.
3. The change applies to that TV without changing the other screens.

### Understand what is shared

| Shared across all screens             | Separate for each screen       |
| ------------------------------------- | ------------------------------ |
| Approval mode                         | World theme                    |
| Character time limit                  | Demo characters on/off         |
| Per-area character cap                | Destination for new scans      |
| Sound setting                         | Screen name and link           |
| Character-to-world availability rules | Characters currently displayed |
| Custom sheet and world catalogs       |                                |

Character-to-world rules are shared: if a character is disabled for **Outer Space**, it is disabled on every TV currently showing **Outer Space**.

## 12. Choosing and uploading worlds

### Built-in worlds

- Storybook Classic
- Ocean Reef
- Outer Space
- Enchanted Kingdom
- Sunny Town

Select the screen first, then choose a world under **World theme**.

### Add a background world

1. Prepare a wide PNG, JPG, or WebP image. A 16:9 landscape at roughly 1920 × 1080 works well.
2. Use art your library has permission to display.
3. Avoid text, logos, children's personal information, and important detail at the outer edges. The TV crops the image to fill its screen.
4. Under **Add your own background world**, tap **Choose background picture**.
5. Enter a world name.
6. Under **Borrow effects from**, choose the built-in world whose colors, particles, and landmark behavior best fit the picture.
7. Choose an area preset, mark the areas in the preview, and tap **Add world**.
8. Select the new world above to show it on the currently selected screen.

Uploaded images are resized for TV use and converted to JPEG. Very large or highly detailed images may be rejected; export a smaller image and try again.

### Mark the areas in an uploaded world

Choose **All sea**, **All land**, **All sky**, **All space**, **Land & sky**, or **Classic four areas**. For another combination, turn **Space**, **Sky**, **Land**, and **Sea** on or off independently. At least one area must stay on.

Select an area's **markers**, then drag its top and bottom bars over the picture to match the artwork. The range sliders below offer the same adjustment. Each area needs at least 10% of the screen; areas can overlap when your artwork calls for it. On land, select **Walking line** and place its bar where characters' feet should touch the path or floor. Values are percentages of the screen height, measured from the top.

To follow a hill, riverbank or winding road instead of a straight line, select an area and tap **Draw … path** (walking, flying or swimming), then trace the path across the picture with a finger or mouse. Characters in that area follow the drawn path; **Use straight … instead** removes it.

For an existing uploaded world, tap **Edit areas**, adjust the picture's markers, and choose **Save world areas**. The change applies to every TV using that world; different worlds may have different layouts. Existing uploaded worlds keep their original layout until edited. Built-in worlds keep their original layout.

Fish use sea, walkers use land, and birds and dragons use sky. Rockets and planets use space. If only sky or only space is enabled, all flying characters share that area. Missing habitats automatically hide incompatible characters on the TV, scanner, and sheets, in addition to staff's per-character world choices. An all-sea world therefore offers fish, not knights. Uploaded artwork supplies its own plants and landmarks; sky clouds, space stars, and sea light rays follow the chosen areas.

The preview uses a wide 16:9 crop. TVs with other proportions crop the image differently; use a matching wide display and check the world on that TV after saving.

For screen-specific printing and demo submissions, open `/templates?screen=<screen id>` with the same screen id as its TV link. Without a screen id, the sheets page uses Main.

Removing an uploaded world resets any screen using it to **Storybook Classic**.

### Limit characters to particular worlds

Under **Which characters appear in each world**, toggle worlds for each character.

For example, turn off **Outer Space** for Tropical Fish if fish should not be offered while Outer Space is active.

Changes affect:

- the TV;
- the scanner; and
- the Coloring Sheets page.

Every character must remain available in at least one world. Enabling every world stores the character as unrestricted, so future worlds also allow it.

## 13. Adding your own coloring sheets

### Prepare good line art

- Use SVG for the cleanest result. PNG and JPG also work.
- Use black or very dark outlines on white or transparency.
- Use thick outer contours and somewhat thinner interior details.
- Close the outer outline wherever possible so interior white areas stay solid.
- Keep the drawing centered with empty space around it.
- Make the character face right to match the built-in motion.
- Avoid photographs, shading, tiny texture, and gray paper backgrounds.
- Use art your library owns or has permission to distribute.

### Add the sheet

1. On `/staff`, find **Add a coloring sheet**.
2. Tap **Choose line art**.
3. Enter a name using 2–28 letters, spaces, or apostrophes.
4. Choose **Where does it live?**: Space, Sky, Grounds, or Ocean.
5. Choose **How does it move?**: Swims, Zooms, Floats slowly, Flies & glides, Marches, Twirls & walks, or Soars & swoops.
6. Set **Size on the TV**. Start near the middle and test before using an extreme size.
7. Inspect the printable preview.
8. Tap **Add sheet**.

The app adds the title, safe-zone frame, and four scanning corner brackets. The new sheet appears in the scanner and on Coloring Sheets.

Raster artwork is reduced to a manageable size during upload. If a file is rejected as too large, simplify it or export a smaller image.

### Test and remove custom sheets

- Print and scan a real copy before offering it to children.
- Check thin details, white enclosed regions, motion, size, and direction.
- To remove a custom sheet, use its trash button under **Sheets you've added**.
- Prefer removing sheets after clearing the day's drawings. Existing scans using a removed character may no longer display correctly.

## 14. Daily closing and privacy

### Automatic cleanup

An hourly cleanup task checks the library-local time. Once the configured closing time has passed, it deletes every scan, name, stored cutout, and keepsake for that day. Cleanup is not a second-by-second countdown: it runs on the first hourly check on or after the configured time.

The TV reload time is separate. Reloading the browser does not delete data.

### Staff closing checklist

- [ ] Stop accepting new scans.
- [ ] Approve or reject anything still waiting, or use **Clear the world** if the day is over.
- [ ] Use **Clear the world** when immediate deletion is required; do not rely only on the scheduled job in an emergency.
- [ ] Confirm that the TVs contain no patron characters.
- [ ] Turn **Demo characters** back on for the next day if desired.
- [ ] Lock the staff dashboard on shared devices.
- [ ] Leave the TV running if it should be ready tomorrow, or shut it down according to library policy.
- [ ] Confirm with IT that the hourly cleanup job is operating.

### If drawings must be deleted immediately

Use **Clear the world**. This is the only staff action that clears all screens, all pending submissions, all names, and all keepsakes at once.

## 15. Troubleshooting

### Scanner and photo problems

| Symptom                               | What to try                                                                                                             |
| ------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| Camera does not open                  | Check browser camera/photo permissions, use **Upload a Photo**, or try another browser.                                 |
| Character is sideways                 | Use **Rotate 90°**, then realign all four dots.                                                                         |
| Preview is empty                      | Move the dots accurately to the black brackets, reduce Paper Cleanup, and retake a brighter photo if needed.            |
| Paper or shadow remains               | Increase Paper Cleanup gradually, improve even lighting, and fill more of the photo with the sheet.                     |
| Pale colors vanish                    | Reduce Paper Cleanup, reduce Vibrancy if colors look distorted, and use stronger coloring on a new sheet.               |
| White interior becomes transparent    | Check for a gap in the black outline. Close the gap with a dark pen and scan again.                                     |
| Dust or tiny marks appear             | Increase Paper Cleanup slightly and clean the camera lens and paper.                                                    |
| Character has a large white rectangle | The outline is open or too faint, causing outside paper to be preserved. Close and darken the outline, then scan again. |
| Upload says the photo cannot open     | Try a standard JPG or PNG and a different photo.                                                                        |
| Outline needs review                  | Confirm the selected character, realign the four corners, and improve lighting. If the wrong sheet was photographed, staff can reject it. |
| Launch cannot reach the screen        | Restore the connection and tap Launch again. The completed cutout is retained for retry.                                |

### TV and submission problems

| Symptom                               | What to check                                                                                                    |
| ------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| Drawing is waiting and not on the TV  | Approval mode may be on. Approve it in the staff queue.                                                          |
| Drawing appeared on the wrong TV      | Plain `/scan` uses Main. Use the QR on a sheet printed for the intended room, or that screen's scanner link. |
| Drawing disappeared early             | Check the character minute limit and per-area cap. A new character in the same area may have bumped it.          |
| Drawing is not offered in the scanner | Check its world availability under **Which characters appear in each world**.                                    |
| World changed on the wrong TV         | Select the correct screen in **Screens**, confirm **Editing**, then change the theme.                            |
| No demo characters                    | Check that screen's **Demo characters** switch. Clear the world turns demos off on every screen.                 |
| TV has an amber status dot            | It is reconnecting. Check the network and server. The world polls and reconnects automatically.                  |
| TV has a green dot but no new drawing | Check approval, destination, world availability, time limit, and area cap. Refresh the TV if necessary.          |
| TV sleeps                             | Tap **Start display** again, then disable device sleep and check power settings.                                 |
| Sound is off                          | Enable **TV sound** on Staff, then tap **Start display** again on the TV so the browser can unlock audio.        |
| QR opens an unreachable address       | Open Coloring Sheets through the address families can reach, not `localhost`, then reprint the sheets. |

### Keepsake problems

| Symptom                                  | Explanation or action                                                                                                  |
| ---------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| Keepsake says it expired                 | Its drawing was rejected, removed, cleared, or deleted at nightly cleanup.                                             |
| Save button does nothing                 | Try pressing and holding the image, or open the link in the phone's main browser.                                      |
| Character left the TV but keepsake works | This is expected. TV rotation and data deletion are separate.                                                          |
| QR code disappeared                      | The scanner resets after 20 seconds. If the link was not saved, staff cannot recreate it after the drawing is deleted. |

### Staff access

- If the PIN is rejected, confirm with the person who administers the installation.
- If the PIN changes, lock the staff page and sign in again.
- Do not write the PIN on the public scanner or TV.
- If the dashboard cannot load, check the server and network before changing settings.

## 16. Staff quick-reference card

### Open

1. Open the correct TV link.
2. Tap **Start display**.
3. Sign in at `/staff`.
4. Select the screen, world, and demo setting.
5. Check approval, rotation limits, sound, and cleanup time.
6. Print sheets and run one test.

### During the day

- Use the coloring sheet's QR code to send a drawing to its assigned TV.
- Align the four dots to the black corner brackets.
- Increase Paper Cleanup for leftover paper; decrease it for lost faint color.
- Approve appropriate drawings.
- Hide names or remove drawings when needed.
- Save keepsakes before the scanner resets.

### Close or emergency reset

1. Use **Clear the world** for immediate, complete deletion.
2. Confirm the confirmation dialog.
3. Re-enable demos per screen if wanted.
4. Otherwise, let the hourly task perform nightly cleanup after closing time.

For server failures, configuration, backups, or recovery, contact the library's technical administrator and use the [Self-hosting and administration guide](SELF_HOSTING.md).

## Hosting other cities on this site

Any library can choose **Set up your library** in the top bar, or open `/get-started`, to create its own workspace with a name, web name, its own PIN and time zone. No existing staff PIN or permission is required. One network may create one library per hour. The launch page gives staff, TV and coloring-sheet links to copy or print.

Every staff portal, including the founding library's, shows and manages only its own library. There is no other-city directory, PIN reset or city removal in the staff dashboard. Sheets printed from a library's screen carry that screen in their QR code, so drawings go to the right city.

To put coloring sheets away temporarily, open **Settings & worlds → Coloring sheets**, then use the archive icon. **Archived sheets** has restore icons to bring them back. This applies to built-in and uploaded sheets across your library's screens only. Archived sheets cannot submit new drawings, but existing TV drawings and keepsakes are not deleted.
