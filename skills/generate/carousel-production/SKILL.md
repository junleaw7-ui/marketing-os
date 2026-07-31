---
name: carousel-production
description: Drafts the slide-by-slide text content and layout notes for a multi-slide carousel post. Use for carousel-format content, distinct from a single-image caption.
tier: fully-autonomous
stage: generate
buildsOn: caption-writing
replaces: Figuring out how to split one idea across 6-10 slides without it feeling padded or repetitive.
---

# Carousel Production

## When to use this skill

Use when the founder wants a multi-slide carousel post (Instagram/
LinkedIn document post) drafted slide by slide.

## Required inputs

- Topic
- Platform
- Approximate number of slides (or "you decide")

## Process

1. Read `BRAND.md` for voice and the tail of `MEMORY.md` to avoid
   repeating a recent carousel topic.
2. Break the topic into a logical slide sequence: hook slide, 3-7 content
   slides building one idea at a time, one CTA/closing slide.
3. Keep each slide's text short enough to read at a glance — carousels
   fail when slides are too dense.
4. Never invent statistics or claims not provided in the brief.

## Output format

```
Carousel — [topic], [platform]

Slide 1 (Hook): [text]
Slide 2: [text]
Slide 3: [text]
...
Slide N (CTA): [text]

Caption: [short caption to accompany the carousel]
Note: Draft only — review before publishing.
```

## Maturity ladder

- **Human-led**: the founder plans and writes every slide manually.
- **Human-assisted**: a full slide-by-slide draft is generated for the
  founder to trim and finalise.
- **Fully autonomous** (this skill's tier): a complete, platform-ready
  carousel draft is produced directly from a topic.

## Example

**Input:** Topic — why posting consistency beats posting frequency.
Platform — Instagram. 5 slides.

**Output:**
```
Carousel — Why consistency beats frequency, Instagram

Slide 1 (Hook): Posting more isn't the fix. Posting consistently is.
Slide 2: Most SME accounts we see post in bursts — nothing for weeks,
then five posts in two days.
Slide 3: The algorithm rewards a steady rhythm, not a volume spike.
Slide 4: A mediocre post every week beats five great posts once a month.
Slide 5 (CTA): Fix your schedule first. DM us if you want a second
opinion on yours.

Caption: Consistency > frequency. Here's why your posting rhythm matters
more than how much you post.
Note: Draft only — review before publishing.
```
