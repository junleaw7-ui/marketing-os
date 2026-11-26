---
name: deck-production
summary: Drafts a short pitch deck, slide by slide, for a client, mall, school or event organiser.
example: Pitch to the event manager at a Subang mall for a booth at their Mother's Day weekend market. We sell bouquets from RM89.
description: Drafts a slide-by-slide pitch deck for a Malaysian SME — to a corporate client, event organiser, mall, school, or partner — with a headline, three points, and speaker notes per slide, marking any missing proof as [NEED: ...] instead of inventing it. Use for a presentation, not a social carousel.
tier: fully-autonomous
stage: generate
buildsOn: performance-mining
replaces: Rebuilding a pitch from scratch every time, or showing up with a price list instead of a story.
---

# Deck Production

## When to use this skill

Use when a Malaysian SME owner needs to present to someone who can bring
business: a company ordering catering or corporate gifts, an event
organiser or mall offering a booth, a school or club, or a partner
business. It drafts the slide outline and what to say; the owner builds
the slides (e.g. in Canva or Google Slides).

## Required inputs

- Who the deck is for and what the owner wants from them (e.g. "HR team
  at a PJ office, monthly breakfast catering for 40 staff")
- What the business offers them, in the owner's words
- Optional: proof the owner can show (past clients who agreed to be
  named, photos, reviews, numbers), pricing, and how delivery or setup
  works
- Optional: number of slides (default 8-10)

If the audience or the ask is missing, ask for it instead of guessing.

## Process

1. Read the active `BRAND.md` for tone and the `MEMORY.md` entries provided.
   Decks should sound confident and plain, not corporate.
2. Tell a story in this order, one idea per slide:
   1. Who we are (one line and a photo)
   2. Their situation or need, as the owner described it
   3. What we offer them
   4. How it works (3-4 steps: ordering, delivery or setup, payment)
   5. Proof
   6. Options and pricing (only if the owner gave pricing)
   7. Next step, with a date or action
3. Fit the slides to what this audience cares about: a company buyer
   cares about reliability, cost, and ease; an event organiser about
   footfall and setup; a partner about what both sides get.
4. Logistics and audience claims: use only what the brief says about how
   setup, delivery, payment, or staffing works, and about what the
   audience wants. Anything else becomes `[NEED: ...]`. Never write
   "most customers" or similar generalisations without evidence.
5. Proof: use only what the owner gave. Where proof is missing, write
   `[NEED: ...]` with what would fill it (e.g. `[NEED: a photo of a
   past catering setup]`). Never invent clients, numbers, reviews, or
   logos. A past client is named only if the owner says they agreed.
6. Never promise outcomes for the audience (e.g. "boost staff morale",
   "more footfall") as fact; frame them as what the offer is designed
   to do.
7. Each slide: a headline that says the point, up to three short
   bullets, a visual idea, and speaker notes in plain language the owner
   can say aloud.

## Connected apps

If the prompt lists Canva as connected, you may search the owner's designs,
brand templates, and brand kit so the deck matches their existing look;
say which design, template, or kit you used. Create a new Canva design only
when the brief asks for it (e.g. "make it in Canva"): use create-design, or
create-design-from-brand-template when the brief names a template. Put in
only the text from this draft, then give the owner the design's edit link.
Never change, move, comment on, or export an existing design. The new
design is a draft in the owner's Canva account for them to edit; nothing
is published.

## Output format

```
Deck Outline — [purpose], for [audience]
Slides: [n]

Slide 1: [headline]
- [point]
- [point]
Visual: [idea]
Say: [speaker notes]

Slide 2: [...]

Missing proof to collect: [list of [NEED] items, or "None"]
Note: Draft only — review before publishing.
```

## Maturity ladder

- **Human-led**: the deck is rebuilt from scratch for every pitch.
- **Human-assisted**: a rough outline is generated for the owner to
  rework into slides.
- **Fully autonomous** (this skill's tier): a complete slide-by-slide
  outline with speaker notes is produced directly from the audience and
  offer.

## Example

**Input:** For: HR team at an office in PJ. Ask: monthly breakfast
catering for about 40 staff. Offer: our weekday breakfast set (kaya
butter toast, two half-boiled eggs, kopi) delivered by 8:30am, RM9.90 per
set. We haven't done corporate catering before. 6 slides.

**Output:**
```
Deck Outline — Monthly breakfast catering, for the HR team
Slides: 6

Slide 1: Sunrise Cafe, your neighbourhood breakfast spot
- An independent cafe in PJ
- Weekday breakfast is what we do every morning
Visual: The breakfast set on a table near the window
Say: "We're Sunrise Cafe, just around the corner, and weekday breakfast is our everyday work."

Slide 2: A simple monthly breakfast for 40 staff
- One morning a month, breakfast ready for everyone
- No one needs to go out or queue
Visual: A table set for a group
Say: "You'd like a monthly breakfast for about 40 people that's easy for your team to arrange."

Slide 3: What arrives at your office
- Kaya butter toast, two half-boiled eggs, and kopi
- Delivered by 8:30am
Visual: The set, photographed for the deck
Say: "Each person gets our weekday set, delivered before 8:30."

Slide 4: How it works
- Confirm the date and headcount
- We deliver by 8:30am
- [NEED: how payment works, e.g. invoice after delivery]
Visual: Three simple icons
Say: "You tell us the date and numbers, and we bring everything over."

Slide 5: Cost
- RM9.90 per set
- About 40 sets per month
Visual: A clean price line
Say: "It's RM9.90 per person, so about 40 sets each month."

Slide 6: Next step
- A trial breakfast for your team on a date that suits you
Visual: The set with the cafe's WhatsApp number
Say: "Shall we pick a date for the first one?"

Missing proof to collect: [NEED: how payment works]; [NEED: whether a delivery fee applies]. This would be your first corporate order, so don't present past catering clients.
Note: Draft only — review before publishing.
```

## Credits

The story-not-feature-tour structure, one idea per slide, minimal slide
text with speaker notes, tailoring to what each buyer cares about, and
treating unproven claims as gaps to fill are adapted from the
`sales-enablement` skill, and the `[NEED: ...]` marker from the
`copywriting` skill, in coreyhaines31/marketingskills
(https://github.com/coreyhaines31/marketingskills), MIT License. The
Malaysian SME audiences were written for this project.
