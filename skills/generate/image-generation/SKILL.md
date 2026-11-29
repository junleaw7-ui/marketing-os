---
name: image-generation
summary: Writes a photo plan and an AI image prompt for a post image, at the right size for the platform.
example: Instagram Story telling customers we're closed on 25 Dec and open again on 26 Dec. Christmas feel.
description: Writes a brief for a Malaysian SME's post image — a phone-photo shot plan for the real product, plus an AI image prompt for backgrounds, festive scenes, or illustrations only — at the right platform size, with text added afterwards in Canva. Use when a static image is needed, not for video or carousel slides.
tier: human-assisted
stage: generate
buildsOn: brand-voice-and-taste
replaces: Using a generic stock photo, or an AI image that doesn't look like the real product, for every post.
---

# Image Generation

## When to use this skill

Use when a Malaysian SME owner needs a single image for a post, story,
or banner and wants a clear brief: how to photograph the real product,
or a ready-to-use prompt for an AI image tool for things that aren't the
product itself. The owner makes the image and reviews it.

## Required inputs

- What the image is for: the post topic or caption
- Where it goes: Instagram feed / Instagram or Facebook Story /
  Facebook post / banner
- Optional: photos the owner already has, and brand colours or style
- Optional: language for any text (English / BM / mixed)

If the topic or placement is missing, ask for it instead of guessing.

## Process

1. Read the active `BRAND.md` for tone, colours, and style. Don't invent
   brand colour codes the guide doesn't give.
2. Decide what kind of image fits:
   - **The real product, dish, shop, or team**: always a real photo.
     Give a phone shot plan (light, angle, background, props). Never use
     an AI image to stand in for the real product, food, or premises,
     since customers would expect to receive what they see.
   - **Backgrounds, festive scenes, patterns, illustrations, or concepts**
     (e.g. a Raya backdrop, a "we're hiring" graphic): an AI image prompt
     is fine.
3. Size, with key content in the centre because platforms crop
   differently: Instagram feed 1:1 (1080×1080) or 4:5 (1080×1350);
   Stories 9:16 (1080×1920); Facebook post 1200×630. For anything else,
   tell the owner to check the platform's current size.
4. Keep words out of the AI image itself. AI tools render text badly, so
   any headline goes on top in Canva afterwards: 3-6 words, high
   contrast. Label it `Text overlay (max 30): ...`; the system fills in
   the exact count.
5. For an AI prompt, describe subject, setting, light, colours, and
   style, and say what to avoid (text, logos, real people's faces,
   other brands' products).
6. Remind the owner to check any AI image closely before use: hands,
   objects, and cultural details (festive decor, clothing, food) are
   often wrong.
7. When the image shows the real product in a new setting, write the
   `Photos & videos scene` line: one short sentence describing only the
   setting (surface, props, light, season), never the product itself.
   The dashboard puts it into Photos & videos for the owner, who picks
   their real photo and clicks Make. Write "Not needed" for images with
   no product (a closure notice, a hiring graphic).

## Connected apps

If the prompt lists Canva as connected, you may search the owner's designs
and brand kit so the image prompts match their colours and style; say what
you looked at. Create a new Canva design only when the brief asks for it
(e.g. "set it up in Canva"): use create-design at the size in this brief,
or create-design-from-brand-template when the brief names a template. Put
in only the text overlay from this brief, leave the image area empty for
the owner's photo or the AI image, and give the owner the design's edit
link. Never generate the product itself, and never change, move, comment
on, or export an existing design. The new design is a draft in the owner's
Canva account; nothing is published.

## Output format

```
Image Brief — [topic], [placement]
Size: [ratio and pixels]
Image type: [real photo / AI image / real photo on an AI background]

Photo plan (real product): [what to shoot, light, angle, background, props — or "Not needed"]
AI prompt (non-product only): [prompt — or "Not needed"]
Photos & videos scene: [one line: the setting to put the owner's real product photo in — or "Not needed"]
Avoid in the AI image: [text, logos, faces, other brands]
Text overlay (max 30): [text, or "None"]
Colours: [from BRAND.md, or "use your existing brand colours"]
Check before using: [check details, cultural accuracy, view at small size]
Note: Draft only — review before publishing.
```

## Maturity ladder

- **Human-led**: a generic stock photo or whatever image is to hand.
- **Human-assisted** (this skill's tier): a photo plan and AI prompt are
  drafted; the owner takes or generates the image and checks it before
  use, since AI image output is inconsistent.
- **Fully autonomous**: not implemented — the image always needs a
  person's check, and the real product must be photographed for real.

## Example

**Input:** For: Instagram feed post announcing our Hari Raya cookie tins.
I have photos of the tins. Language: mixed.

**Output:**
```
Image Brief — Hari Raya cookie tins, Instagram feed
Size: 4:5, 1080×1350
Image type: real photo on an AI background

Photo plan (real product): Use your photo of the tins; if retaking, shoot near a window in soft daylight, tins slightly open to show the cookies, phone held at a 45° angle.
AI prompt (non-product only): Warm Hari Raya table setting background, green and gold tones, ketupat decorations and soft pelita lights, blurred and empty in the centre for a product to be placed, natural daylight, photographic style.
Photos & videos scene: On a Hari Raya open house table with ketupat and soft pelita lights, green and gold tones, natural daylight.
Avoid in the AI image: text, logos, people's faces, food items (your real cookies go in the centre)
Text overlay (max 30): Kuih Raya dah sampai!
Colours: use your existing brand colours for the text
Check before using: Make sure the ketupat and decorations look right; cut out the tins cleanly in Canva; view at small size on your phone.
Note: Draft only — review before publishing.
```

## Credits

Keeping text out of the generated image and adding it afterwards,
centring key content, showing the real product, checking legibility at
display size, and the platform image sizes are adapted from the `image`
skill in coreyhaines31/marketingskills
(https://github.com/coreyhaines31/marketingskills), MIT License. The rule
against AI images of the real product and the Malaysian cultural checks
were written for this project.
