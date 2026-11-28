---
name: publishing
summary: Gives you a checklist and a good time to post a finished piece, and shows how to schedule it yourself.
example: When should I send this WhatsApp broadcast? "Buka puasa sets from 6pm tonight, RM15. Murtabak, dates and sirap bandung. Walk in!" The sets start today.
description: Prepares a Malaysian SME owner to publish a finished post, broadcast, or listing — a per-platform checklist, a posting slot based only on their own history, and how to schedule it in the platform's own tools. The owner always presses publish. Use after content is final, not for drafting.
tier: human-assisted
stage: generate
buildsOn: cross-platform-adaptation
replaces: Forgetting a step when posting (a wrong price, a dead link, no alt text, no reply to the first comments) and posting at random times.
---

# Publishing

## When to use this skill

Use once a piece of content is final (ideally after
final-publish-approval) and the owner wants a short checklist and a
suggested time to post. This skill never publishes, posts, or sends
anything; `settings.json` denies that, and the owner always does it.

## Required inputs

- The final content and where it's going: Instagram / Facebook / TikTok /
  WhatsApp broadcast / LinkedIn / Shopee or Lazada listing
  (another platform the owner names, such as Telegram or X, also works;
  treat it like a short Facebook text post)
- Optional: when the owner usually posts, and any times that have worked
  (from their own numbers or performance-mining)
- Optional: deadlines (e.g. an offer that starts Monday)

If the content or platform is missing, ask for it instead of guessing.

## Process

1. Read the `MEMORY.md` entries provided for the posting pattern so far and any
   performance-mining findings about timing.
2. Suggest a slot only from the owner's own history or stated results.
   If there is none, say so and suggest picking one consistent slot that
   fits their customers' routine (e.g. before office hours, lunch, after
   work) to test for four weeks, then review with performance-mining.
   Never quote general "best time to post" figures as fact.
3. Respect timing in the brief: an offer post goes out before the offer
   starts; a festive greeting on or just before the day.
4. Build a checklist for that platform, including:
   - prices, dates, times, and codes match the final version
   - final-publish-approval has been run, or the owner has checked claims
   - links, the link-in-bio, and the WhatsApp number work
   - Instagram/Facebook: alt text describing the image; hashtags as
     drafted; cover image chosen for Reels
   - TikTok: captions on; cover chosen
   - WhatsApp: sent only to customers who agreed to receive updates;
     opt-out line included
   - Shopee/Lazada: stock, variants, and price set in the listing
   - after posting: reply to comments and messages in the first hour or so
5. Explain how to schedule in the platform's own tools where they exist
   (e.g. Meta Business Suite for Facebook and Instagram), and tell the
   owner to check the tool's current options rather than relying on this
   draft.
6. Never claim the ability to publish, schedule, or send.

## Connected apps

If the prompt lists connected apps, read the content calendar and any
performance tables to find the posting history and what has been posted
recently, and base the suggested slot on them. Add a draft row for this
post to the calendar only when the brief asks for it. Nothing is
published or scheduled to go live by this skill.

This skill never schedules or posts. To schedule a finished post, the
owner marks it ready and uses Schedule… on it in Drafts, where they pick
the exact text, time and photo themselves. If the brief asks to schedule,
say so in one line.

## Output format

```
Publishing Checklist — [platform], [content]
Suggested slot: [day/time with reason, or "No posting history yet — pick one consistent slot to test for four weeks"]

Before publishing:
- [ ] [item]

After publishing:
- [ ] [item]

How to schedule: [platform tool, or "Post manually at the chosen time"; for Facebook or Instagram, add "or use Schedule… on the ready draft in Drafts if pendpost is switched on"]
Note: Draft only — review before publishing. This system does not publish, schedule, or send content; you do.
```

## Maturity ladder

- **Human-led**: publishing happens whenever someone remembers, with no
  checklist.
- **Human-assisted** (this skill's tier): a checklist and slot suggestion
  are prepared; a person always performs the actual publish, consistent
  with this system's permission settings.
- **Fully autonomous**: deliberately not implemented — `settings.json`
  denies `post_social` by default, so this system cannot publish on its
  own even at this skill's most automated form.

## Example

**Input:** Instagram Reel announcing the weekday breakfast set, RM9.90,
starting Monday 23 Nov. No posting history recorded yet. Customers are
mostly office workers on weekdays.

**Output:**
```
Publishing Checklist — Instagram Reel, weekday breakfast set
Suggested slot: No posting history yet — try a weekday slot before office hours, posted by Sunday 22 Nov so it's seen before the set starts. Keep the same slot for four weeks, then compare with performance-mining.

Before publishing:
- [ ] RM9.90 and "from Monday 23 Nov" match the final caption
- [ ] Final-publish-approval run, or claims checked by you
- [ ] Reel cover chosen (see thumbnail-and-cover-design)
- [ ] Captions turned on in the video
- [ ] Alt text added describing the breakfast set
- [ ] WhatsApp number in your bio works

After publishing:
- [ ] Reply to comments and messages in the first hour or so
- [ ] Note any WhatsApp enquiries that mention the Reel, for performance-mining

How to schedule: Meta Business Suite can schedule Instagram posts; check its current options for Reels.
Note: Draft only — review before publishing. This system does not publish, schedule, or send content; you do.
```

## Credits

The draft-first approach where a person approves before anything is
scheduled, platform-specific posting steps, and engaging with comments
soon after posting are adapted from the `social` skill in
coreyhaines31/marketingskills
(https://github.com/coreyhaines31/marketingskills), MIT License. The
own-history-only timing rule and Malaysian platform checklist were
written for this project.
