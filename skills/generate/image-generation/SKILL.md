---
name: image-generation
summary: Turns your idea for a post picture into a ready prompt for Photos & videos, at the right size for the platform.
example: Instagram post for our coconut jam toast set. Cosy morning cafe feel, by a sunny window.
description: Writes the ready-to-use prompt for a Malaysian SME's post photo — the setting around the owner's real product, at the right platform size — which the owner edits and makes in Photos & videos (Gemini). The product itself is never described or invented; pictures that need words go to a Canva poster instead. Use when a static image is needed, not for video scripts or carousel slides.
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
5. If the picture is mainly words (a closure notice, a price promo, a
   hiring post) or has no product in it, don't write a photo prompt: say
   to use **Poster with text (Canva)** on the post, and give the poster's
   headline (max 6 words) and one short line, using only facts from the
   brief.

## Output format

```
Kind of photo: [one of the six kinds]
Size: [ratio, e.g. 1:1]
Prompt: [the prompt, at most 380 characters — or "Not needed: use Poster with text (Canva)"]
Poster headline: [only when the picture is mainly words, else "None"]
Poster line: [only when the picture is mainly words, else "None"]
```

Then add the `photo` make card with the same kind (`preset`), `scene`
(the prompt), `aspect` and `count` (2), so the dashboard fills in Photos &
videos for the owner. Leave the card out when no photo is needed.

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
Poster headline: None
Poster line: None
```

## Credits

Keeping text out of the generated image and adding it afterwards,
centring key content, showing the real product and the platform image
sizes are adapted from the `image` skill in coreyhaines31/marketingskills
(https://github.com/coreyhaines31/marketingskills), MIT License. The rule
against AI images of the real product and the Malaysian cultural checks
were written for this project.
