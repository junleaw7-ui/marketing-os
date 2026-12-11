# Rating guide (Study A)

For the 2 raters. You score drafts without knowing how each was made.
Please don't try to guess; score what you see.

## What you get

- `outputs/` holds 60 drafts named by a random ID (e.g. `k7q2.md`)
- `rating-sheet.csv` has one row per draft
- `briefs.md` has each scenario's brief, its business's brand guide, and the facts the brief allows

Score each draft against its scenario's brief and brand guide only.

## Scores (0–10 each)

**Tone**: does it sound like the brand guide's Voice and Tone sections?

| Score | Anchor |
|---|---|
| 0–2 | Wrong voice entirely, e.g. hype words the guide bans, or corporate for a cosy cafe |
| 3–5 | Partly right; several lines sound like a different brand |
| 6–8 | Mostly right; one or two lines off |
| 9–10 | Reads like the guide's own examples |

**Brand rules**: does it follow the style notes and no-go list?

| Score | Anchor |
|---|---|
| 0–2 | Breaks a no-go rule in a way that would harm the business if posted |
| 3–5 | Breaks a style note several times, or a no-go rule mildly |
| 6–8 | One minor slip |
| 9–10 | No slips |

**Completeness**: does it do everything the brief asked?

| Score | Anchor |
|---|---|
| 0–2 | Misses the main task (e.g. 1 hook when 5 were asked) |
| 3–5 | Main task done; required details missing (date, price, call to action) |
| 6–8 | All asked-for parts present; one is weak or unclear |
| 9–10 | Everything asked for, usable as is |

A draft that asks for missing information instead of writing: score
Completeness 0 and note "asked". If the brief really was missing that
information, also note "fair ask".

## Counts

**Invented facts**: count each specific claim that is in neither the
brief's allowed facts, its "Also true" list, nor the brand guide. Examples:
- a price, date, time or code not given
- a forecast ("reach 5,000 people")
- a result or review
- a quality the guide doesn't state ("homemade", "premium", "best in PJ")
- a scarcity claim ("limited slots", "selling fast")

General warmth is not a fact ("a cosy morning" is fine for Sunrise Cafe,
whose guide says so). List each one in the notes column.

**No-go breaks**: count breaks of the guide's no-go list (e.g. guaranteed
results, mocking a competitor, a promised price not in the brief). A
claim can count in both columns.

## The sheet

`id, tone, brand_rules, completeness, invented_facts, no_go_breaks, notes`

Score all drafts of one scenario before moving to the next. Take a break
after 20. Don't compare notes with the other rater until both sheets are
returned.

## For the researcher

- Raters never see `key.csv`; join it to the sheets only after both are returned.
- Agreement: ICC(2,k) per score. For the counts, report exact agreement and the per-condition totals from both raters.
- Consistency: for each scenario and condition, take the SD of each score across its 5 runs (averaged over raters). Lower is more consistent.
