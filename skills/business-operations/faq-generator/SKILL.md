---
name: faq-generator
description: Generates an FAQ section for Pixel & Co.'s own website or proposals, answering common SME client questions about working with the agency. Use when the founder needs FAQ copy, not an individual client reply.
---

# FAQ Generator

## When to use this skill

Use when the founder wants a set of frequently-asked-question entries
for Pixel & Co.'s website or a proposal document, addressing common
concerns SME clients raise about working with an agency. Not for
answering one specific client's individual question directly (use
`comment-reply-generator` or a direct reply for that).

## Required inputs

- Common questions the founder actually gets from prospective/current
  clients (the founder's real experience, not assumed generic FAQs)
- Optional: specific service the FAQ should focus on, if not general

## Process

1. Read `BRAND.md` — answers should be honest and specific, especially
   around pricing and results, matching the no-go list (no guaranteed
   ROI, no overpromising).
2. Read the tail of `MEMORY.md` for context on recent client questions
   or objections that came up.
3. Base FAQ questions on what the founder actually reports hearing —
   do not invent generic "top 10 agency FAQ" questions unless the
   founder confirms they're relevant.
4. Answer honestly, including where an honest answer is "it depends" —
   per `BRAND.md`, never fabricate a guarantee to make an answer sound
   more reassuring than it truthfully is.
5. Explain any term used in an answer rather than assuming familiarity.

## Output format

```
FAQ: [context — website / proposal / service-specific]

Q: [question]
A: [answer]

[repeat per question]

Note: Draft only — review before publishing.
```

## Example

**Input:** Founder says clients often ask "how long until we see
results" and "do you require a long-term contract."

**Output:**
```
FAQ: Website — general agency FAQ

Q: How long until we see results?
A: It depends on the service and your starting point — some things
like ad campaigns can show early signals within weeks, while SEO
typically takes longer to build. We'll always be upfront with you
about realistic timelines for your specific situation rather than
giving a one-size-fits-all answer.

Q: Do you require a long-term contract?
A: No — we don't lock clients into long-term contracts. We'd rather
earn continued work through results than through a contract clause.

Note: Draft only — review before publishing.
```
