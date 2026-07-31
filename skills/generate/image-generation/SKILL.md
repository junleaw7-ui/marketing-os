---
name: image-generation
description: Produces a detailed image-generation prompt and creative direction for a specific post, ready to feed into an image tool. Use when a static visual is needed, not for video or carousel-specific direction.
tier: human-assisted
stage: generate
buildsOn: brand-voice-and-taste
replaces: Staring at an empty image-generation tool with no clear brief, producing generic-looking output.
---

# Image Generation

## When to use this skill

Use when a single static image is needed for a post and the founder wants
a detailed, ready-to-use prompt plus creative direction — this system
drafts the prompt and direction; the founder runs it through an image
tool and reviews the result.

## Required inputs

- Post topic and caption (if already written)
- Any brand colours or visual constraints already established

## Process

1. Read `BRAND.md` for tone — image direction should feel "professional
   but warm," not generic stock-photo styling.
2. Base the image concept on the actual topic/caption given.
3. Produce both a usable text-to-image prompt and a plain-English
   description of mood, composition, and colour, so the founder can
   brief either an AI image tool or a human designer.
4. Do not invent brand colour codes that haven't been established.

## Output format

```
Image Brief — [topic]

Prompt (for image tool): [detailed prompt]

Mood: [description]
Composition: [description]
Colours: [description, or "use existing brand colours" if not specified]

Note: Draft only — review the generated image before use; AI image
output can be inconsistent and needs a human check.
```

## Maturity ladder

- **Human-led**: someone opens an image tool with no brief and iterates
  blindly.
- **Human-assisted** (this skill's tier): a detailed prompt and creative
  direction are generated first; a human still runs the tool and approves
  the result — this stays human-assisted because AI image output quality
  is inconsistent enough to always need a check.
- **Fully autonomous**: not the target design for this skill given current
  image-generation reliability; kept human-assisted deliberately.

## Example

**Input:** Topic — announcing a free marketing audit. No brand colours
specified.

**Output:**
```
Image Brief — Free marketing audit announcement

Prompt (for image tool): Clean minimalist graphic, navy blue background,
a simple magnifying glass icon, bold white sans-serif text reading "Free
Marketing Audit," generous white space, professional and confident, no
stock photography of people.

Mood: Calm, confident, not salesy.
Composition: Centred, one focal point, generous white space.
Colours: Use existing brand colours if established; otherwise navy with
one accent colour.

Note: Draft only — review the generated image before use; AI image
output can be inconsistent and needs a human check.
```
