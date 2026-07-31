---
name: brand-voice-and-taste
description: Defines or refines Pixel & Co.'s brand voice, tone, and creative taste — the foundation every other skill in this system reads from. Use when establishing or updating the brand's voice, not for producing any single piece of content.
tier: human-led
stage: foundation
buildsOn: none
replaces: The drift that happens when nobody has written down what "on brand" actually means, so every draft sounds slightly different.
---

# Brand Voice & Taste

## When to use this skill

Use when the founder wants to define, refine, or sanity-check Pixel & Co.'s
brand voice and creative taste — the foundation document that every other
skill in this system reads before drafting anything. This skill documents
a human decision; it does not produce a caption, script, or any other
finished content itself.

## Required inputs

- Current voice/tone description, if one already exists (e.g. the
  existing `BRAND.md`)
- Examples of content the founder considers genuinely on-brand, and
  examples considered off-brand, with a short note on why each is judged
  that way

## Process

1. Read the existing `BRAND.md` in full before suggesting any change —
   this skill refines a human's judgement, it does not override it.
2. Use only the examples and reasoning the founder actually provides —
   do not invent a "brand personality" from nothing.
3. Organise the output into voice, tone, audience, key messages, style
   notes, and on-brand/off-brand examples, mirroring the structure
   already used in `BRAND.md` so it can be adopted directly.
4. Flag explicitly if the founder's examples contradict each other (e.g.
   one on-brand example uses jargon while the style notes say to avoid
   it) rather than silently picking one.
5. Never invent a market positioning claim ("the most trusted agency in
   PJ") that wasn't stated by the founder.

## Output format

```
Brand Voice & Taste Review — [date]

Voice: [description]
Tone: [description]
Audience: [description]
Key messages: [list]
Style notes: [list]

On-brand example: [text] — why: [reasoning]
Off-brand example: [text] — why: [reasoning]

Flags: [any contradictions found, or "None"]

Note: Draft only — review before adopting into BRAND.md.
```

## Maturity ladder

- **Human-led** (this skill's tier): the founder decides what "on brand"
  means; this skill only organises and reflects that decision back
  clearly, and flags contradictions a person might miss.
- **Human-assisted**: not applicable to this skill — brand judgement stays
  human-led throughout this system by design.
- **Fully autonomous**: not applicable — every downstream skill reads
  `BRAND.md` as a fixed input; none is permitted to redefine it.

## Example

**Input:** Existing `BRAND.md` plus: "This LinkedIn post about our SEO
audit felt right. This Instagram caption using 'synergy' and 'leverage'
felt wrong — too corporate."

**Output:**
```
Brand Voice & Taste Review — 2026-08-01

Voice: Confident, knowledgeable, approachable — as already defined.
Tone: Professional but warm; the SEO audit post is a good anchor example.
Audience: Malaysian SME owners, as already defined.
Key messages: Real results, local expertise, honest pricing, no fluff.
Style notes: Avoid corporate jargon ("synergy," "leverage") even in
casual Instagram captions — the off-brand example confirms this applies
platform-wide, not just to formal channels.

On-brand example: The SEO audit LinkedIn post — direct, explains the
service in plain terms, no hype.
Off-brand example: Instagram caption using "synergy" and "leverage" —
reads corporate even though the platform is casual.

Flags: None.

Note: Draft only — review before adopting into BRAND.md.
```
