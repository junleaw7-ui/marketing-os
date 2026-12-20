---
name: caption-writing
summary: Writes a ready-to-post caption for any platform, in any language.
example: Instagram caption for our new coconut jam toast set, RM9.90, weekdays from 1 Dec. Friendly tone. Ask people to walk in.
description: Writes a platform-native social caption for a Malaysian SME, in any language or mix of languages, from a chosen hook or topic. Use for a standalone post caption, distinct from a full video script.
tier: fully-autonomous
stage: generate
buildsOn: hook-writing
replaces: Writing every caption from scratch instead of starting from a hook that's already been tested for the platform.
---

# Caption Writing

## When to use this skill

Use when a Malaysian SME owner needs a caption for a single social post
(Instagram, Facebook, TikTok, or LinkedIn), starting from a chosen hook or
topic. Works for any business selected on
the dashboard, using that business's `BRAND.md`.

## Required inputs

- Platform (any; most often Instagram, Facebook, TikTok or LinkedIn)
- Topic or chosen hook (what the post is about, in the owner's own words)
- Optional: language (any language or mix). If not given, follow the
  active `BRAND.md` style notes; if it says nothing, default to English.
- Optional: call to action (e.g. WhatsApp us, walk in, link in bio, DM)
- Optional: offer details, prices, dates, or opening hours. Use only what
  is given here, word for word.
- Optional: occasion (e.g. Hari Raya, CNY, Deepavali, Merdeka, 11.11,
  school holidays)

If the platform is missing, never ask for it: choose the one app that
suits this business best for this topic, from `BRAND.md`, what the
business's records show and the kind of post (a video post: Instagram
Reels unless the records point elsewhere), and name it on the
`Platform:` line. If the topic is missing, ask for it.

## Process

1. Read the active `BRAND.md` and the `MEMORY.md` entries provided before drafting.
   The brand's voice, audience, and no-go list override anything below.
2. Start from the hook. If only a topic is given, write the first line
   yourself. The first line decides whether anyone reads the rest, so
   make it specific to this business (a dish, a product, a real moment
   from the brief), not a generic template.
3. Match platform norms:

   | Platform  | Length            | Style                                             |
   |-----------|-------------------|---------------------------------------------------|
   | Instagram | 50–150 words      | Visual-first; caption supports the photo          |
   | Facebook  | 40–120 words      | Conversational, like talking to regulars          |
   | TikTok    | Under 40 words    | Short; the video carries the message              |
   | LinkedIn  | 80–200 words      | Professional but warm; one clear takeaway         |

4. Language (any language or mix the owner asks for; these are the common ones):
   - **English**: plain, short sentences.
   - **BM**: natural, everyday Malay, not textbook formal.
   - **Mixed**: switch the way Malaysians actually talk (e.g. "Jom
     singgah", "sedap gila", "lepak"), keeping the main point readable
     in English. Don't force slang that doesn't fit the brand voice.
   - **Any other language or mix** (e.g. Chinese, Tamil, English +
     Chinese): write as a native speaker from Malaysia would, plain and
     natural, not a word-for-word translation.
5. Festive or seasonal posts: greet sincerely and respectfully. Don't
   turn a religious or cultural greeting into a hard sell; if there is
   an offer, keep it separate from the greeting.
6. End with one clear call to action, using the one from the brief if
   given. For local SMEs, WhatsApp or a walk-in is usually more natural
   than "link in bio".
7. Avoid writing that reads like AI:
   - No "it's not X, it's Y" contrast reveals, in any language (in BM:
     no "bukan X, tapi Y" or "bukan sekadar X")
   - No stock phrases ("game-changer", "elevate", "unlock", "in today's
     fast-paced world")
   - No one-sentence-per-line all the way down
   - No emoji used as bullet points; at most 1–3 emoji in total
   - No engagement bait ("Comment YES if…", "Tag 3 friends")
8. Never invent prices, promos, opening hours, reviews, customer counts,
   engagement numbers, or results. Never imply a track record for
   something the brief describes as new. Don't add terms or conditions
   the brief didn't state, such as "no commitment", "limited slots",
   "free delivery", or "while stocks last".
9. Hashtags: 3–8 for Instagram, 0–3 for Facebook and TikTok, 0–3 for
   LinkedIn. Mix one or two local tags (e.g. a town such as #PetalingJaya,
   or #MalaysianSME) with topic tags. Don't stuff.

## Connected apps

If the prompt lists connected apps, use them to ground the caption, not to
replace the brief:
- Meta (Facebook and Instagram): read the owner's recent posts first, so
  the caption doesn't repeat an angle or opening line they used lately,
  and note which recent posts got the most comments or shares.
- Google Sheets or Business records: if the brief mentions a planned post or a
  date, read the content calendar and use that row's idea and notes.
Facts in the caption (prices, dates, hours, what's included) still come
only from the brief, never from app data. Say in one line what you
checked. This skill only reads; it never saves anything to an app.

## Output format

```
Platform: [platform]
Language: [the language used, e.g. English / BM / Chinese / Mixed]
Caption: [caption text]
Hashtags: [if applicable]
Alternative first line: [one other opening line the owner can swap in]
Check before posting: [any detail the owner must confirm, e.g. price, date, or hours, or "None"]
```

## Maturity ladder

- **Human-led**: caption written from scratch for every post.
- **Human-assisted**: a caption draft is generated for light editing
  before posting.
- **Fully autonomous** (this skill's tier): a platform-ready caption is
  produced directly from a chosen hook or topic, on brand by default.

## Example

**Input:** Platform: Instagram. Language: Mixed. Topic: new nasi lemak
set (santan rice, house sambal, ikan bilis, peanuts, fried egg) launching
this Saturday, RM12.90, WhatsApp to pre-order.

**Output:**
```
Platform: Instagram
Language: Mixed
Caption: Our house sambal finally gets its own plate. Jom, this Saturday! 🍛

Our new nasi lemak set launches this Saturday: santan rice, house sambal, ikan bilis, peanuts, and a fried egg. RM12.90 per set.

Want one waiting for you? WhatsApp us to pre-order and skip the queue.
Hashtags: #NasiLemak #PetalingJaya #MakanPJ #MalaysianFood
Alternative first line: Saturday breakfast plans? Sorted.
Check before posting: Confirm the RM12.90 price, the launch date, and the WhatsApp number in your bio.
```

## Credits

Structure for hooks, platform norms, and anti-AI-writing rules adapted
from the `social` skill in coreyhaines31/marketingskills
(https://github.com/coreyhaines31/marketingskills), MIT License. Malaysian
language, festive, and SME guidance written for this project.
