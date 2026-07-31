---
name: video-production
description: Produces a shootable video brief (shot list, framing, pacing notes) from a finished script. Use after script-writing, before filming.
tier: fully-autonomous
stage: generate
buildsOn: script-writing
replaces: Reading a script cold on shoot day and figuring out shots on the fly.
---

# Video Production

## When to use this skill

Use once a script exists (via script-writing or otherwise) and a
shootable production brief is needed before filming.

## Required inputs

- Full script
- Filming context (e.g. phone camera, one person, office setting)

## Process

1. Read `BRAND.md` for tone — visual direction should support "confident,
   approachable," not overly polished/corporate.
2. Break the script into shots matched to filming context given — do not
   assume equipment or crew not mentioned.
3. Note pacing (roughly how long each shot/section should run based on
   the script's length).
4. Keep recommendations realistic for the stated filming context.

## Output format

```
Video Production Brief — [topic]

Shot list:
1. [shot] — pairs with script section: "[script excerpt]"
2. [shot] — pairs with script section: "[script excerpt]"
...

Pacing notes: [guidance]

Note: Draft only — review before the shoot.
```

## Maturity ladder

- **Human-led**: the founder reads the script and figures out shots
  during filming.
- **Human-assisted**: a rough shot list is generated for the founder to
  adjust before the shoot.
- **Fully autonomous** (this skill's tier): a complete, ready-to-film shot
  list is produced directly from the finished script.

## Example

**Input:** Script from the earlier example, filming context — phone
camera, founder alone, office.

**Output:**
```
Video Production Brief — Why inconsistent posting hurts SME marketing

Shot list:
1. Direct-to-camera, close framing — pairs with: "Your content isn't the
   problem. Your schedule is."
2. Direct-to-camera, slightly wider — pairs with: "We see this
   constantly — great content, posted twice, then silence for a month."
3. Cut back to close framing for emphasis — pairs with: "The algorithm
   doesn't reward good content alone. It rewards consistency."
4. Direct-to-camera, close, for CTA — pairs with: "Fix the schedule
   first. The content will follow."

Pacing notes: Aim for roughly 7-8 seconds per shot given the ~30-second
script length; keep energy up, minimal pauses.

Note: Draft only — review before the shoot.
```
