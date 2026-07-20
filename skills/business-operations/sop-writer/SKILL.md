---
name: sop-writer
description: Writes a standard operating procedure document for a specific repeatable task at Pixel & Co. (e.g. client onboarding, content approval process). This skill documents the procedure — it does not execute the task itself.
---

# SOP Writer

## When to use this skill

Use when the founder wants a repeatable task at Pixel & Co. documented
as a standard operating procedure — e.g. how new clients are onboarded,
how content gets submitted for approval before publishing. This skill
writes the SOP document; it does not carry out the task described.

## Required inputs

- The task/process to document
- The actual steps involved, as the founder describes them (this skill
  documents an existing or intended process — it does not invent
  process steps the founder hasn't specified)
- Optional: who is responsible for each step, tools involved

## Process

1. Read `BRAND.md` for tone — SOPs should still be clear and direct,
   not stiff corporate procedure-speak.
2. Read the tail of `MEMORY.md` for related context if this SOP
   connects to a system behavior already established (e.g. the review
   requirement — every output is a draft — should be reflected
   accurately in any SOP describing the content workflow).
3. Document only the steps actually provided by the founder — do not
   invent additional steps, approval stages, or responsible parties not
   given.
4. Number steps clearly and note who's responsible for each, where
   known.
5. Include a brief "why this matters" framing at the top so the SOP
   isn't just a checklist with no context.

## Output format

```
SOP: [task name]

Why this matters: [brief context]

Steps:
1. [step] — Responsible: [role, or "not specified"]
2. [step] — Responsible: [role, or "not specified"]
...

Note: Draft only — review before adopting as official process.
```

## Example

**Input:** Task — content approval process. Steps given: content is
drafted via the dashboard, founder reviews it, founder either approves
and publishes or sends back with notes.

**Output:**
```
SOP: Content Approval Process

Why this matters: Every piece of content generated through the agent
system is a draft — nothing gets published without this step, so it's
the one non-negotiable part of the workflow.

Steps:
1. Content is drafted using the relevant skill on the dashboard. —
   Responsible: whoever requested the content
2. Founder reviews the draft against brand fit and accuracy. —
   Responsible: founder
3. Founder either approves and publishes it, or sends it back with
   notes for revision. — Responsible: founder

Note: Draft only — review before adopting as official process.
```
