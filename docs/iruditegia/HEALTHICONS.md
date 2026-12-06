# Health Icons — IRUDITEGIA

Source: https://healthicons.org/ / https://github.com/resolvetosavelives/healthicons

License: CC0-1.0 (icons), https://creativecommons.org/publicdomain/zero/1.0/.

Pinned upstream commit: `df98bb14d121d5584aa8ea325785fe5fd3f213d9`. The catalog contains 775 distinct outline SVG source paths and original metadata, including Git blob hashes and byte counts. Other styles and PNG variants are deliberately excluded to avoid counting the same concepts multiple times.

## Import

From the repository root, with Node and Git available:

```sh
node scripts/importHealthIcons.mjs
node scripts/importHealthIcons.mjs --check
```

Alternatively, supply a local directory containing the pinned collection's outline category folders:

```sh
node scripts/importHealthIcons.mjs /path/to/outline
```

The importer verifies all source SVGs against the pinned catalog before writing, rejects modified existing files rather than overwriting them, and preserves Servier resources. Imported files are static under `public/iruditegia/healthicons/outline`; only requested assets should be fetched in the browser.

## Editorial status

The inventory is not a student-ready bilingual dictionary. The pilot has eleven imported assets pending visual and semantic review. Keep `enabled: false` until that review and game/print integration are completed. Do not infer a Basque or Spanish translation from the English filename or tags. Link approved concepts through the published lexical entry's stable code. Do not activate every asset automatically: general symbols, typography and nonclinical icons may not be suitable for games.

No change to the Servier library, lexical database, app navigation, or current game behavior is intended.
