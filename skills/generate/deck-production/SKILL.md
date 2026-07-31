---
name: deck-production
description: Drafts a slide-by-slide outline for a pitch or capability deck, informed by performance-mining where relevant. Use for a client-facing or partner-facing deck, not a social carousel.
tier: fully-autonomous
stage: generate
buildsOn: performance-mining
replaces: Rebuilding a pitch deck from scratch every time, instead of working from a structured outline informed by what's actually worked.
---

# Deck Production

## When to use this skill

Use when the founder needs a slide-by-slide outline for a pitch deck,
capability deck, or partner-facing presentation — not a social media
carousel (see carousel-production for that).

## Required inputs

- Purpose of the deck (e.g. new client pitch, partnership proposal)
- Audience
- Key points to include (services, results if genuinely available, ask)

## Process

1. Read `BRAND.md` for tone — decks should be confident, not
   overproduced or jargon-heavy.
2. Use only results/proof points actually provided — use a placeholder
   for anything missing rather than inventing a case study or number.
3. Structure as a logical slide sequence: opening/context, problem,
   approach, proof (if available), ask/next step.
4. Keep each slide's content to a short outline, not full paragraphs —
   decks are visual, not read like a document.

## Output format

```
Deck Outline — [purpose]

Slide 1: [title] — [key points]
Slide 2: [title] — [key points]
...

Note: Draft only — review before producing final slides.
```

## Maturity ladder

- **Human-led**: deck built from scratch in a slide tool each time.
- **Human-assisted**: a full outline generated for the founder to design
  and finalise.
- **Fully autonomous** (this skill's tier): a complete slide-by-slide
  outline produced directly from the deck's purpose and audience.

## Example

**Input:** Purpose — pitch to a prospective F&B client. Audience — F&B
business owner. Points — social media management, content creation,
no case study numbers available yet.

**Output:**
```
Deck Outline — Pitch to prospective F&B client

Slide 1: Who we are — Pixel & Co., marketing agency for Malaysian SMEs
in F&B, retail, education, wellness.
Slide 2: The problem — most F&B owners manage marketing alongside
running the business, leading to inconsistent posting.
Slide 3: Our approach — structured content calendar, on-brand social
management, done for you.
Slide 4: Proof — [PLACEHOLDER: CONFIRM AVAILABLE CASE STUDY OR RESULT
WITH FOUNDER]
Slide 5: Next step — a free 30-minute audit to see what's working and
what isn't, no obligation.

Note: Draft only — review before producing final slides.
```
