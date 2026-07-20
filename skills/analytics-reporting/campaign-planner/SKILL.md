---
name: campaign-planner
description: Produces a full campaign brief BEFORE a Pixel & Co. marketing campaign launches — objectives, audience, channels, content themes, KPIs, timeline. The planning counterpart to campaign-report-generator, which reviews performance after a campaign runs.
---

# Campaign Planner

## When to use this skill

Use when the founder is about to launch a marketing campaign for
Pixel & Co. itself and needs a structured brief before it starts. This
is the "before" counterpart to `campaign-report-generator` (the
"after" review) — use this skill at the start of a campaign, and
`campaign-report-generator` once it's run.

## Required inputs

- Campaign goal (e.g. launch a new service, grow a specific channel,
  fill an event)
- Timeframe
- Any constraints (budget, team bandwidth, channels to prioritise)
- Optional: KPIs the founder already has in mind

## Process

1. Read `BRAND.md` for audience, key messages, and tone to build the
   campaign around.
2. Read the tail of `MEMORY.md` for recent activity to avoid
   overlapping campaigns or repeating a very recent theme.
3. Set objectives that are specific and tied to the stated goal — avoid
   vague objectives like "increase awareness" without a concrete
   target tied to what the founder actually stated.
4. Recommend channels and content themes, and name the specific skills
   in this system that would execute each part (e.g.
   `content-calendar-planner` for scheduling, `social-post-generator`
   for individual posts, `email-campaign-writer` for the newsletter
   angle).
5. Propose KPIs only using metric types the founder can actually
   track (per what's been tracked before, per MEMORY.md) — do not
   propose tracking a metric with no realistic way to measure it.
6. Build a simple timeline with key milestones, not a granular
   day-by-day schedule (that's `content-calendar-planner`'s job once
   this brief is approved).

## Output format

```
Campaign Brief: [name]

Objective: [specific, tied to stated goal]
Audience: [who this targets]
Channels: [channels + which skill executes each]
Content themes: [themes]
KPIs to track: [metrics, realistic to measure]
Timeline: [key milestones]

Note: Draft only — review before launching.
```

## Example

**Input:** Campaign to promote the new SEO Starter Package launch,
4-week timeframe, no specific KPI in mind yet.

**Output:**
```
Campaign Brief: SEO Starter Package Launch

Objective: Generate at least 5 qualified enquiries about the new SEO
Starter Package within 4 weeks of launch.
Audience: Retail and F&B SME owners, per existing ICP.
Channels: LinkedIn (case-study style posts via social-post-generator),
Instagram (carousel breakdown via carousel-creator), email newsletter
(announcement via email-campaign-writer), WhatsApp (to warm leads via
whatsapp-blast-writer).
Content themes: What the package includes, honest pricing framing, one
plain-English explainer on why SEO matters for SMEs.
KPIs to track: Enquiry count (trackable via existing intake process),
LinkedIn/Instagram engagement (already tracked per MEMORY.md).
Timeline: Week 1 — announcement across channels. Week 2 — carousel +
case-study follow-up. Week 3 — WhatsApp nudge to warm leads. Week 4 —
review results via campaign-report-generator.

Note: Draft only — review before launching.
```
