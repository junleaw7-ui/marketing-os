---
name: newsletter-and-broadcast
description: Drafts a recurring email newsletter or WhatsApp broadcast, pulling together recent content and updates. Use for periodic broadcast communication, not a single social caption.
tier: fully-autonomous
stage: orchestrate
buildsOn: cross-platform-adaptation
replaces: Newsletters going out irregularly because pulling together "what happened this month" takes longer than actually writing it.
---

# Newsletter & Broadcast

## When to use this skill

Use for periodic newsletter or broadcast-style communication (email
newsletter, WhatsApp broadcast) that rounds up recent content, updates,
or offers.

## Required inputs

- Period being covered
- Recent content/updates to include (or reference to MEMORY.md for
  what's been produced)
- Channel (email or WhatsApp)

## Process

1. Read the tail of `MEMORY.md` to pull together what's actually been
   produced or announced in the period, rather than inventing updates.
2. Structure the broadcast around 2-4 real items — do not pad with
   invented content if fewer genuine updates exist.
3. Match channel norms: email newsletters can be longer and sectioned;
   WhatsApp broadcasts should be short and direct.
4. Include a clear CTA and never fabricate a stat or result.

## Output format

```
[Channel] Broadcast — [period]

Subject/Opener: [subject line for email, or opening line for WhatsApp]

[body, structured by channel norms]

Note: Draft only — review before sending.
```

## Maturity ladder

- **Human-led**: someone manually recalls and writes up what happened
  this period.
- **Human-assisted**: not the target design — pulling recent items from
  the memory log is mechanical enough to automate fully.
- **Fully autonomous** (this skill's tier): a broadcast draft is generated
  automatically from what's actually in `MEMORY.md` for the period,
  ready for a quick review and send.

## Example

**Input:** Period — July 2026. Channel — email. MEMORY.md shows: a
LinkedIn post about the free audit, a case-study newsletter draft, a
campaign report.

**Output:**
```
Email Broadcast — July 2026

Subject/Opener: What we've been up to this July

Hi [Name],

A quick round-up from Pixel & Co. this month:

- We launched a free 30-minute marketing audit for Malaysian SME owners
  — happy to run one for you if you'd like a second opinion on your
  current marketing.
- We shared a client F&B success story and explained what CTR actually
  means, in plain terms, in our last newsletter.

If any of this is useful, just reply — happy to chat.

Note: Draft only — review before sending.
```
