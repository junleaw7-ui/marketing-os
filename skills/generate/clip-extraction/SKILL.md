---
name: clip-extraction
description: Recommends which moments from a longer video to extract as short-form clips, with reasoning. Use after a longer video exists and needs repurposing into shorter pieces.
tier: human-assisted
stage: generate
buildsOn: video-production
replaces: Scrubbing through a long video manually trying to guess which moment will work as a standalone clip.
---

# Clip Extraction

## When to use this skill

Use when a longer video (or its script/transcript) already exists and the
founder wants recommendations on which moments to extract as standalone
short-form clips.

## Required inputs

- The video's script or transcript
- Target short-form platform (TikTok/Reels/Shorts)

## Process

1. Read `BRAND.md` for tone.
2. Identify 2-4 moments from the provided script/transcript that could
   stand alone with a clear hook and payoff — do not invent content not
   present in the source.
3. For each, note the approximate timestamp/section and why it works as
   a standalone clip.
4. A human should still review and physically cut the clips — this skill
   recommends, it does not process video files.

## Output format

```
Clip Recommendations — [source video topic]

Clip 1: [section/quote] — Why it works standalone: [reasoning]
Clip 2: [section/quote] — Why it works standalone: [reasoning]
...

Note: Draft only — review and cut clips manually; this skill recommends
moments, it does not edit video.
```

## Maturity ladder

- **Human-led**: manually rewatching the whole video to find good clip
  moments.
- **Human-assisted** (this skill's tier): candidate moments are
  identified and reasoned from the script/transcript; a human still cuts
  and approves the actual clips.
- **Fully autonomous**: not implemented — this system has no video
  processing capability, so actual clip cutting always requires a human
  or a separate video tool.

## Example

**Input:** Transcript of the "posting consistency" video script.

**Output:**
```
Clip Recommendations — Posting consistency video

Clip 1: "Your content isn't the problem. Your schedule is." through "The
algorithm doesn't reward good content alone. It rewards consistency." —
Why it works standalone: self-contained hook-to-payoff arc, works without
the rest of the video for context.
Clip 2: "Fix the schedule first. The content will follow." (closing
line, looped as a standalone short) — Why it works standalone: short,
quotable, works as a text-overlay-only clip.

Note: Draft only — review and cut clips manually; this skill recommends
moments, it does not edit video.
```
