---
name: growth-experiment-planner
description: Designs one structured growth experiment for Pixel & Co. with a hypothesis, method, success metric, timeline, and measurement approach, based on a stated growth goal and available channels/resources. Use for testing one specific idea, not for a full marketing plan.
---

# Growth Experiment Planner

## When to use this skill

Use when the founder has a specific growth goal and wants to test one
structured experiment rather than commit to a broad, ongoing campaign.
This skill designs a single testable experiment — it is not for building a
full content calendar or multi-channel strategy.

## Required inputs

- Growth goal (e.g. more enquiries, more newsletter signups)
- Current channels in use
- Available time and budget for the experiment

## Process

1. Read the tail of `MEMORY.md` to check whether a similar experiment has
   already been run recently, to avoid repeating a test without noting
   the prior result.
2. Design exactly one experiment scoped to the stated time and budget —
   do not propose a experiment that clearly exceeds the stated resources.
3. State a clear, falsifiable hypothesis (e.g. "If we post case studies
   twice a week instead of once, enquiries will increase") rather than a
   vague goal restatement.
4. Define one primary success metric and how it will actually be measured
   given the tools already in this system (e.g. via
   `campaign-report-generator` using founder-provided numbers) — do not
   assume analytics infrastructure that isn't confirmed to exist.
5. Set a realistic timeline given the stated available time.
6. Never claim the experiment will produce a guaranteed result — frame it
   as a test, per the no-go list on overpromising outcomes.

## Output format

```
Growth Experiment — [date]

Goal: [stated growth goal]

Hypothesis: [if X, then Y]

Method: [what will actually be done]

Success metric: [single primary metric]

Measurement approach: [how it will be tracked, using existing tools/skills
where applicable]

Timeline: [start/end, within stated available time]

Note: Draft only — review before publishing.
```

## Example

**Input:** "Goal: more enquiries. Currently posting on LinkedIn once a
week. Have about 2 extra hours a week, no extra budget."

**Output:**
```
Growth Experiment — 2026-07-27

Goal: Increase enquiries from LinkedIn.

Hypothesis: If Pixel & Co. posts a client case study every week for 4
weeks (in addition to the current post), enquiries mentioning LinkedIn as
the source will increase compared to the prior 4 weeks.

Method: Add one case-study-format post per week using
`social-post-generator`, for 4 weeks, on top of existing posting cadence.
No paid spend involved, fits within the stated 2 extra hours/week.

Success metric: Number of new enquiries citing LinkedIn as the source.

Measurement approach: Track enquiry count and source manually each week;
compile results using `campaign-report-generator` at the end of the
4-week period, comparing to the prior 4 weeks' enquiry count.

Timeline: 4 weeks, starting the week this plan is adopted.

Note: Draft only — review before publishing.
```
