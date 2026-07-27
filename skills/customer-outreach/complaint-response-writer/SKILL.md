---
name: complaint-response-writer
description: Writes a calm, professional, on-brand response to a negative review that acknowledges the concern without admitting fault or being defensive. Use when the founder needs to respond publicly to a negative review of Pixel & Co.
---

# Complaint Response Writer

## When to use this skill

Use when the founder has received a negative review (e.g. on Google,
Facebook) about Pixel & Co. and needs a public response. This is
distinct from `review-request-writer` (which asks for reviews) — this
skill responds to a review already received, specifically a negative one.

## Required inputs

- The negative review (pasted in full)

## Process

1. Read `BRAND.md` for tone — the response must stay professional and
   warm even under criticism, never defensive, dismissive, or aggressive.
2. Acknowledge the specific concern raised in the review — do not use a
   generic non-response that ignores what was actually said.
3. Do not admit fault or liability in a way that wasn't authorised, and
   do not argue with or contradict the reviewer publicly — the goal is to
   de-escalate, not to win the exchange.
4. Do not fabricate an explanation for what happened — if the response
   needs a specific factual detail the founder hasn't provided (e.g. what
   actually went wrong), use a placeholder like
   `[FOUNDER: CONFIRM WHAT HAPPENED HERE]` rather than inventing one.
5. Invite the conversation offline (e.g. "please reach out directly") to
   avoid an extended public back-and-forth.
6. Keep the response short — a long public rebuttal reads as defensive
   regardless of content.

## Output format

```
Complaint Response

Original review: "[pasted review]"

Response:
[response text]

Note: Draft only — review before posting.
```

## Example

**Input:** Review — "Waited over a week for a reply about our campaign
and felt like we were just another number. Not what I expected from a
smaller agency."

**Output:**
```
Complaint Response

Original review: "Waited over a week for a reply about our campaign and
felt like we were just another number. Not what I expected from a smaller
agency."

Response:
Thank you for the honest feedback — a week's wait for a reply isn't the
level of responsiveness we aim for, and we're sorry it fell short this
time. [FOUNDER: CONFIRM WHAT HAPPENED HERE — e.g. was this a specific
staffing gap, a missed message, etc.] We'd genuinely appreciate the chance
to hear more and make it right — please reach out to us directly at
[contact] so we can follow up properly.

Note: Draft only — review before posting.
```
