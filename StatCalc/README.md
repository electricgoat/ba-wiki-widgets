# StatCalc

The character stat calculator of [Blue Archive Wiki](https://bluearchive.wiki) and the tables that share its script: the stat table of character pages (`{{CharacterStatTable}}`), the [Characters StatChart](https://bluearchive.wiki/wiki/Characters_StatChart) with every character in one table, the affection tables (`{{CharacterAffectionTable}}`), the potential tables (`{{CharacterPotentialTable}}`) and the Mindscape Bloom tables (`{{CharacterEngraveTable}}`; Engrave is the game's internal name). They are separate files here and one script on the wiki, built from them.

## Files and wiki destination

| Local file | Destination |
| --- | --- |
| [calc.js](calc.js), [table.js](table.js), [chart.js](chart.js), [affection.js](affection.js), [potential.js](potential.js), [engrave.js](engrave.js), [init.js](init.js) | Sources, built in this order |
| [dist/StatCalc.js](dist/StatCalc.js) | `MediaWiki:Gadget-StatCalc.js` (the StatCalc gadget) |
| [Category_Pages_with_StatCalc.wikitext](Category_Pages_with_StatCalc.wikitext) | `Category:Pages with StatCalc` (hidden tracking category) |
| [statCalc.html](statCalc.html), [statChart.html](statChart.html) | Local previews of a character page's tables and of the chart, running `dist/StatCalc.js` |

- **calc.js**: the data tables, the stat math, each stat table's state and recalculation, and what character pages and the chart share: the rarity stars, the equipment slots and their controls' handlers.
- **table.js**: the stat table of a character page (`initStatCalc`).
- **chart.js**: the chart (`initStatChart`): its controls, its rows, the ranks and percentiles of every stat, and its two affection controls and Engrave control.
- **affection.js**: the affection tables, and their link into the stat tables: each takes its own table's bonus (main) and its other versions' (alt).
- **potential.js**: the potential tables.
- **engrave.js**: the Engrave tables, a level's totals, and their link into the stat tables. A table or a chart row gives the bonuses of each level in turn in `data-engrave`, each level's ended by a semicolon (`HP +37;Attack +0.29%;`), and the highest level the student can reach in `data-max-level`. Bonuses to stats the calculator doesn't have (EX Skill Damage, Buff Duration, ...) only count in the table's total.
- **init.js**: the one ready handler. It starts the affection tables, the stat table, the chart, the affection link, the potential tables and the Engrave tables, in that order, each on its own: one that throws doesn't stop the others. Each part attaches its handlers where it creates its controls.

## Where it runs

- **A character page** has one stat table; affection tables, the student's own first, then the other versions' that a DPL query on the page brings in; a potential table; and an Engrave table. The calculator starts with the affection tables at rank 50, and the potential and Engrave ones at level 0.
- **The chart** is a DPL table of every character (`Template:StatChartTable` and the `Template:StatChartRow*.dpl` templates). Each row carries `data-character-id` and `data-character-name`, and hidden cells with the unique weapon, the unique gear, the affection levels and the Engrave bonuses, which count once the reader turns them on. The code that looks unused on character pages carries the chart: a row's own affection by its id, its other versions' by its name.
- **Forms** (Hoshino (Battle) Attacker, Shun (Swimsuit) Kid) have no affection table of their own. On their pages the DPL brings their versions' tables; on the chart they take their version's table (`affectionFormOf`).

## Bonuses

A stat is `(base + flat bonuses) × (1 + percentages)`, rounded up, with the percentages of every source added together, as in the game: equipment, unique gear, unique weapon, affection, potential and Engrave (`sumBonus` in calc.js). `addBonus` multiplies in whole 1/10000, as the game does: in floating point 100 × 1.93 is a little over 193, and rounds up to 194.

Critical Damage is counted in 1/100 of a percent, as in the game's data and like its bonuses (a T10 Hat gives 2000), and shown as a percentage in the tables and their tooltips (`statText`). The pages give its base in whole percent (`200%`, `200` on the chart), so `initStats` multiplies it by 100.

A unique gear has one or two bonuses, each a stat and a flat value, CC Strength included: `data-stat-t1` and `data-stat-t1-value`, then `data-stat-t1-2` and `data-stat-t1-2-value`. Bonuses to stats the calculator doesn't have (Explosive Efficiency, Healing Dealt, ...) aren't counted.

## Loading

The script is the StatCalc gadget, loaded only on the pages of `Category:Pages with StatCalc`: `{{CharacterStatTable}}` and `{{StatChartControls}}` add them to it (the chart gets its stat data from DPL stand-ins for the character pages' templates, so only its controls can). The category is hidden, like FragCalc's and XPtable's. The line in `MediaWiki:Gadgets-definition`:

```
* StatCalc[ResourceLoader|default|hidden|categories=Pages with StatCalc]|StatCalc.js
```

It's a gadget since 2026-10-01. Before, `MediaWiki:Common.js` loaded `MediaWiki:StatCalc.js` on every page; that page now redirects to the gadget's, and nothing should load it: on a page with the gadget, StatCalc would start twice.

- The script runs in a function of its own, so its top-level names aren't globals; nothing else on the wiki uses them (checked 2026-09-30).
- ResourceLoader checks a gadget's syntax before serving it, and serves a parse error in place of a script it rejects: MediaWiki 1.46 accepts ES2017 at most, so no optional chaining, `??` or object spread. The build uses nothing past ES2015 (`const`, template literals, `for…of`). The check below gives the page the script past that validation and unminified, so only its `--candidate served` run, after a deploy, shows what ResourceLoader made of it.
- A page loads the gadgets it was rendered with, and the CDN keeps a rendered page for a day or more. A change to `MediaWiki:Gadgets-definition` refreshes none of those copies; an edit to a template the pages use purges them all. So a gadget has to exist before its category goes on pages: on 2026-10-01 the category came nine minutes earlier, and the pages the CDN cached in between were served without StatCalc and had to be purged.

## Build and deploy

```powershell
node StatCalc/build.mjs          # writes dist/StatCalc.js
node StatCalc/build.mjs --check  # fails when dist/StatCalc.js isn't the build of the sources
node StatCalc/build.mjs --diff   # the build against the live script, blank lines aside (read-only)
```

Commit `dist/StatCalc.js` with the sources. To deploy, replace the whole of `MediaWiki:Gadget-StatCalc.js` with it. Readers get the new script within about five minutes.

## Checks

```powershell
node StatCalc/test/live-check.mjs [--baseline file] [--candidate file|served] [filter ...]
```

Read-only. It loads live pages (Shiroko, Yoshimi, Airi, Hoshino (Battle) Attacker and the chart) in Vector, Citizen, Citizen's mobile view and Minerva, gives them the baseline (the live script's revision, or a file) and then the candidate (`dist/StatCalc.js`), each swapped for the gadget's code in its ResourceLoader response. It plays the same clicks, typing, sorting and filtering on both and compares everything shown: each stat on its own, with its rank and tooltip, on a character page as in every chart row; the controls, the boxes, affection and Engrave totals, and potential bonuses. `--candidate served` leaves the page's script as the wiki serves it, to check a deploy. Every load is a first visit to the page as the wiki renders it now: in a browser context of its own, as ResourceLoader keeps gadgets in localStorage and one taken from there never comes by to be swapped, and at an address of its own, as the CDN keeps a copy of each address. So it doesn't show what the CDN serves readers. A filter keeps the runs whose "page/skin" contains it (`Shiroko`, `minerva`, `StatChart/vector`).

It exits 1 when anything differs, an action fails, the candidate throws, or a page doesn't load the gadget or loads the old `MediaWiki:StatCalc.js` as well. Differences are expected when a change is meant to alter results; a refactor has none.

A run that differs prints how many differences each stat has, then the first 12 of them. `by stat: crit_damage 4004` alone means that only Critical Damage changed; what differs outside the stats (a box, a total, the chart's order) is counted after them, as in `by stat: attack 3168; other: sortedByAttack 1, filtered 1`. The wiki renders the page anew for each of the two loads, so an edit made in between shows up as a difference too: look at `list=recentchanges` before believing an unexpected one.

It needs Chrome or Edge (`STATCALC_TEST_BROWSER` names another Chromium executable) and the network, and takes about ten minutes for all 20 runs. Each process has a browser of its own and deletes its profile (`statcalc-browser-*` in the temp folder) when it ends, also after an error or Ctrl+C, so filters can run in parallel, one process each: 12 at a time went through all 20 runs twice in a minute and a half.
