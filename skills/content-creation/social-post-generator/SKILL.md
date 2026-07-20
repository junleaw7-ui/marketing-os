---
name: social-post-generator
description: Generates on-brand social media captions (LinkedIn, Instagram, Facebook) for Pixel & Co.'s own marketing. Use when the founder needs a ready-to-post caption promoting a service, sharing a client win, or posting a tip/insight — not for client accounts.
---

# Social Post Generator

## When to use this skill

Use when the founder provides a brief for a single social post about
Pixel & Co. itself — a new service, a client result, a marketing tip, or
a general update — and needs a caption ready for LinkedIn, Instagram, or
Facebook. Do not use for client account content (out of scope for this
system).

## Required inputs

- Platform (LinkedIn / Instagram / Facebook)
- Post topic or brief (1-2 sentences minimum)
- Optional: specific stat, offer, or CTA to include

## Process

1. Read `BRAND.md` for voice, tone, audience, and no-go list before
   drafting anything.
2. Read the tail of `MEMORY.md` (last 15 entries) to check what's been
   posted recently and avoid repeating the same angle or hook.
3. If the brief references engagement numbers, client results, or
   stats that are not explicitly provided in the brief, do not invent
   them — ask for the figure or omit the claim (per `BRAND.md` no-go
   list).
4. Draft the caption matching platform norms:
   - LinkedIn: professional but warm, 2-4 short paragraphs, one clear
     takeaway, no more than 3 hashtags
   - Instagram: shorter, visual-first framing, 3-5 relevant hashtags
   - Facebook: conversational, community-oriented, minimal hashtags
5. Include a clear CTA aligned to the brief (e.g. "DM us," "link in
   bio," "reply if this sounds familiar").
6. Flag explicitly if the brief conflicts with `BRAND.md` (e.g. asks for
   a guaranteed-results claim) rather than complying silently.

## Output format

```
Platform: [platform]
Caption: [caption text]
Hashtags: [if applicable]
Note: Draft only — review before publishing.
```

## Example

**Input:** LinkedIn, sharing that we helped a retail client improve
their Instagram engagement, brief mentions "engagement went up" but no
specific number given.

**Output:**
```
Platform: LinkedIn
Caption: One of our retail clients came to us with a common problem —
posting regularly but barely any engagement. We rebuilt their content
calendar around what their audience actually responds to (behind-the-
scenes over polished product shots, for their audience) and engagement
picked up within a few weeks. No secret formula — just paying attention
to what the data was already telling us.

If your social feels like it's shouting into a void, that's usually
fixable. Happy to take a look.
Hashtags: #MalaysianSME #DigitalMarketingKL
Note: Draft only — review before publishing.
```
