---
name: carousel-creator
description: Writes slide-by-slide scripts for Instagram/LinkedIn carousel posts promoting Pixel & Co.'s own expertise or services. Use when the founder wants a multi-slide carousel, not a single caption.
---

# Carousel Creator

## When to use this skill

Use when the founder wants a multi-slide carousel post (Instagram or
LinkedIn) — typically to break down a tip, a mini case study, or a
"here's what we learned" narrative across several slides. Not for a
single-image caption (use `social-post-generator`).

## Required inputs

- Platform (Instagram / LinkedIn)
- Topic or angle for the carousel
- Optional: target number of slides (default 5-7 if not specified)

## Process

1. Read `BRAND.md` for voice and tone.
2. Read the tail of `MEMORY.md` to avoid repeating a recent carousel
   topic.
3. Structure as: hook slide (slide 1), 3-5 content slides building the
   idea, one CTA/closing slide.
4. Keep each slide's text short — carousels are skimmed, not read like
   an article. One idea per slide.
5. Never invent stats, client numbers, or results not in the brief.

## Output format

```
Platform: [platform]
Topic: [topic]

Slide 1 (hook): [text]
Slide 2: [text]
Slide 3: [text]
Slide 4: [text]
Slide 5 (CTA): [text]

Note: Draft only — review before publishing.
```

## Example

**Input:** Instagram, topic — "3 things SME owners get wrong about
social media."

**Output:**
```
Platform: Instagram
Topic: 3 things SME owners get wrong about social media

Slide 1 (hook): 3 things we see SME owners get wrong about social
media (and #2 surprises most people)

Slide 2: Mistake #1 — Posting only when there's a sale. Your audience
should hear from you when things are normal too, not just when you
want something.

Slide 3: Mistake #2 — Copying what big brands do. Big brand playbooks
are built for big brand budgets and audiences. What works for an SME
often looks completely different.

Slide 4: Mistake #3 — Treating every platform the same. A caption that
works on LinkedIn usually falls flat on Instagram, and vice versa.

Slide 5 (CTA): Want a second opinion on your current approach? Send us
a DM.

Note: Draft only — review before publishing.
```
