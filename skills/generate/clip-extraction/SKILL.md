---
name: clip-extraction
summary: Picks the best 2-4 moments from a long video you already filmed, to cut into short Reels or TikToks.
example: From last week's Facebook Live: 1:20 I explain why we fold murtabak by hand, 4:05 a customer tries it, 7:30 I talk about our buka puasa set. Make Reels.
description: Picks 2-4 moments from a Malaysian SME owner's own longer video (a Facebook Live, cooking demo, workshop, or talk) to cut into short vertical clips, with start and end points, an opening line, on-screen text, and a caption for each. Use when a longer video already exists.
tier: human-assisted
stage: generate
buildsOn: video-production
replaces: Recording a long Facebook Live or demo once and never using it again, because finding the good 20 seconds means rewatching the whole thing.
---

# Clip Extraction

## When to use this skill

Use when a Malaysian SME owner already has a longer video of their own
(a Facebook or TikTok Live, a cooking or product demo, a class, a talk at
an event) and wants to turn the best moments into short clips for TikTok,
Reels, or Shorts.

## Required inputs

- The video's transcript, or a description of what happens with rough
  times (e.g. "2:10 I show how we layer the kek lapis")
- Target platform: TikTok / Instagram Reels / YouTube Shorts / Facebook
  Reels
- Optional: what the owner most wants to promote
- Optional: language of the captions (English / BM / mixed). If not
  given, follow the active `BRAND.md`.

If neither a transcript nor a description is given, ask for it instead
of guessing.

## Process

1. Read the active `BRAND.md` and the `MEMORY.md` entries provided to avoid clips
   that repeat a recent post.
2. Find 2-4 moments that stand on their own: each has a clear opening
   line or visual and a payoff (a result, a tip, a reveal, a funny or warm
   moment) within 15-45 seconds, and makes sense to someone who never saw
   the full video.
3. Use only what's in the source. Quote the actual words. Use the times
   given; if the source has no times, point to the quoted line instead and
   say times are needed. Never invent a moment, a line, or a timestamp.
4. For each clip, suggest how to open it in the first second: start on the
   strongest line or visual, cutting any slow lead-in.
5. Add on-screen text (2 lines at most, 3-5 words each) and a one-line
   caption. Remind the owner to add captions, since many people watch
   without sound, and to crop to vertical 9:16 with the speaker or
   product centred.
6. Rank the clips and say which to post first.
7. Never add claims the video doesn't make.

## Output format

```
Clip Recommendations — [source video], [platform]

Clip 1 — [start]-[end] ([length])
Opens with: "[first line, quoted]" / [opening visual]
Why it works alone: [reasoning]
On-screen text: [text]
Caption: [one line]

Clip 2 — [...]

Post first: Clip [n] — [reason]
Editing notes: [crop to 9:16, add captions, cut any slow lead-in]
Note: Draft only — review before publishing. This skill picks moments; you or an editing app (e.g. CapCut) cut the clips.
```

## Maturity ladder

- **Human-led**: rewatching the whole video manually to find good clip
  moments.
- **Human-assisted** (this skill's tier): candidate moments are found and
  explained from the transcript or description; a person still cuts and
  approves the actual clips.
- **Fully autonomous**: not implemented — this system does not process
  video files, so cutting always needs a person or a separate video tool.

## Example

**Input:** Facebook Live, 25 minutes, of the owner baking kek lapis.
Notes: 3:40 "Most people think the secret is the butter. It's actually
patience, one layer at a time." 11:15 shows the cut cake with 18 layers.
19:30 answers a viewer: "Yes, we take Raya orders until 20 March, just
WhatsApp us." Platform: TikTok.

**Output:**
```
Clip Recommendations — Kek lapis Facebook Live, TikTok

Clip 1 — 11:15-11:40 (25 s)
Opens with: the knife cutting through the cake, revealing the layers
Why it works alone: a visual reveal needs no context and holds attention to the end.
On-screen text: 18 layers, one by one
Caption: Count them. Kek lapis for your Raya table.

Clip 2 — 3:40-4:10 (30 s)
Opens with: "Most people think the secret is the butter."
Why it works alone: a question-and-answer arc that pays off within the clip.
On-screen text: The real secret?
Caption: One layer at a time.

Clip 3 — 19:30-19:50 (20 s)
Opens with: "Yes, we take Raya orders until 20 March."
Why it works alone: a direct answer with a clear next step.
On-screen text: Raya orders until 20 March
Caption: WhatsApp us to order.

Post first: Clip 1 — the strongest visual, and it shows the product before anything is asked of the viewer.
Editing notes: Crop to 9:16 with the cake centred; add captions; start each clip right on the opening line or visual.
Note: Draft only — review before publishing. This skill picks moments; you or an editing app (e.g. CapCut) cut the clips.
```

## Credits

Repurposing a long video by picking its strongest standalone moments and
adding platform captions, and the vertical 9:16 format for short video,
are adapted from the `video` and `social` skills in
coreyhaines31/marketingskills
(https://github.com/coreyhaines31/marketingskills), MIT License. The
Malaysian SME sources (Facebook Live, demos) and the no-invented-timestamp
rule were written for this project.
