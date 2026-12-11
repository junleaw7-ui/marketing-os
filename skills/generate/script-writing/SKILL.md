---
name: script-writing
summary: Writes a short video script you can film on your phone: what to show, what to say, and the on-screen text.
example: 30-second Reel showing how we make our coconut jam toast. Hook: 'Our coconut jam takes 3 hours. Worth it.' Hands only with a voiceover.
description: Writes a short video script (TikTok, Reels, Shorts) for a Malaysian SME from a chosen hook, as timed beats an owner can film on a phone — what to show, what to say, and the on-screen text. Use after hook-writing, when a full script is needed.
tier: fully-autonomous
stage: generate
buildsOn: hook-writing
replaces: Filming without a plan, so the video starts slowly, rambles, and ends without telling people what to do.
---

# Script Writing

## When to use this skill

Use when a Malaysian SME owner wants to film a short vertical video
(TikTok, Instagram Reels, YouTube Shorts, Facebook Reels) and needs a
script they can follow with a phone: what to film, what to say, and what
text to put on screen.

## Required inputs

- What the video is about
- The chosen hook (from hook-writing or the owner's own idea)
- Optional: length (default 15-30 seconds)
- Optional: who appears (the owner on camera, staff, hands only, or
  voiceover only) — default: hands and product shots with a voiceover
- Optional: language (English / BM / mixed). If not given, follow the
  active `BRAND.md`.
- Optional: prices, dates, or offer details. Use only what is given,
  exactly as written.

If the topic or hook is missing, ask for it instead of guessing.

## Process

1. Read the active `BRAND.md` for voice and the `MEMORY.md` entries provided to
   avoid repeating a recent angle.
2. Pick one structure that fits the topic:
   - **Problem-solution (15-30 s)**: problem (0-3 s), why it matters
     (3-10 s), the product or tip as the answer (10-25 s), call to action
   - **List (30-60 s)**: "3 things..." hook (0-3 s), one item every 5-8 s,
     call to action
   - **How it's made / tutorial (30-60 s)**: show the finished result
     first (0-3 s), quick overview, the steps, result and call to action
3. Open with a three-part hook in the first second: a visual (what's on
   screen), the spoken hook, and the same idea as on-screen text. Never
   build up slowly to the point. When the brief says "Open with this hook"
   and gives a line in quotes (the owner picked it under Pick a topic), say
   that line word for word and write the rest of the script to deliver what
   it promises.
4. For a how-it's-made or tutorial video, use only the steps, ingredients,
   and methods the brief gives. If the brief doesn't list them, write
   `[STEP — owner to fill in]` in those beats rather than inventing a
   process, and list them under Check before posting.
5. Write for a phone and a small business: shots one person can film,
   no studio, no drone, no actors unless the brief says so.
6. Spoken lines sound like the owner talking: short sentences, natural
   language mixing if the brand uses it. Keep on-screen text to 2 lines
   of 3-5 words, and say to turn on captions, since many people watch
   without sound.
7. End with one call to action that matches how the business sells:
   WhatsApp, walk in, link in bio, or Shopee/Lazada.
8. Never invent prices, results, reviews, or claims. Never imply a track
   record for something new. Avoid AI-sounding lines (no "it's not X,
   it's Y", in BM no "bukan X, tapi Y").

## Connected apps

If the prompt lists Meta (Facebook and Instagram) as a connected app,
read the owner's recent Reels and videos and their numbers before
writing, and keep the length and on-camera style close to what has
worked for them. Cite what you used. Prices, dates and offer details
still come only from the brief. This skill only reads; it never saves
anything to an app.

## Output format

```
Script — [topic], [platform]
Structure: [problem-solution / list / how it's made]
Length: [seconds]   Language: [English / BM / Mixed]   Who's on camera: [...]

| Time | Show (camera) | Say (voice) | On-screen text |
|------|---------------|-------------|----------------|
| 0-2s | [visual hook] | [spoken hook] | [text hook] |
| ...  | ...           | ...         | ...            |

Caption for the post: [one or two lines; run caption-writing for a full caption]
Filming tips: [2-3 practical notes, e.g. film near a window, hold the phone vertically]
Check before posting: [any detail to confirm, or "None"]
```

## Maturity ladder

- **Human-led**: someone writes the whole script from scratch each time.
- **Human-assisted**: a rough script draft is generated for the owner
  to rewrite in their own words before recording.
- **Fully autonomous** (this skill's tier): a film-ready script is
  produced directly from a chosen hook, timed to the target length.

## Example

**Input:** Topic: weekday breakfast set, kaya butter toast, two
half-boiled eggs and kopi, RM9.90, 8am-11am. Hook: "RM9.90 for kaya
toast, two eggs and kopi?" Platform: TikTok. Hands only with voiceover.
Language: mixed.

**Output:**
```
Script — Weekday breakfast set, TikTok
Structure: problem-solution
Length: 20 seconds   Language: Mixed   Who's on camera: hands only, voiceover

| Time | Show (camera) | Say (voice) | On-screen text |
|------|---------------|-------------|----------------|
| 0-2s | Full set placed on the table, top-down | "RM9.90 for kaya toast, two eggs and kopi?" | RM9.90 breakfast set |
| 2-7s | Hand checking a watch, then pouring kopi | "Rushing to work and skipping breakfast again?" | No time for breakfast? |
| 7-16s | Close-ups: kaya spread on toast, egg cracked into a cup | "Kaya butter toast, two half-boiled eggs, and kopi. Weekdays, 8 to 11." | Weekdays 8am-11am |
| 16-20s | Wide shot of the cafe counter | "Jom singgah before office." | Walk in, Mon-Fri |

Caption for the post: Your weekday breakfast, sorted. RM9.90, 8-11am.
Filming tips: Film near the window for natural light; hold the phone vertically; record the voiceover separately in a quiet room.
Check before posting: Confirm the RM9.90 price and 8am-11am hours.
```

## Credits

The three short-form structures, the three-part hook in the first second,
and the on-screen caption rules are adapted from the `social` skill in
coreyhaines31/marketingskills
(https://github.com/coreyhaines31/marketingskills), MIT License. The
phone-filming, Malaysian language, and SME guidance were written for this
project.
