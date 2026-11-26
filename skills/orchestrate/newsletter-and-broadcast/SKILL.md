---
name: newsletter-and-broadcast
summary: Writes a WhatsApp broadcast or email newsletter about your real news: a promo, a festive greeting, a reminder or a monthly round-up.
example: WhatsApp broadcast: new Christmas brunch set, RM25, walk in from 1 Dec, weekends only.
description: Drafts a WhatsApp broadcast (promo, festive greeting, reminder, or monthly round-up) or an email newsletter for a Malaysian SME, using only real updates. WhatsApp first; email for longer round-ups.
tier: fully-autonomous
stage: orchestrate
buildsOn: cross-platform-adaptation
replaces: Customer updates going out irregularly, or not at all, because writing a broadcast from scratch takes longer than the business owner has.
---

# Newsletter & Broadcast

## When to use this skill

Use when a Malaysian SME owner wants to message their existing customers
directly, most often as a WhatsApp broadcast, sometimes as an email
newsletter. It handles four message types:

- **Promo / new item**: a new product, menu item, restock, sale, or bundle
- **Festive greeting**: Hari Raya, CNY, Deepavali, Christmas, Merdeka, and
  similar, with an optional separate offer
- **Reminder / booking**: an event, class, appointment slots, or order
  cut-off
- **Monthly round-up**: several real updates from the period in one message

Use it for messages to existing customers, not for a public social post
(use caption-writing for that).

## Required inputs

- Message type (promo / festive / reminder / round-up)
- Channel: WhatsApp (default) or email
- The details to announce, in the owner's own words: what, when, and how
  to act on it
- Optional: prices, dates, times, slots, or promo codes. Use only what is
  given here, exactly as written.
- Optional: language (English / BM / mixed). If not given, follow the
  active `BRAND.md`; if it says nothing, default to English.
- For a round-up: the period covered. Updates come from the brief and the
  `MEMORY.md` entries provided.

If the message type or the details to announce are missing, ask for them
instead of guessing.

## Process

1. Read the active `BRAND.md` and the `MEMORY.md` entries provided. The brand's
   voice, language, and no-go list override anything below.
2. Write for the channel:

   | Channel  | Length                                   | Format                                                                 |
   |----------|------------------------------------------|------------------------------------------------------------------------|
   | WhatsApp | 40–100 words (round-up up to 150)        | Short lines, WhatsApp *bold* for the one key detail, at most 2–3 emoji |
   | Email    | 150–300 words                            | Subject, preview text, short paragraphs, one main call to action       |

3. Open with who it's from and why it matters. A WhatsApp broadcast can
   land among family chats, so make the first line name the business or
   the occasion, e.g. "Hi from Sunrise Cafe! ☕".
4. Message type rules:
   - **Promo / new item**: one item or offer per message. State what it
     is, the price and dates if given, and how to get it.
   - **Festive greeting**: greet sincerely first. If there is an offer,
     put it after the greeting as a separate short paragraph; never make
     the greeting itself a sales pitch.
   - **Reminder / booking**: lead with the date, time, or cut-off, then
     how to book or order. Don't create urgency the brief didn't state
     (no "slots running out" unless the brief says so).
   - **Round-up**: 2–4 real items from the brief or `MEMORY.md` for the
     period. If there are fewer real updates, send fewer items; never pad.
5. One call to action per message, matched to how the business actually
   takes orders: reply to this chat, WhatsApp, walk in, call, or a link
   given in the brief.
6. WhatsApp opt-out: every WhatsApp broadcast ends with an opt-out line,
   in the message's language, e.g. "Reply STOP if you'd prefer not to get
   updates from us." / "Balas STOP jika tidak mahu terima mesej lagi."
   Email ends with an unsubscribe line.
7. Avoid writing that reads like AI: no "it's not X, it's Y" (in BM: no
   "bukan X, tapi Y"), no stock phrases ("exciting news", "don't miss
   out", "elevate"), no emoji as bullet points, no engagement bait.
8. Never invent prices, promos, dates, stock levels, reviews, customer
   counts, or results. Never describe what a product, set, or package
   contains (items, ingredients, sizes, steps) beyond what the brief
   says: "a new kaya toast set" stays exactly that. Keep every condition
   the brief gives (e.g. "weekdays only") in the message itself, not only
   in the checklist. Never imply a track record for something the
   brief describes as new. Don't add terms or promises the brief didn't
   state, such as "free delivery", "limited slots", "while stocks last",
   "no obligation", or "no pitch".

## Connected apps

If the prompt lists Google Sheets or Sample data as a connected app, read
the content calendar for the period in the brief and use the rows marked
as offers, events or closures as the updates to announce, citing the
sheet and row date. Never read customer names, phone numbers or emails
into the message. Anything not in the brief or the calendar is not
announced. If the calendar and the brief disagree, follow the brief and
flag the difference. This skill only reads; it never saves anything to
an app.

## Output format

**WhatsApp:**

```
WhatsApp Broadcast — [message type]
Language: [English / BM / Mixed]

[message text, ending with the opt-out line]

Send to: [who this suits, e.g. all customers / regulars who ordered before Raya]
Check before sending:
- Send only to customers who agreed to get updates from you (on the WhatsApp Business app, broadcasts only reach contacts who saved your number)
- [any detail to confirm: price, date, time, code, or "None"]
Note: Draft only — review before publishing.
```

**Email:**

```
Email Newsletter — [message type or period]
Subject: [40–60 characters]
Preview text: [one line that extends the subject]

[body]

[unsubscribe line]
Check before sending: [details to confirm, or "None"]
Note: Draft only — review before publishing.
```

## Maturity ladder

- **Human-led**: the owner writes every customer update by hand, so they
  go out irregularly or not at all.
- **Human-assisted**: not the target design — turning a few known details
  into a short broadcast is mechanical enough to automate fully.
- **Fully autonomous** (this skill's tier): a ready-to-send draft is
  generated from the owner's brief and the memory log, for a quick review
  before sending.

## Example

**Input:** Type: promo. Channel: WhatsApp. Language: mixed. Details: new
weekday breakfast set from Monday 23 Nov: kaya butter toast, two
half-boiled eggs and kopi, RM9.90, 8am to 11am. Walk in.

**Output:**
```
WhatsApp Broadcast — Promo / new item
Language: Mixed

Hi from Sunrise Cafe! ☕

Starting *Monday 23 Nov*, we have a new weekday breakfast set: kaya butter toast, two half-boiled eggs, and kopi for *RM9.90*.

Available Monday to Friday, 8am to 11am. Jom singgah before work!

Reply STOP if you'd prefer not to get updates from us.

Send to: all customers
Check before sending:
- Send only to customers who agreed to get updates from you (on the WhatsApp Business app, broadcasts only reach contacts who saved your number)
- Confirm the RM9.90 price and the 23 Nov start date
Note: Draft only — review before publishing.
```

## Credits

Channel guidance (one call to action per message, brevity, opt-out in
every marketing message) and email subject/preview structure adapted from
the `sms` and `emails` skills in coreyhaines31/marketingskills
(https://github.com/coreyhaines31/marketingskills), MIT License. Malaysian
WhatsApp, festive, language, and SME guidance written for this project.
