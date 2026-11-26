---
name: lead-magnet-builds
summary: Makes a short free guide or checklist customers get for their WhatsApp number or email, plus the message that sends it.
example: A short weekend-visit guide for families coming to our cafe: opening hours Sat-Sun 8am-3pm, high chairs available, groups of 8+ WhatsApp ahead.
description: Builds a short, genuinely useful freebie for a Malaysian SME — a checklist, guide, price list, care card, or planner — that customers get in exchange for their WhatsApp number or email, plus the message that delivers it and one follow-up. Use to collect interested customers' contacts, not for a full course or product.
tier: fully-autonomous
stage: orchestrate
buildsOn: landing-page-copy
replaces: Promising a free guide or checklist and never making it, or collecting contacts with nothing useful to give back.
---

# Lead-Magnet Builds

## When to use this skill

Use when a Malaysian SME owner wants something free and useful to offer
in return for a customer's WhatsApp number or email: a Raya order
planner, a flower care card, a size guide, a "what to bring" checklist
for a class, a price list, a recipe card. It drafts the content, the
delivery message, and one follow-up.

## Required inputs

- What the owner sells and who it's for
- Optional: the format (checklist, short guide, price list, care card,
  planner, recipe card). If not given, recommend one.
- Optional: the landing page or post it supports
- The facts to include (prices, steps, tips the owner actually uses).
  Missing facts become `[NEED: ...]`.

If the business or audience is missing, ask for it instead of guessing.

## Process

1. Read the active `BRAND.md` and the `MEMORY.md` entries provided.
2. Pick one specific problem the customer has that the business also
   helps with (e.g. "how do I keep the bouquet fresh for a week?"). One
   problem, not a broad topic.
3. Match the format to where the customer is: still deciding (a guide,
   a checklist, a comparison of options) or ready to buy (a price list,
   an order planner).
4. Keep it short: one page or a few screens, readable on a phone in
   under five minutes, with something the customer can use straight away.
   It should feel worth keeping, not padded.
5. Use only facts the owner gave or `BRAND.md` states. Care tips, steps,
   and prices the owner hasn't confirmed become `[NEED: ...]`. Never
   invent statistics, results, or reviews.
6. Ask for the least information needed (usually just a WhatsApp number
   or email), and say plainly what the customer will receive and how
   often, so they know what they're agreeing to. Include a way to stop
   updates.
7. Draft the delivery message (WhatsApp or email) and one follow-up a
   few days later that offers a natural next step, not a hard sell. The
   next step may only be something the brief or `BRAND.md` says the
   business offers; never add a free service, review, discount, or call
   that isn't stated. If nothing is stated, invite them to reply with
   questions.

## Connected apps

If the prompt lists Canva as connected, you may search the owner's brand
kit and templates so the freebie matches their look; say what you used.
Create a new Canva design only when the brief asks for it (e.g. "make it
in Canva"): use create-design, or create-design-from-brand-template when
the brief names a template. Put in only the freebie text from this draft,
keep every `[NEED: ...]` marker visible so the owner fills it in, and give
the owner the design's edit link. Never change, move, comment on, or
export an existing design. The new design is a draft in the owner's Canva
account; nothing is published or sent to customers.

## Output format

```
Lead Magnet — [title], [format]
For: [who] — Problem it solves: [one problem]

[Full content: title, then checklist items, steps, or sections]

Sign-up line: [what to ask for and what they'll receive]
Delivery message: [WhatsApp or email text, ending with how to stop updates]
Follow-up (a few days later): [message]
Missing details: [all [NEED] items, or "None"]
Note: Draft only — review before publishing.
```

## Maturity ladder

- **Human-led**: the freebie is promised on a post or landing page and
  never actually built.
- **Human-assisted**: not the target design — drafting a short asset from
  a stated topic and format is mechanical enough to automate fully.
- **Fully autonomous** (this skill's tier): a complete freebie, delivery
  message, and follow-up are drafted directly from the business and topic.

## Example

**Input:** Business: Bloom Retail, gifts and bouquets. For: people buying
Mother's Day bouquets. Format: care card. Tips we give at the counter:
trim stems at an angle, change the water every two days, keep away from
direct sun.

**Output:**
```
Lead Magnet — Keep your bouquet looking good, care card
For: Mother's Day bouquet buyers — Problem it solves: how to keep the flowers looking good at home

Keep your bouquet looking good
1. Trim the stems at an angle before putting them in water.
2. Change the water every two days.
3. Keep the vase out of direct sun.
4. [NEED: any other tip you give, e.g. what to do with the flower food sachet]

Sign-up line: Want our flower care card? WhatsApp us "CARE" and we'll send it, plus a message when we have new seasonal bouquets.
Delivery message: Hi! Here's your Bloom Retail flower care card 🌸 [card attached]. We'll message you when new seasonal bouquets are in. Reply STOP anytime to stop updates.
Follow-up (a few days later): Hope the flowers are still looking lovely! If you need a bouquet for another occasion, just WhatsApp us.
Missing details: [NEED: any other care tip]
Note: Draft only — review before publishing.
```

## Credits

Solving one specific problem, matching the format to the buyer's stage,
keeping it short and immediately usable on a phone, asking for the
minimum information, and planning delivery and a follow-up are adapted
from the `lead-magnets` skill in coreyhaines31/marketingskills
(https://github.com/coreyhaines31/marketingskills), MIT License. The
WhatsApp-first delivery and Malaysian SME formats were written for this
project.
