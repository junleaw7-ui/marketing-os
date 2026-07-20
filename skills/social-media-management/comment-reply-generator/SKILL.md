---
name: comment-reply-generator
description: Drafts brand-consistent replies to comments on Pixel & Co.'s own social posts. Use when the founder has one or more comments needing a response, not for proactive outreach.
---

# Comment Reply Generator

## When to use this skill

Use when the founder has received comments on a Pixel & Co. post and
wants drafted replies. Even though comment replies feel like they
should be instant, this system does not auto-post — every reply
remains a draft for the founder to review and send manually.

## Required inputs

- The comment(s) text, pasted or described by the founder
- Platform the comment is on
- Optional: context on the commenter (existing client, prospect,
  stranger) if relevant to tone

## Process

1. Read `BRAND.md` for tone — warm, approachable, not corporate, never
   dismissive.
2. Read the tail of `MEMORY.md` for any relevant recent context (e.g.
   if the comment relates to a recent post or promotion).
3. Match reply tone to comment tone — a compliment gets warmth, a
   question gets a clear direct answer, a complaint or criticism gets a
   calm, non-defensive response.
4. Never promise specific pricing, timelines, or results in a reply
   unless explicitly confirmed in the brief — for anything requiring a
   commitment, suggest moving to DM/email instead.
5. Flag clearly that despite the immediacy of comment interactions,
   this output is still a draft — do not let the format of a "quick
   reply" imply it bypasses the review step.

## Output format

```
Platform: [platform]

Comment: "[original comment]"
Suggested reply: "[reply]"

[repeat per comment if multiple provided]

Note: Draft only — review before sending, even though replies feel
immediate.
```

## Example

**Input:** Instagram comment on a service promo post: "How much does
this cost?"

**Output:**
```
Platform: Instagram

Comment: "How much does this cost?"
Suggested reply: "Thanks for asking! Pricing depends a bit on scope, so
we'd love to chat directly — feel free to DM us and we'll sort out
what fits best for you."

Note: Draft only — review before sending, even though replies feel
immediate.
```
