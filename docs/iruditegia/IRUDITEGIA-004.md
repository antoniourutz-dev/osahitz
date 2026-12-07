# IRUDITEGIA-004 — Student-facing visual pilot

The visual library is available through the home, dictionary and game catalog. No extra mobile navigation item is needed.

- 58 explicitly selected unique lexical concepts from the 165 primary candidates. The selection is based on the official SVG titles and the published Oposik snapshot, not an independent clinical or linguistic audit. The original source catalogue and 775 SVG files remain unchanged.
- Online dictionary (EU/ES search and wildcard support), image identification with explicit answer forms, image/word pairing, connected 4–5-word crosswords using image clues, and eight-item printable cards. Crosswords also print with or without solutions.
- The player uses local static SVGs and does not send game activity or answers to any external service. Live Oposik data suppresses entries whose code is no longer published or whose primary lemma/gloss has changed. Demo/offline uses the labelled frozen pilot; it cannot check later withdrawal until reconnected.
- Alternate spelling and inflected forms are explicit. Additional source-code-based alternatives are suppressed if absent or changed in the live corpus. Crossword grids intentionally require the one canonical spelling matching the grid and letter count; free answer mode accepts the configured alternatives.
- Browser-based printing / Save as PDF. No claim of integration with the existing magazine builder, PDF/Word exporters, daily progress, or shared game registry yet.
- Remaining candidates are not automatically promoted. Review actual visual suitability before expanding. No new or edited Oposik entries.
- Source: Health Icons, CC0 1.0. See healthicons-catalog.json for the pinned upstream commit and hashes.
