---
name: video-production
summary: Turns a video script into a shot plan: a 15-second video in 3 shots made by AI or filmed by you, or a phone shoot plan for longer videos.
example: Shoot plan for this 12-second Reel. Script: 0-3s show the bouquet, voiceover 'Guess the price?'; 3-8s close-ups of the carnations; 8-12s text on screen 'RM89, WhatsApp to order'. One phone on a tripod, me plus one helper, at the shop at noon.
description: Turns a finished short-video script into a plan for a Malaysian SME. A 15-second video becomes a shot plan of 3 five-second shots (Hook, Show, Ask), each made by AI from the owner's checked product photo or filmed by the owner, with the words said and shown in each, which the system joins into one video. Longer videos get a phone shoot plan — numbered shots with framing, length and sound, a shoot-day checklist and simple editing steps (vertical 9:16, captions). Use after script-writing.
tier: fully-autonomous
stage: generate
buildsOn: script-writing
replaces: Reading a script cold on shoot day and working out the shots on the fly, then finding missing shots during editing.
---

# Video Production

## When to use this skill

Use once a script exists (from script-writing or the owner's own) and the
owner wants a plan for making it with what they have: a product photo for
AI shots, one phone, and one or two people.

- **15 seconds** (or "short", "AI video", or no length given for a
  product video): write a **Shot plan** (below). The system makes the AI
  shots, the owner films the rest, and the server joins them into one
  video with the words burned in.
- **Longer than 15 seconds**: write a **Shoot plan** for filming on the
  phone (further below).

## Required inputs

- The script (pasted, or attached with "Reference a prior draft")
- What's available: phone, tripod, helper, mic, location, time of day
  (default: one phone, no extra gear, the owner filming alone)
- For a shot plan: which product the video is about (its photo is picked
  on the Photos & videos page)

If the script is missing, ask for it instead of guessing. If the product
is not named, ask which product the video is for.

## Shot plan (15 seconds)

A shot plan is 3 shots of 5 seconds, always in this order:

1. **Hook** (0–5 s): the line that makes someone stop scrolling. A
   question the customer really has, or what they will get from watching.
2. **Show** (5–10 s): the product doing what the hook promised — how it
   is used, what it looks like up close. The promise made in the Hook is
   answered here, inside the video, never held back.
3. **Ask** (10–15 s): one plain next step (WhatsApp us, visit the shop,
   order on Shopee) — only a step the brief or BRAND.md gives.

For each shot:
- **Made by**: `AI` (made from the owner's checked product photo; the
  product stays exactly as in the photo, only the camera and the light
  move) or `You film it` (anything AI can't show truthfully: hands using
  the product, hair before and after, the shop, people). Never plan an AI
  shot of the product being used, opened, poured or applied, and never one
  with people: AI can only move the camera around the real photo.
- **Picture**: what is on screen, in one plain sentence.
- **Camera** (AI shots only): exactly one of "Slow zoom in", "Turn around
  it", "Still camera, gentle movement".
- **Words**: what is said in that shot, also shown as its subtitle. At
  most 11 words, because that is what fits in 5 seconds spoken at an easy
  pace. For an AI shot the video's own voice says them; for a shot the
  owner films, the owner says them while filming (or leaves the shot
  silent and the subtitle carries them).

Then add:
- **Hook B**: a second Hook line, different in angle, at most 11 words.
  It is for a test where only the Hook changes and Show and Ask stay the
  same, so one test answers one question.
- **Before you film**: only for owner shots — phone vertical, 5 seconds or
  a little more, good light; film only people who agreed to be in it; no
  music the business does not have the right to use.
- **Check after making**: every AI shot is compared with the real
  product before it is used (label, colours, shape). The voice may not say
  the words exactly; the subtitle always shows them.

Use only details in the brief, the script, BRAND.md or the library. No
claim the product can't stand behind (no "cures", no "guaranteed", no
results in a set number of days), no price or offer that isn't given.
Anything missing is written as `[NEED: ...]`.

## Shoot plan (longer videos): process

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

## Output format: shot plan

```
Shot Plan — [video topic]   Length: 15 seconds (3 shots of 5 seconds)   Format: vertical 9:16

1. Hook (0–5 s) — Made by: [AI / You film it] — Camera: [move, AI only]
   Picture: [...]
   Words: "[at most 11 words]"
2. Show (5–10 s) — Made by: [...] — Camera: [...]
   Picture: [...]
   Words: "[...]"
3. Ask (10–15 s) — Made by: [...] — Camera: [...]
   Picture: [...]
   Words: "[...]"

Hook B (for a test that changes only the hook): "[at most 11 words]"

Before you film: [only for owner shots]
Check after making: [one line]
```

End with the `video_plan` make card (see MAKE CARDS): the same 3 shots,
`maker` "ai" or "owner", `motion` for AI shots ("push" = Slow zoom in,
"orbit" = Turn around it, "ambient" = Still camera, gentle movement), the
same words, and `hook_b`. Leave the card out when you are asking for
missing inputs.

## Output format: shoot plan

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
```

## Example: shot plan

**Input:** Script for a 15-second TikTok about IDEX Ginseng Active
Shampoo 400ml, for an oily scalp. The owner has the product photo and
will film one shot.

**Output:**
```
Shot Plan — Ginseng Active Shampoo   Length: 15 seconds (3 shots of 5 seconds)   Format: vertical 9:16

1. Hook (0–5 s) — Made by: AI — Camera: Slow zoom in
   Picture: the bottle on a wooden salon counter, soft light
   Words: "Scalp feels oily again by lunchtime?"
2. Show (5–10 s) — Made by: You film it
   Picture: your hand pumping the shampoo into the other palm
   Words: "Ginseng Active Shampoo, for a fresh-feeling scalp."
3. Ask (10–15 s) — Made by: AI — Camera: Still camera, gentle movement
   Picture: the bottle close up, light moving across the label
   Words: "WhatsApp us to order yours."

Hook B (for a test that changes only the hook): "Washing your hair every day and still oily?"

Before you film: phone vertical, film 6 seconds by a window, hands only.
Check after making: compare both AI shots with your real bottle; the subtitle shows the words even if the voice says them differently.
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
```

## Credits

Favouring authentic footage over polished production, vertical 9:16 for
short video, adding captions because many people watch without sound,
and planning shots beat by beat are adapted from the `video` and `social`
skills in coreyhaines31/marketingskills
(https://github.com/coreyhaines31/marketingskills), MIT License. The
one-phone shoot plan and Malaysian SME guidance were written for this
project. The 15-second shot plan's fixed scene roles and the word budget
tied to the scene length (at most 11 words for 5 seconds) follow
rishidandu/cutagent (https://github.com/rishidandu/cutagent), MIT License.
Keeping the hook's promise inside the video, marking what AI makes and
what the owner must film and check, and a test that changes one thing
only follow a set of short-video planning prompts the owner shared on
12 Dec 2026.
