---
name: thumbnail-and-cover-design
description: Produces a design brief for a video thumbnail or carousel cover slide, optimised for click-through. Use for the single "cover" image of a video or carousel, distinct from full image generation.
tier: human-assisted
stage: generate
buildsOn: image-generation
replaces: Picking a random frame as a thumbnail instead of designing one deliberately for click-through.
---

# Thumbnail & Cover Design

## When to use this skill

Use when a video or carousel needs a dedicated thumbnail/cover slide
designed specifically to earn a click, distinct from the content inside.

## Required inputs

- What the video/carousel is about
- The hook or main promise of the content

## Process

1. Read `BRAND.md` for tone — thumbnails should be attention-earning
   without being misleading clickbait.
2. Base the design on the actual hook/promise given — the thumbnail
   should accurately represent what's inside.
3. Recommend bold, legible text overlay (short — 3-6 words) plus visual
   direction.
4. Never suggest an exaggerated claim on the thumbnail that isn't
   supported by the content itself.

## Output format

```
Thumbnail Brief — [content topic]

Text overlay: [short text]
Visual direction: [description]
Why this earns a click: [reasoning tied to the actual hook]

Note: Draft only — review the produced thumbnail before use.
```

## Maturity ladder

- **Human-led**: a random frame or afterthought image used as the
  thumbnail.
- **Human-assisted** (this skill's tier): a deliberate thumbnail brief is
  generated; a human still produces and approves the final image.
- **Fully autonomous**: not the target design — thumbnail effectiveness is
  visual and subjective enough to keep a human check in the loop.

## Example

**Input:** Video about why posting consistency beats frequency. Hook —
"Your content isn't the problem. Your schedule is."

**Output:**
```
Thumbnail Brief — Posting consistency video

Text overlay: "Your Schedule Is The Problem"
Visual direction: Founder mid-sentence, direct eye contact with camera,
bold white text bar across the lower third, high contrast.

Why this earns a click: Directly reflects the hook's contrarian angle
without exaggerating — curiosity-driven, not misleading.

Note: Draft only — review the produced thumbnail before use.
```
