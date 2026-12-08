# Hitz Korapiloak · MVP 1

Original Osahitz interface and knot motif. No third-party game assets.

The registry, GameInstance snapshots, study-scope filters, challenge fingerprints,
local game drafts, discovered vocabulary and player progress are reused.
Published clinical terms with usable Basque definitions are the targets; blocked,
draft, phrase and out-of-scope targets are rejected. The existing Euskal WordNet
five-letter ready list supplies auxiliary runs and retains its CC BY 3.0 credits.
No external vocabulary service or new database schema is required.

The crossword constructor supplies a connected skeleton with 4 or 7 target words.
Up to two legal auxiliary runs are added when space permits. Every maximal
horizontal/vertical run of length >=2 is validated; single-cell runs are ignored.
Connected numbered regions carry exact letter multisets, including repetitions.
A bounded MRV solver counts assignments from the entire frozen authorized lexicon,
independently of expected slot answers. Exhaustion is inconclusive. Competing
assignments determine extra givens until a unique solution is proven. Region size
and initial givens vary by difficulty. Generation may fall back from 7 to 4 targets,
or add extra givens; the UI explains this. It never silently widens the target scope.
Too little usable vocabulary results in an explicit unavailable message.

Online modes: daily (Europe/Madrid seed, fixed medium difficulty and small size),
general health, available study specialties, small/large, and optional learning
hints. Basque definitions are visible by default and do not count as hints; the active word is highlighted and can be changed with previous/next controls. No Spanish translation is shown. Auxiliary general words without a Basque definition are explicitly identified; no definitions are invented. An illustration
appears only for an exact matching, practice-approved bundled Health Icons record.
Every requested hint and answer check counts as one aid. Competition score is
elapsed seconds + 30 per aid; lower is better. Personal records, drafts, hints and
completion are saved in this browser, with storage failures surfaced. Shared
challenges use existing corpus and board fingerprints to refuse mismatched boards.

Limits: no multiplayer or trusted server leaderboard; client times and solutions
are inspectable. Local records can compare different board sizes and are labelled
accordingly. Daily reproducibility requires the same corpus snapshot, exclusions
and engine version: this MVP has no centrally published daily board, and corpus
changes can change the day's board. Closed-tab time is excluded; mounted-tab time
uses the wall clock. Large narrow-screen boards scroll inside their own container.
General auxiliary vocabulary is currently limited to the authorized five-letter
list; no new general dictionary has been imported. The game is online-only and is
excluded from print/PDF catalogs. Richer dense layouts and calibrated difficulty
based on learner studies remain future work.

Verification: solver ambiguity/no-solution/repeated-letter/budget cases; 48 seeded
size/difficulty cases; scope, exclusions and editorial filters; malformed geometry,
regions, lexicon, answer keys and uniqueness flags; challenge reproduction; snapshot
import validation and server-rendered accessibility controls. Existing repository
suite, TypeScript, production build and manual browser checks cover integration.

Layout update: compact headings and collapsed mode/instruction panels reduce the
space before the board. Cell size adapts to viewport height and width. A sticky
active-definition panel keeps the clue and remaining regional letters available
while scrolling; the word/letter lists share a bounded panel. Shared game headings
and instructions are compacted, and crossword clues move beside the grid from
1024px; the active crossword clue stays visible on smaller screens.
