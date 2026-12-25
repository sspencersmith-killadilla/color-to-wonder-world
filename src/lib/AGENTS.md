# Library data rules

- New characters require explicit active, city-owned world choices; save assignments before activating the character. Why: never expose an unrestricted character during creation.

- Sheet archives are per-library IDs in settings, filtered only from scanner/print choices; retain the full catalog for TV drawings and matching. Why: reversible without losing artwork.
- Owner operations live in owner.functions.ts / owner.server.ts and verify the encrypted owner session on every call; never accept staff credentials. Why: separate site administration.
- Screen archives retain IDs and settings; explicit unavailable public screens fail closed without fallback. World archives hide picker choices only. Why: reversible archives and tenant safety.
- deleteScans drains bounded city-scoped batches and checks storage removal before row deletion. Why: cleanup must not silently leave pictures.
- Reports read only `scan_stats` (anonymous per-library tallies written by `bumpStats` in reports.server.ts, aggregated in SQL); never add names, image paths or per-drawing rows, and a tally failure must not block a scan. Why: numbers outlive nightly deletion without keeping anything personal.
