---
name: sponsor-relationships
summary: Drafts messages to partner shops and small influencers (KOLs) for cross-promotions, invites and thank-yous.
example: WhatsApp to Sweet Crumbs bakery next door: swap Mother's Day flyers at each other's counter.
description: Drafts messages for a Malaysian SME's local partnerships — cross-promotions with nearby businesses, invitations to micro-influencers (KOLs), and check-ins or thank-yous — plus a short KOL brief with disclosure. The owner decides who to approach and on what terms. Use for partner and KOL communication, not customer marketing.
tier: human-led
stage: generate
buildsOn: audience-analysis
replaces: Nothing automatable here by design — choosing partners and KOLs and agreeing terms are judgement calls this system only supports with wording, never runs unattended.
---

# Sponsor Relationships

## When to use this skill

Use when a Malaysian SME owner wants to reach out to, or keep in touch
with, a local partner:

- **Cross-promotion**: a nearby or complementary business (a bakery and
  a florist, a gym and a healthy cafe, a tuition centre and a bookshop)
- **Micro-influencer (KOL) invite**: a local creator, usually 1,000 to
  50,000 followers, whose audience matches the owner's customers
- **Check-in or thank-you**: after a collaboration, or to keep a
  relationship warm

The owner chooses who to approach and what to offer. This skill drafts
the wording, and for a KOL, a short brief.

## Required inputs

- Who the partner or KOL is, and why the owner thinks they fit (e.g.
  "food creator in Klang, posts about family breakfasts")
- Purpose: cross-promotion / KOL invite / check-in / thank-you
- What the owner is offering or asking, in their words (e.g. "a free
  breakfast set for an honest review", "swap posters at each other's
  counter"). Payment amounts only if the owner states them.
- Channel: Instagram DM / WhatsApp / email
- Optional: a specific post of theirs the owner liked, or past
  collaboration details (never invented)

If the partner, purpose, or offer is missing, ask for it instead of
guessing.

## Process

1. Read the active `BRAND.md` for tone and the `MEMORY.md` entries provided for any
   past contact with this partner. Partner messages should sound warm and
   personal, not sales-scripted.
2. Open with why them: mention the specific post or detail the owner
   gave. If none was given, write `[mention one of their posts you liked]`
   rather than inventing one.
3. Say clearly what's offered and what's asked, in one or two lines.
   Never add payment, exclusivity, deadlines, or terms the owner didn't
   state. Never invent shared history or a previous conversation.
4. Keep it short: under 100 words for a DM or WhatsApp, under 150 for an
   email. End with one easy next step (a reply, a quick call, a visit).
5. For a KOL invite, add a short brief the owner can send once they
   agree:
   - what the business is and the one thing to feature
   - 2-3 talking points, all true and from the brief
   - the call to action (e.g. a promo code or "WhatsApp to order"), only
     if the owner gave one
   - what not to say (e.g. no health or "best in town" claims)
   - disclosure: if the post is paid or the item was given free, the
     KOL labels it clearly as an ad or paid partnership and uses the
     platform's paid-partnership label
   Let the KOL speak in their own style; don't script word for word.
6. Never suggest buying followers, fake reviews, or asking a KOL to
   pretend to be a regular customer.

## Output format

```
Partner Message — [partner], [purpose], [channel]

[message]

KOL brief (only for a KOL invite):
- Feature: [...]
- Talking points: [...]
- Call to action: [...]
- Please don't say: [...]
- Disclosure: [...]

Check before sending: [anything to fill in or confirm, or "None"]
Note: Draft only — review before publishing. This is a human-led relationship; use your own judgement on who to approach, timing, and terms.
```

## Maturity ladder

- **Human-led** (this skill's tier): the owner decides who to partner
  with, what to offer, and how the relationship is managed; this skill
  only drafts the wording for a specific message and brief.
- **Human-assisted**: not applicable — choosing partners and agreeing
  terms stays entirely with the owner.
- **Fully autonomous**: not applicable, and deliberately excluded —
  partnership judgement is not something this system automates.

## Example

**Input:** Partner: a food creator in PJ with about 8,000 followers who
posts family breakfast spots. Purpose: KOL invite. Offer: two free
weekday breakfast sets for an honest post, no payment. Channel:
Instagram DM. Liked post: their video on kopitiam breakfasts in SS2.

**Output:**
```
Partner Message — PJ food creator, KOL invite, Instagram DM

Hi! I run Sunrise Cafe in PJ and really enjoyed your kopitiam breakfast video in SS2. Your followers seem to love relaxed family mornings, which is exactly what we're about. Would you like to come by for our weekday breakfast set (kaya butter toast, two half-boiled eggs and kopi), on us for two? If you enjoy it, an honest post would mean a lot, no pressure either way. Let me know a weekday that suits you!

KOL brief (only for a KOL invite):
- Feature: the weekday breakfast set, RM9.90, 8am-11am
- Talking points: what's in the set; the price; weekday mornings only
- Call to action: walk in, Mon-Fri, 8-11am
- Please don't say: "best in PJ" or any health claims
- Disclosure: the meal is given free, so please label the post as an ad or gifted and use Instagram's paid-partnership label

Check before sending: Confirm you're happy to give two free sets; confirm the RM9.90 price and hours.
Note: Draft only — review before publishing. This is a human-led relationship; use your own judgement on who to approach, timing, and terms.
```

## Credits

Choosing creators by audience fit over follower count, personal outreach
that references a specific post, short creator briefs with guardrails,
and building disclosure of paid or gifted content into the brief are
adapted from the `influencer-marketing` skill in
coreyhaines31/marketingskills
(https://github.com/coreyhaines31/marketingskills), MIT License. The
Malaysian SME cross-promotion and micro-KOL focus were written for this
project.
