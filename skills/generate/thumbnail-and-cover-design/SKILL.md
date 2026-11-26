---
name: thumbnail-and-cover-design
summary: Writes a design brief for a cover image (Reels/TikTok cover, carousel cover or Shopee main photo) you can make in Canva.
example: Shopee main product photo for our Mother's Day carnation bouquet. No text on the image.
description: Writes a design brief a Malaysian SME owner can make in Canva or with a phone for a cover image — a Reels/TikTok cover, carousel cover, YouTube thumbnail, or Shopee/Lazada main product photo — with the right size, short overlay text, and composition that survives cropping. Use for the one image that earns the tap, not full image generation.
tier: human-assisted
stage: generate
buildsOn: image-generation
replaces: Using a random video frame or a cluttered photo as the cover, so the post or product listing gets scrolled past.
---

# Thumbnail & Cover Design

## When to use this skill

Use when a Malaysian SME owner needs the single image that decides
whether someone taps: the cover of a Reel or TikTok, the first slide of a
carousel, a YouTube thumbnail, or the main photo of a Shopee or Lazada
product listing. The owner makes the image (in Canva, or with a phone
photo); this skill writes the brief.

## Required inputs

- What it's for: Reels/TikTok cover / carousel cover / YouTube
  thumbnail / Shopee or Lazada main product image
- What the content or product is, and its hook or main promise
- Optional: what photos the owner already has or can take
- Optional: language for the text (English / BM / mixed). If not given,
  follow the active `BRAND.md`.

If the format or the content is missing, ask for it instead of guessing.

## Process

1. Read the active `BRAND.md` for tone and any brand colours or style.
2. Use the right size and keep key content in the centre, because each
   platform crops differently. Use only the sizes listed here; never state
   other platform requirements (minimum pixels, file limits) from memory,
   and tell the owner to check the platform's current spec instead:
   - **Reels / TikTok cover**: 9:16 (1080×1920). Keep the text and the
     main subject in the middle third so it still reads when Instagram
     crops it for the profile grid.
   - **Carousel cover**: same size as the slides, usually 4:5
     (1080×1350) on Instagram.
   - **YouTube thumbnail**: 16:9 (1280×720).
   - **Shopee / Lazada main image**: square 1:1. Show the product
     clearly on a plain, uncluttered background, filling most of the
     frame. Default to no text on the image: write `Text overlay: None`
     and, under Check before using, remind the owner to check the
     marketplace's current image rules before adding text, borders, or
     logos.
3. Overlay text (when used): only the words that go on the image, 3-6
   words that match the hook, in a bold, simple font
   with strong contrast against the photo. Label it with its limit, e.g.
   `Text overlay (max 30): ...`. Put advice and notes in the other
   fields, never on this line. Don't count characters yourself; the
   system fills in exact counts and flags anything over.
4. One clear subject: the product, the dish, or a face. Real photos of the
   real product beat stock images. Suggest how to take the photo with a
   phone (light, angle, background).
5. The cover must honestly show what's inside. No price, discount, or
   claim on the image unless the brief gives it; no "best seller" or
   "No. 1" labels unless the owner can back them up.
6. Give simple Canva-style steps, and say to check the image at small
   size on a phone before using it.

## Connected apps

If the prompt lists Canva as connected, you may search the owner's designs,
brand templates, and brand kit so the cover matches their existing look;
say which design, template, or kit you used. Create a new Canva design only
when the brief asks for it (e.g. "make it in Canva"): use create-design, or
create-design-from-brand-template when the brief names a template. Put in
only the text from this draft, then give the owner the design's edit link.
Never change, move, comment on, or export an existing design. The new
design is a draft in the owner's Canva account for them to edit; nothing
is published.

## Output format

```
Cover Brief — [content/product], [format]
Size: [ratio and pixels]

Text overlay (max 30): [text]
Photo: [what to shoot or which existing photo to use, and how]
Layout: [where the subject and text sit; what stays in the centre]
Colours and font: [from BRAND.md, or simple high-contrast suggestion]
Canva steps: [3-5 short steps]
Why it earns a tap: [reason tied to the actual hook or product]
Check before using: [view it at small size on a phone; any detail to confirm]
Note: Draft only — review before publishing.
```

## Maturity ladder

- **Human-led**: a random frame or afterthought image used as the cover.
- **Human-assisted** (this skill's tier): a deliberate cover brief is
  generated; a person still makes and approves the final image.
- **Fully autonomous**: not implemented — the owner always makes and
  approves the final image, since it represents the real product.

## Example

**Input:** Format: Reels cover. Content: the 20-second video of the
RM9.90 weekday breakfast set (kaya butter toast, two half-boiled eggs,
kopi). Hook: "RM9.90 for kaya toast, two eggs and kopi?" Language: mixed.

**Output:**
```
Cover Brief — Weekday breakfast set video, Reels cover
Size: 9:16, 1080×1920

Text overlay (max 30): RM9.90 breakfast set
Photo: Top-down shot of the full set on a wooden table, near a window in morning light; take it on your phone held flat above the table.
Layout: The set in the centre of the frame; text in the middle third, just above the plate, so it survives the profile-grid crop.
Colours and font: Your brand's warm tones; white bold text with a soft dark shadow so it reads on the photo.
Canva steps: 1) Create a 1080×1920 design. 2) Upload the photo and fill the frame. 3) Add the text in a bold font, centred. 4) Download and select it as the cover when posting the Reel.
Why it earns a tap: The price is the most specific detail in the hook, and the photo shows exactly what it buys.
Check before using: View it at small size on your phone; confirm the RM9.90 price.
Note: Draft only — review before publishing.
```

## Credits

Keeping overlay text short, centring key content because platforms crop
differently, showing the real product, checking legibility at display
size, and matching each platform's image size are adapted from the
`image` skill in coreyhaines31/marketingskills
(https://github.com/coreyhaines31/marketingskills), MIT License. The
Shopee/Lazada, Canva, and Malaysian SME guidance were written for this
project.
