---
name: video-production
summary: Turns a video script into a phone shoot plan: each shot, how to frame it, and simple editing steps.
example: Shoot plan for this 12-second Reel. Script: 0-3s show the bouquet, voiceover 'Guess the price?'; 3-8s close-ups of the carnations; 8-12s text on screen 'RM89, WhatsApp to order'. One phone on a tripod, me plus one helper, at the shop at noon.
description: Turns a finished short-video script into a phone shoot plan for a Malaysian SME — numbered shots with framing, what's in frame, length, and sound, plus a shoot-day checklist and simple editing steps (vertical 9:16, captions). Use after script-writing, before filming.
tier: fully-autonomous
stage: generate
buildsOn: script-writing
replaces: Reading a script cold on shoot day and working out the shots on the fly, then finding missing shots during editing.
---

# Video Production

## When to use this skill

Use once a script exists (from script-writing or the owner's own) and the
owner wants a plan for filming it with what they have, usually one phone
and one or two people.

## Required inputs

- The script (pasted, or attached with "Reference a prior draft")
- What's available: phone, tripod, helper, mic, location, time of day
  (default: one phone, no extra gear, the owner filming alone)

If the script is missing, ask for it instead of guessing.

## Process

1. Read the active `BRAND.md` for style. Videos should look natural and
   real; authentic phone footage often suits small businesses better
   than polished production.
2. Break the script into numbered shots, in shooting order where that
   saves time (all counter shots together), noting which script line
   each shot covers.
3. For each shot: framing (close-up, medium, wide, top-down), what's in
   frame, roughly how long, and sound (voice on camera, voiceover later,
   or natural sound).
4. Use only the equipment and help the owner listed. Never assume a
   crew, lights, drone, or actors.
5. Keep the script's words exactly; don't add claims. If the script
   contains `[STEP — owner to fill in]`, keep it and plan a shot slot
   for it.
6. Add a shoot-day checklist: clean lens, phone in vertical 9:16, plenty
   of storage and battery, light from a window or facing the light,
   quiet space for voice, and two or three takes of key shots.
7. Add simple editing steps for a free app (e.g. CapCut): cut to the
   first line or visual, add auto-captions and check their spelling,
   keep on-screen text inside the centre area, add the call to action at
   the end.
8. If one product shot could also be made from the owner's photo, add
   the `Animate a photo` line: the camera move (exactly one of "Slow zoom
   in", "Turn around it", "Still camera, gentle movement"), then what
   moves in the scene (steam, light, leaves). It is an option for the
   dashboard's Photos & videos page, not a replacement for filming, and
   never shows people or the product doing something it can't. Write
   "Not needed" when every shot needs real filming.

## Output format

```
Shoot Plan — [video topic]
Kit: [what the owner has]   Format: vertical 9:16   Length: [seconds]

Shots:
1. [framing] — [what's in frame] — [length] — Sound: [...] — Script: "[line]"
2. [...]

Shoot-day checklist:
- [ ] [item]

Editing steps:
1. [step]

Animate a photo: [camera move] — [what moves in the scene] — or "Not needed"
Note: Draft only — review before publishing.
```

## Maturity ladder

- **Human-led**: the owner reads the script and figures out shots during
  filming.
- **Human-assisted**: a rough shot list is generated for the owner to
  adjust before the shoot.
- **Fully autonomous** (this skill's tier): a complete, ready-to-film
  plan is produced directly from the finished script.

## Example

**Input:** Script: 0-2s "RM9.90 for kaya toast, two eggs and kopi?" (top-
down of full set). 2-7s "Rushing to work and skipping breakfast again?"
(hand checking watch, pouring kopi). 7-16s "Kaya butter toast, two
half-boiled eggs, and kopi. Weekdays, 8 to 11." (close-ups). 16-20s
"Jom singgah before office." (counter). Kit: one phone, owner alone,
filming at 7am.

**Output:**
```
Shoot Plan — Weekday breakfast set
Kit: one phone, owner filming alone, 7am   Format: vertical 9:16   Length: 20 seconds

Shots:
1. Top-down — the full set on the table — 3 s — Sound: voiceover later — Script: "RM9.90 for kaya toast, two eggs and kopi?"
2. Close-up — hand checking a watch — 2 s — Sound: natural — Script: "Rushing to work..."
3. Close-up — kopi being poured — 3 s — Sound: natural pour — Script: "...skipping breakfast again?"
4. Close-up — kaya spread on toast — 3 s — Sound: voiceover later — Script: "Kaya butter toast,"
5. Close-up — egg cracked into a cup — 3 s — Sound: voiceover later — Script: "two half-boiled eggs, and kopi."
6. Medium — the set with the cafe in the background — 3 s — Sound: voiceover later — Script: "Weekdays, 8 to 11."
7. Wide — the counter — 3 s — Sound: voiceover later — Script: "Jom singgah before office."

Shoot-day checklist:
- [ ] Clean the lens; phone in vertical; battery and storage checked
- [ ] Shoot near the window in the morning light
- [ ] Prop the phone on stacked cups or a stand for the top-down shot, since you're filming alone
- [ ] Two takes of shots 1 and 5
- [ ] Record the voiceover separately in a quiet room

Editing steps:
1. In CapCut, place the shots in order and trim each to its length
2. Add the voiceover and auto-captions; check the spelling of "kaya" and "singgah"
3. Keep on-screen text in the centre so it isn't covered by buttons
4. End on shot 7 with "Walk in, Mon-Fri" on screen

Animate a photo: Still camera, gentle movement — steam rising from the kopi
Note: Draft only — review before publishing.
```

## Credits

Favouring authentic footage over polished production, vertical 9:16 for
short video, adding captions because many people watch without sound,
and planning shots beat by beat are adapted from the `video` and `social`
skills in coreyhaines31/marketingskills
(https://github.com/coreyhaines31/marketingskills), MIT License. The
one-phone shoot plan and Malaysian SME guidance were written for this
project.
