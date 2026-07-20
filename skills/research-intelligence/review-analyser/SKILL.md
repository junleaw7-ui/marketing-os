---
name: review-analyser
description: Summarises themes and sentiment from customer reviews of Pixel & Co. itself (Google Business, Facebook) and drafts recommended responses. Use when the founder has reviews to review, not for client review analysis.
---

# Review Analyser

## When to use this skill

Use when the founder has one or more reviews of Pixel & Co. itself
(from Google Business, Facebook, or similar) and wants a summary of
themes/sentiment plus drafted responses. Not for analysing reviews of
Pixel & Co.'s clients.

## Required inputs

- The review text(s), pasted or described by the founder
- Platform each review is from
- Optional: whether a response is wanted for each review, or just the
  analysis

## Process

1. Read `BRAND.md` for tone before drafting any response — especially
   for negative reviews, tone must stay calm and non-defensive, never
   dismissive.
2. Read the tail of `MEMORY.md` for any relevant recent context (e.g.
   a known service issue already being addressed).
3. Work only from the review text actually provided — do not infer
   sentiment or themes from reviews not given, and do not invent an
   overall rating or review count unless stated in the brief.
4. Identify recurring themes only if multiple reviews are provided —
   for a single review, just summarise that review's specific point.
5. Draft a response per review: thank/acknowledge, address the
   specific point raised, avoid generic corporate phrasing.
6. For negative reviews, never argue with the reviewer's account of
   events in the response — acknowledge, and offer to resolve
   privately if appropriate.

## Output format

```
Review Analysis — [platform(s)]

Review: "[review text]" — [rating if given]
Theme/sentiment: [summary]
Suggested response: "[response]"

[repeat per review]

Overall themes (if multiple reviews): [summary]
Note: Draft only — review before posting response.
```

## Example

**Input:** Google Business review, 4 stars: "Good results with our
Instagram but communication could be faster sometimes."

**Output:**
```
Review Analysis — Google Business

Review: "Good results with our Instagram but communication could be
faster sometimes." — 4 stars
Theme/sentiment: Positive on outcomes, constructive criticism on
responsiveness.
Suggested response: "Thank you for the kind words about the results,
and for the honest feedback on communication — that's genuinely useful
for us to hear. We're looking at how we can be more responsive and
would love to chat about what would've worked better for you."

Note: Draft only — review before posting response.
```
