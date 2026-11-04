# Table filters

`tablefilter.js` is the local source for `MediaWiki:TableFilter.js`. It supports the character, banner, event and gift tables.

All four tables accept `exclude:word` and `exclude:"a phrase"`. Examples:

- `exclude:swimsuit` hides rows whose searchable names contain “swimsuit”.
- `azusa exclude:swimsuit` combines an included name with an exclusion.
- `exclude:"azusa (swimsuit)" exclude:cycling` applies two independent exclusions.

Exclusions match literal, case-insensitive, Unicode-normalized text. They do not activate keyword buttons or interpret regular expressions. Quotes keep spaces and punctuation in one filter; empty exclusions are ignored. Character and banner exclusions search the configured name cell, Events searches all regional titles, and Gifts searches image alt text. Any excluded match hides the entire row, including a gift row that also contains an included character. Existing gift inclusion matching and highlight behavior are preserved.

Exclusions are preserved when toggles change and when existing filter URLs are serialized or restored. The Events URL format and its section-jump behavior are unchanged.

## Skill filters

Characters and Characters StatChart have advanced filters by skill, in a collapsible section of Template:CharacterTableControls (`wiki-templates/CharacterTableControls`). Its buttons are ordinary toggles of three groups:

- `skill-ex`, `skill-normal`, `skill-passive`, `skill-sub`: the skill slot.
- `target-singletarget`, `target-multitarget`: the damage target count.
- `effect-<value>`: an effect, its name in NFKC and lower case without ASCII characters other than letters and digits (`effect-attackincrease`). Module:SkillFilter writes these buttons (`wiki-templates/SkillFilter`), and `effectValue()` makes the same value from the rows; the two rules have to stay the same.

The rows carry `data-targets` (the four slots' target counts, comma-separated, empty for None) and `data-effects-ex|normal|passive|sub` (each slot's effect names). As in the game's skill filter, a row passes when one of its slots passes the three groups together, any selected value being enough within a group: `skill-ex` with `effect-stun` shows the students with Stun on their EX skill. A character row without `data-targets` doesn't pass while a skill filter is on; header rows still in `tbody` do.

The groups work in links (`#effect-stun_skill-ex`) and in the search box (`effect:stun skill:ex`) as the other toggles do. A link with a skill filter opens the collapsible, setting it up first if MediaWiki hasn't yet (`jquery.makeCollapsible`). The section without its script, or the script without the section, leaves the other filters working.

## Tests

Run the browser checks from the repository root:

```powershell
node TableFilter/events/test-browser.mjs
```

The runner checks the saved Events preview and the character, banner, gift and skill filter fixtures in `test-common-filters.mjs`, using the cached wiki jQuery. These fixtures exercise filtering separately from sorting; the Events checks also use the deployed MediaWiki tablesorter. No wiki writes are performed. The runner rewrites `events/preview.html`, `events/preview-desktop.png` and `events/preview-mobile.png` each time.

The skill filters are also checked against the live pages, with Bucket's data, by `wiki-templates/SkillFilter/dev/panel.js --check`.
