---
name: brand-voice-and-taste
summary: Writes down how your business should sound, so every other skill writes like you.
example: Make our captions sound less formal and more like how I talk to regulars. Use everyday words, keep emojis to one per post.
description: Drafts or refines a Malaysian SME's brand voice, tone, and creative taste as a BRAND.md, the foundation every other skill reads from. Use when setting up a new business or updating its voice, not for producing any single piece of content.
tier: human-led
stage: foundation
buildsOn: none
replaces: The drift that happens when nobody has written down what "on brand" actually means, so every draft sounds slightly different.
---

# Brand Voice & Taste

## When to use this skill

Use when a business owner wants to set up, refine, or sanity-check their
brand voice: the `BRAND.md` that every other skill in this system reads
before drafting anything. It has two modes:

- **New business setup**: the owner has filled in the onboarding form and
  has no `BRAND.md` yet. Draft one from their answers.
- **Refine existing**: the owner already has a `BRAND.md` and wants to
  adjust it based on posts they liked or disliked.

This skill documents the owner's decisions. It does not produce a
caption, script, or any other finished content itself.

## Required inputs

**New business setup:**
- Business name, industry, town or area, and what they sell
- Who their customers are, and which platforms they use
- Three words for the vibe they want, and their language preference
  (English / BM / Chinese / mixed)
- Optional: words to avoid, a post they liked and one they disliked (with
  why), and things they never want said

**Refine existing:**
- The current `BRAND.md`
- At least one of: a post the owner liked or disliked, with a short note
  on why, or a plain note on what they want to change (e.g. "less formal",
  "stop using emoji")

If a required input is missing, ask for it instead of guessing.

## Process

1. Use only what the owner actually said. Turn their words into clear
   guidance; do not invent a brand personality, history, awards, or
   positioning ("the best cafe in PJ", "since 1998") they didn't state.
2. Write for a Malaysian audience. Reflect the owner's language choice in
   the style notes, with concrete guidance:
   - **English**: plain, short sentences.
   - **BM**: everyday Malay, not textbook formal.
   - **Mixed**: how much and where to mix (e.g. English body with BM
     greetings and food words), with 2–3 example phrases that fit the
     owner's vibe.
   - **Chinese**: note that Chinese-language drafts should be reviewed by
     the owner for tone, since this system works best in English and BM.
3. Translate the owner's three vibe words into voice and tone guidance a
   writer could actually follow (e.g. "friendly" → "talk like a regular
   who knows the owner, use 'we' and 'you'").
4. Audience: describe the customers the owner named, in their terms. Do
   not add demographics the owner didn't give.
5. Key messages: 2–4 short messages drawn from what they sell and why
   customers come, as stated by the owner. If the answers don't give
   enough to write any, say so under Missing info. Restate their facts;
   never upgrade them into claims. "Sustainable forestry" stays a line of
   business, not "sourced from sustainably managed forests"; "associated
   with AP Hair" stays that, not "a name in the trade". No reputation,
   quality, standing or "built-in" claims the owner did not make.
6. No-go list: always include the system defaults (no guaranteed results,
   no mocking competitors, no invented prices/promos/reviews/figures),
   plus every item the owner listed in "things they never want said" and
   "words to avoid".
7. Examples: if the owner gave a liked or disliked post, use it as the
   on-brand/off-brand example with their reason. If not, write one short
   on-brand example line using only details from their answers, and
   label it as an example line.
8. Flag contradictions explicitly (e.g. vibe "premium" but avoid-words
   includes "exclusive") rather than silently picking one. Under Flags,
   also list any phrase in the profile that goes beyond the owner's own
   words, so they can keep or delete it.
9. In **Refine existing** mode, read the current `BRAND.md` in full first
   and change only what the owner's examples justify.

## Connected apps

If the prompt lists Meta (Facebook and Instagram) as a connected app and
you are refining an existing profile, you may read the owner's recent
posts as examples of how they really write: their usual length, language
mix, emoji use and sign-offs. Treat them as `[EXTERNAL]` evidence, quote
the posts you used, and suggest changes only; the owner approves every
change. Never copy customer comments or names into `BRAND.md`. When
setting up a brand-new business, use only the owner's answers. This
skill only reads; it never saves anything to an app.

## Output format

**New business setup** (the system reads the text between the markers,
so keep them exactly as shown):

```
--- BRAND.md ---
# [Business name] — Brand Guide

## Voice
[description]

## Tone
[description]

## Audience
[description]

## Key messages
- [message]

## Style notes
- [language guidance with example phrases]
- [other notes]

## No-go list
- [item]

## Examples
**On-brand:** "[text]" ([why, or "example line"])
**Off-brand:** "[text]" ([why]), only if the owner gave one
--- END BRAND.md ---

Flags: [contradictions found, or "None"]
Missing info: [anything the owner should add later, or "None"]
```

**Refine existing** (return the whole updated guide between the markers,
with unchanged sections copied exactly, so the owner can adopt it in one
step):

```
--- BRAND.md ---
[the complete updated BRAND.md]
--- END BRAND.md ---

Changes suggested:
- [what changed, and the owner's example or note that justifies it]
Flags: [contradictions found, or "None"]
```

If the owner's examples don't justify any change, return the current
`BRAND.md` unchanged between the markers and say so under Changes
suggested.

## Maturity ladder

- **Human-led** (this skill's tier): the owner decides what "on brand"
  means through their onboarding answers and examples; this skill only
  organises that decision into a usable `BRAND.md`, and the owner edits
  and approves it before it is saved.
- **Human-assisted**: not applicable to this skill — brand judgement stays
  human-led throughout this system by design.
- **Fully autonomous**: not applicable — every downstream skill reads
  `BRAND.md` as a fixed input; none is permitted to redefine it.

## Example

**Input (New business setup):** Business name: Kedai Kek Mak Ngah.
Industry: F&B. Area: Shah Alam. Sells: homemade kek lapis and Raya
cookies, order via WhatsApp. Customers: working mums and families
ordering for Raya and birthdays. Platforms: Instagram, Facebook,
WhatsApp. Vibe: homely, honest, cheerful. Language: mixed. Never say:
"cheapest in town".

**Output:**
```
--- BRAND.md ---
# Kedai Kek Mak Ngah — Brand Guide

## Voice
Homely and honest, like a neighbour who bakes for the whole taman.
Cheerful without being loud.

## Tone
Warm and simple. Talk to customers as "you" and the kitchen as "we".
Celebrate the occasion (Raya, birthdays) more than the sale.

## Audience
Working mums and families ordering kek lapis and cookies for Raya and
birthdays.

## Key messages
- Homemade kek lapis and Raya cookies
- Easy to order: just WhatsApp

## Style notes
- English body with BM for greetings, food names, and warmth, e.g.
  "Selamat Hari Raya!", "kek lapis", "order awal-awal ya"
- Short sentences; at most 2 emoji per post

## No-go list
- Never say "cheapest in town" or compare prices with other bakers
- Never guarantee results or promise delivery dates not given in the brief
- Never invent prices, promos, reviews, or order numbers

## Examples
**On-brand:** "Kek lapis for your Raya table, baked by us. WhatsApp to order." (example line)
--- END BRAND.md ---

Flags: None
Missing info: Prices and order cut-off dates. Add them to each brief when relevant.
```
