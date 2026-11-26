---
name: carousel-production
summary: Plans a swipeable carousel post slide by slide, with short text for each slide.
example: Instagram carousel: 4 drinks to start your morning, using our kopi, teh tarik, matcha latte and iced lemon tea.
description: Drafts a multi-slide carousel (Instagram, Facebook, LinkedIn, TikTok photo mode) for a Malaysian SME using one of four slide frameworks, with slide text kept short enough to read at a glance. Use for carousel posts, not a single-image caption.
tier: fully-autonomous
stage: generate
buildsOn: caption-writing
replaces: Figuring out how to split one idea across several slides without it feeling padded, too wordy, or repetitive.
---

# Carousel Production

## When to use this skill

Use when a Malaysian SME owner wants a swipeable multi-slide post: tips,
a menu or product range, how something is made, or how to order.

## Required inputs

- What the carousel is about
- Platform: Instagram / Facebook / LinkedIn / TikTok photo mode
- Optional: number of slides (default: what the framework needs)
- Optional: language (English / BM / mixed). If not given, follow the
  active `BRAND.md`.
- Optional: real details to use (products, prices, steps, a result with
  numbers the owner can show)

If the topic or platform is missing, ask for it instead of guessing.

## Process

1. Read the active `BRAND.md` and the `MEMORY.md` entries provided to avoid
   repeating a recent carousel topic.
2. Pick one framework and stay within its slide range:
   - **Value list (4-10 slides)**: tips, a product range, or a menu.
     Cover states the exact count and what the reader gets; one item per
     slide; last slide has the call to action.
   - **Tips with right and wrong (6-10 slides)**: a common habit that
     doesn't work (slide 2), then one named tip per slide, ideally
     showing the wrong way and the better way.
   - **How it's made / how to order (5-9 slides)**: the finished product
     first, then the steps in order with one photo idea per step, then
     the result and how to get it.
   - **Result with proof (6-10 slides)**: only when the brief gives a
     real result with numbers and something to show for it (a photo, a
     screenshot). Never use this framework without that.
   Don't write "rant" or call-out carousels: the no-go list rules out
   negative comparisons.
3. The cover (slide 1) appears alone in the feed, so it must work as a
   post on its own. If the cover promises a count ("5 ways"), deliver
   exactly that many.
4. One idea per slide. Label each slide's text with its limit, e.g.
   `Slide 2 (max 120): ...`, using max 60 for the cover and max 120 for
   other slides. Keep each slide's text on one line (join two short
   sentences on the same line). Don't count characters yourself; the
   system fills in exact counts and flags anything over.
5. Give each slide a short photo or design idea the owner can make with a
   phone or Canva, and keep the same layout on every inner slide.
6. Write the post caption as its own hook, not a repeat of slide 1.
   One call to action on the last slide.
7. Never invent statistics, results, prices, or reviews. Avoid
   AI-sounding lines (no "it's not X, it's Y", in BM no "bukan X, tapi Y").

## Connected apps

If the prompt lists Canva as connected, you may search the owner's designs,
brand templates, and brand kit so the carousel matches their existing look;
say which design, template, or kit you used. Create a new Canva design only
when the brief asks for it (e.g. "make it in Canva"): use create-design, or
create-design-from-brand-template when the brief names a template. Put in
only the text from this draft, then give the owner the design's edit link.
Never change, move, comment on, or export an existing design. The new
design is a draft in the owner's Canva account for them to edit; nothing
is published.

## Output format

```
Carousel — [topic], [platform]
Framework: [value list / tips with right and wrong / how it's made / result with proof]
Language: [English / BM / Mixed]   Size: [Instagram 4:5, 1080×1350 / other]

Slide 1 (max 60): [cover text]
  Visual: [photo or design idea]
Slide 2 (max 120): [text]
  Visual: [...]
...
Slide N (max 120): [call to action]
  Visual: [...]

Caption: [post caption, opening with its own hook]
Check before posting: [any detail to confirm, or "None"]
Note: Draft only — review before publishing.
```

## Maturity ladder

- **Human-led**: the owner plans and writes every slide manually.
- **Human-assisted**: a full slide-by-slide draft is generated for the
  owner to trim and finalise.
- **Fully autonomous** (this skill's tier): a complete, platform-ready
  carousel draft is produced directly from a topic.

## Example

**Input:** Topic: how to order our Raya cookie tins by WhatsApp. Tin of
four flavours, RM45, order by 20 March, self-pickup at the shop.
Platform: Instagram. Language: mixed.

**Output:**
```
Carousel — How to order Raya cookie tins, Instagram
Framework: how it's made / how to order
Language: Mixed   Size: Instagram 4:5, 1080×1350

Slide 1 (max 60): Order kuih Raya in 3 steps
  Visual: The open tin showing all four flavours
Slide 2 (max 120): One tin, four flavours, RM45.
  Visual: Each flavour in a row, labelled
Slide 3 (max 120): Step 1: WhatsApp us your name and how many tins.
  Visual: Phone screen with a sample WhatsApp message
Slide 4 (max 120): Step 2: We confirm your order and pickup date.
  Visual: A handwritten order list on the counter
Slide 5 (max 120): Step 3: Collect your tins, ready for Raya.
  Visual: Tins stacked and ribbon-tied
Slide 6 (max 120): Order by 20 March. WhatsApp us now!
  Visual: The tin on a festive table

Caption: Raya prep, one less thing to bake. Swipe to see how to order.
Check before posting: Confirm the RM45 price and the 20 March cut-off.
Note: Draft only — review before publishing.
```

## Credits

The slide frameworks (value list, technique list, demo walkthrough,
problem with proof) and the rules for the cover slide, one idea per
slide, exact counts, and one call to action are adapted from the `social`
skill's carousel frameworks in coreyhaines31/marketingskills
(https://github.com/coreyhaines31/marketingskills), MIT License.
Malaysian, SME, and phone/Canva guidance written for this project.
