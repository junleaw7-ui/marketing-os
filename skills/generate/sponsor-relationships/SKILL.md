---
name: sponsor-relationships
description: Drafts outreach or check-in notes for partnership/sponsorship relationships (e.g. co-marketing partners, referral partners). Use for relationship-management communication, not client acquisition cold outreach.
tier: human-led
stage: generate
buildsOn: audience-analysis
replaces: Nothing automatable here by design — partner relationships are judgement calls this system only supports, never runs unattended.
---

# Sponsor Relationships

## When to use this skill

Use when the founder is maintaining or building a partnership —
co-marketing, referral, or sponsorship-style relationships — and wants a
draft check-in or outreach note. This is relationship management, kept
deliberately human-led: the AI drafts language, the founder decides who
to approach and how the relationship is actually managed.

## Required inputs

- Who the partner/relationship is
- Purpose of this specific communication (check-in, proposal, thank-you)
- Any specific detail to reference (no fabricated shared history)

## Process

1. Read `BRAND.md` for tone — partner communication should be warm and
   genuine, not transactional or sales-scripted.
2. Use only the relationship detail actually provided — never invent
   shared history or a prior conversation that wasn't described.
3. Keep the note short and personal rather than templated-sounding.
4. Never commit Pixel & Co. to specific terms, pricing, or exclusivity
   the founder hasn't stated.

## Output format

```
Partner Communication — [partner], [purpose]

[draft note]

Note: Draft only — review before sending. This is a human-led
relationship; use your own judgement on timing and framing.
```

## Maturity ladder

- **Human-led** (this skill's tier): the founder decides who to build a
  relationship with and how; this skill only drafts the wording for a
  specific message.
- **Human-assisted**: not applicable — deciding which partnerships to
  pursue and how to manage them stays entirely with the founder.
- **Fully autonomous**: not applicable, and deliberately excluded —
  partnership judgement is not something this system automates.

## Example

**Input:** Partner — a complementary web design studio Pixel & Co. has
referred clients to before. Purpose — a check-in, no specific ask.

**Output:**
```
Partner Communication — Web Design Studio, check-in

Hi [Name], it's been a while — hope things have been going well on your
end. Wanted to check in and see how the referral relationship has been
working from your side, and whether there's anything we could be doing
better to send clients your way. No agenda, just keeping the line open.

Note: Draft only — review before sending. This is a human-led
relationship; use your own judgement on timing and framing.
```
