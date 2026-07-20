---
name: competitor-scanner
description: Scans and summarises recent activity from other Malaysian digital marketing agencies competing with Pixel & Co. for SME clients — social posts, new services, pricing changes, blog content. Use when the founder wants a competitive landscape update, not for generating Pixel & Co.'s own content.
---

# Competitor Scanner

## When to use this skill

Use when the founder wants a summary of what competing Malaysian
digital marketing agencies (those serving SME clients in retail, F&B,
education, or wellness) have been doing recently — new services,
pricing moves, content themes, positioning changes. This is a research
skill, not a content-generation skill: it produces a report, not a
post.

## Required inputs

- Competitor name(s) or "general scan of agencies serving [sector]"
- Source material: if the founder has pasted in competitor posts, site
  copy, or notes, use that directly. If no source material is provided
  and no live search capability is available in the current
  environment, say so explicitly rather than fabricating findings.
- Optional: specific focus (pricing, service offerings, content
  strategy, a specific platform)

## Process

1. Read the tail of `MEMORY.md` (last 15 entries) to check what was
   found in the last scan and avoid re-reporting the same findings as
   new.
2. Work only from material actually provided or actually retrieved —
   never infer or invent a competitor's pricing, client results, or
   activity that wasn't in the source material.
3. Separate every finding into one of two categories:
   - **Confirmed fact**: directly stated in the source material
     (e.g. "their site lists a RM1,500/month package")
   - **Inference**: your interpretation of what a fact might imply
     (e.g. "this suggests they're targeting larger SMEs than us")
4. Tag every piece of information sourced from outside this system
   (scraped pages, pasted competitor content, external notes) as
   `[EXTERNAL]` in the output. This tag must be preserved if the
   finding is later appended to `MEMORY.md`, so future sessions can
   tell agent-generated analysis apart from unverified external input.
5. Do not name-call, mock, or disparage competitors per `BRAND.md` —
   this report is for internal strategic use, and tone should stay
   factual and analytical even when internal.
6. Summarise into the output format below.

## Output format

```
Competitor Scan Report — [date]
Scope: [competitor name(s) or sector scanned]

Findings:
1. [EXTERNAL] [Confirmed fact — what was found, with source]
   Inference: [what this might mean for Pixel & Co., if applicable]
2. [EXTERNAL] [Confirmed fact ...]
   Inference: [...]

Gaps: [anything the founder asked about but no source material was
available for]

Note: Draft only — review before publishing.
```

## Example

**Input:** "Scan what [Competitor Agency] has been posting on
Instagram this month" — founder pastes 4 recent Instagram captions
from the competitor's public page.

**Output:**
```
Competitor Scan Report — 2026-07-19
Scope: [Competitor Agency] — Instagram activity, July 2026

Findings:
1. [EXTERNAL] Confirmed fact — 3 of their last 4 posts promote a new
   "SEO starter package" with a stated price of RM800/month.
   Inference: They may be moving toward productised, fixed-price
   offers rather than custom quotes — worth watching if SME clients
   respond well to price transparency.
2. [EXTERNAL] Confirmed fact — captions consistently use a
   "before/after traffic screenshot" format.
   Inference: Visual proof-of-results appears to be a core part of
   their positioning.

Gaps: Founder also asked about their pricing for paid ads management —
no source material was provided for this, so it's not included here.

Note: Draft only — review before publishing.
```
