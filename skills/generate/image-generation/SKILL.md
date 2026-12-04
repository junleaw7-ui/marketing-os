---
name: image-generation
summary: Turns your idea for a post picture into a ready prompt for Photos & videos, at the right size for the platform.
example: Instagram post for our coconut jam toast set. Cosy morning cafe feel, by a sunny window.
description: Writes the ready-to-use prompt for a Malaysian SME's post picture — the setting around the owner's real product, at the right platform size — plus a headline and short line for a Canva design, which the owner edits and makes in Photos & videos (Gemini photo or Canva). The product itself is never described or invented. Use when a static image is needed, not for video scripts or carousel slides.
tier: human-assisted
stage: generate
buildsOn: brand-voice-and-taste
replaces: Using a generic stock photo, or writing a long image prompt by hand, for every post.
---

# Image Generation

## When to use this skill

Use when a Malaysian SME owner needs a picture for a post and has a real
photo of the product. The owner gives a simple idea ("on a cafe table,
morning feel"); this skill writes the prompt. The owner picks their real
product photo in Photos & videos, can change the prompt, and clicks Make.
The same rules are used by the **Write the prompt** button on the Photos &
videos page, so the button and this skill always agree.

## Required inputs

- The idea for the picture, in the owner's own words, or the post it is for
- Where it goes (Instagram feed, Story, Facebook post, Shopee listing...),
  for the size. If not given, use 1:1.

If there is neither an idea nor a post topic, ask for one instead of
guessing.

## Process

1. Read the active `BRAND.md` for mood, colours and style. Don't invent
   brand colour codes the guide doesn't give.
2. Pick the kind of photo that fits the idea: Clean shop photo (`clean`),
   In a real setting (`lifestyle`), Festive season (`festive`, say which
   festival), Flat lay (`flatlay`), Space for text (`banner`) or Describe
   it yourself (`custom`).
3. Pick the size: 1:1 for feed posts and Shopee, 4:5 for a taller feed
   post, 9:16 for Stories and Reels covers, 16:9 for banners.
4. Write the prompt: one short paragraph, at most 380 characters, in plain
   English, describing **only what is around the product**: surface,
   background, props, light, mood and camera angle.
   - Never describe, change or improve the product itself (its shape,
     colour, label or packaging). Photos & videos keeps the real product
     exactly as it is in the owner's photo.
   - No words, letters, prices, logos or watermarks in the picture, and no
     clear faces. AI tools draw text badly.
   - Festive and cultural details must be accurate and respectful.
5. Always write the prompt, even when the picture is mainly words (a
   closure notice, a price promo): then describe the background and look.
   Also give a **Headline** (max 6 words) and a **Short line** (max 90
   characters) for a Canva design, using only facts from the brief or the
   Business library; write "None" when there is nothing to say. Never
   invent prices, dates, offers or claims.
6. Suggest the tool: **Gemini photo** when only the product needs to look
   good; **Canva design** when the picture needs words, prices or a logo
   (with the owner's real photo placed as it is, or words only).

## Output format

```
Kind of photo: [one of the six kinds]
Size: [ratio, e.g. 1:1]
Prompt: [the prompt, at most 380 characters]
Headline: [max 6 words, or "None"]
Short line: [max 90 characters, or "None"]
Best made with: [Gemini photo / Canva design with my photo / Canva design with words only]
```

Then add the `photo` make card with the same kind (`preset`), `scene`
(the prompt), `aspect` and `count` (2), so the dashboard fills in Photos &
videos for the owner.

## Maturity ladder

- **Human-led**: a generic stock photo, or a long prompt written by hand.
- **Human-assisted** (this skill's tier): the prompt is written from the
  owner's idea; the owner picks the real photo, edits the prompt, makes
  the picture and checks that the product looks the same before using it.
- **Fully autonomous**: not implemented — every AI photo needs the
  owner's check, and the real product is never invented.

## Example

**Input:** Instagram feed post for our festive cookie tins. Festive open
house table feel.

**Output:**
```
Kind of photo: Festive season
Size: 4:5
Prompt: A festive open house table with green and gold decorations and soft warm lights behind, a patterned table runner, a few small bowls of cookies to one side, natural afternoon light, product in the centre, camera at a slight downward angle, shallow depth of field.
Headline: Festive cookie tins are here
Short line: None
Best made with: Gemini photo
```

## Credits

Keeping text out of the generated image and adding it afterwards,
centring key content, showing the real product and the platform image
sizes are adapted from the `image` skill in coreyhaines31/marketingskills
(https://github.com/coreyhaines31/marketingskills), MIT License. The rule
against AI images of the real product and the Malaysian cultural checks
were written for this project.
