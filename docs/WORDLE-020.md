# WORDLE-020 — separate medical solutions and general guesses

657 distinct five-letter forms from the internal ready subset with direct evidence from [Euskal WordNet / MCR / OMW](https://github.com/omwn/omw-data/blob/main/wns/mcr/wn-data-eus.tab), blob ac7f259060e6ff06e39998e2232aa9a12f053330. [Upstream index](https://github.com/omwn/omw-data/blob/main/index.toml), package omw-eu, [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). IXA; Elisabete Pociello, Eneko Agirre and Izaskun Aldezabal, Methodology and construction of the Basque WordNet, LRE 45(2), 121–142. Changes: select exact five-letter lemma forms, filter internal ready status, uppercase, deduplicate. No definitions or examples copied. Attribution visible in player.

Snapshot 2026-12-07: 445 published clinical five-letter forms (raw DB count), 367 overlap, 290 additional forms; raw union 735 before runtime hard exclusions. Internal staging: 728 ready and 962 pending; 266 distinct Lexikoa-referenced forms (229 ready, 37 pending), overlapping other sources. Exclude Lexikoa-only and Apertium-only records until reuse rights and editorial readiness are confirmed. No new DB permissions or changes to medical records. Ready means editorial selection, not independent linguistic audit.

Static snapshot avoids a second database or exposing a private schema. Refresh through reviewed release. Clinical blocked/archived entries are not reintroduced unless a separate published clinical entry supports the form. Daily targets still come only from the published Oposik daily record and matching clinical entry.

Crossword 3.1: unique displayed clues, at least three deterministic trials where possible; prefer crossings and compactness, preserve requested count. Old shared links retain version guards; saved games not regenerated.

Visual practice: rotate existing verified Health Icons and Servier illustrations by round without new assets or changes to printed snapshot identity; practice missed or hinted concepts again. No publication of 234 extracted Servier metadata records or 20 pending upload assets.
