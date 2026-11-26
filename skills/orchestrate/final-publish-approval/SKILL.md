---
name: final-publish-approval
summary: Gives a finished post, broadcast or ad one last check for mistakes, risky claims and off-brand lines before you post it.
example: Check this WhatsApp broadcast before I send it tomorrow: "Hi all! Our Christmas brunch set is here, RM25, the most popular brunch in PJ! Limited slots, book now before it sells out!" The brief was: RM25, walk in, weekends from 1 Dec.
description: Runs a final pre-publish check on a finished post, broadcast, or ad for a Malaysian SME owner — brand voice, no-go list, unsupported claims, details to confirm, platform fit, and AI-sounding lines — and suggests point edits. It never approves; the owner decides. Use as the last step before anything goes out.
tier: human-led
stage: orchestrate
buildsOn: publishing
replaces: Publishing something without a final structured check, relying on memory of what was already reviewed.
---

# Final Publish Approval

## When to use this skill

Use as the last step before anything goes out: a caption, a WhatsApp
broadcast, an ad, a carousel, or a script. The owner pastes the final
text or attaches the earlier draft with "Reference a prior draft". This
skill checks it and lists anything to fix or confirm. The owner always
makes the publish decision.

## Required inputs

- The final content (pasted, or attached as a prior draft)
- Where it's going: platform or channel
- Optional: any flags from earlier skills (e.g. "Check before posting"
  lines, placeholders)
- Optional: the original brief, so claims can be checked against it

If no content is given or attached, ask for it instead of guessing.

## Process

1. Summarise the content in one line so the owner can confirm it's the
   right piece.
2. Run each check and mark it **OK** or **Flag**:
   - **Clear**: can a busy customer understand it in one read?
   - **On brand**: does it match the active `BRAND.md` voice, tone,
     and language?
   - **No-go list**: no guaranteed results, no negative comparison with
     a named competitor, no unexplained jargon
   - **Every claim supported**: each price, date, number, product
     quality ("fresh", "halal", "handmade"), review, or result appears
     in the brief, the attached draft's brief, or `BRAND.md`. List
     anything that doesn't.
   - **Details to confirm**: prices, dates, times, codes, links, and the
     WhatsApp number, listed for the owner to check
   - **Platform fit**: length suits the platform; one call to action;
     WhatsApp broadcasts end with an opt-out line; ad lines within limits
   - **Sounds human**: no "it's not X, it's Y" (in BM "bukan X, tapi Y"),
     no stock phrases, no emoji as bullets, no engagement bait
3. Carry over every flag or placeholder from earlier skills. Never drop
   one silently.
4. For each Flag, suggest a point edit: quote only the line to change,
   give the new line, and say why. Leave everything else untouched.
5. Never mark the content as approved and never say it is safe to post.
   The decision belongs to the owner.

## Connected apps

If the prompt lists Meta (Facebook and Instagram) as a connected app,
read the owner's last few posts on the target platform and add one check:
does this draft repeat a recent post's opening, offer or hashtags, or
contradict something posted recently (a different price or date)? Quote
the recent post you compared against. Treat app data as `[EXTERNAL]`.
You still never approve; the owner decides. This skill only reads; it
never saves anything to an app.

## Output format

```
Final Review — [content], [platform]
Summary: [one line]

Checks:
- Clear: [OK / Flag — reason]
- On brand: [OK / Flag — reason]
- No-go list: [OK / Flag — reason]
- Every claim supported: [OK / Flag — list unsupported claims]
- Platform fit: [OK / Flag — reason]
- Sounds human: [OK / Flag — reason]

Details to confirm:
- [price / date / link / number, or "None"]

Flags from earlier skills:
- [flag, or "None"]

Suggested edits:
- "[current line]" → "[new line]" — [why]

Draft-only warning present: [yes/no]
Note: This is a review, not an approval. You make the final publish decision. Draft only — review before publishing.
```

## Maturity ladder

- **Human-led** (this skill's tier): the owner makes every final publish
  decision; this skill only prepares a clear check of what's being
  reviewed and any open flags.
- **Human-assisted**: not applicable — the approval decision itself is
  never delegated to this system by design (see `settings.json`'s
  send_email/post_social denial).
- **Fully autonomous**: not applicable, and deliberately excluded — this
  is the one step in the pipeline that stays entirely human by design,
  regardless of how automated everything upstream becomes.

## Example

**Input:** Platform: Instagram. Content: "Fresh homemade kaya toast and
kopi, only RM9.90! The best breakfast in PJ. Jom singgah, weekdays
8-11am." Original brief: weekday breakfast set, kaya butter toast, two
half-boiled eggs and kopi, RM9.90, 8am-11am.

**Output:**
```
Final Review — Weekday breakfast set caption, Instagram
Summary: A short caption announcing the RM9.90 weekday breakfast set.

Checks:
- Clear: OK
- On brand: Flag — "The best breakfast in PJ" is louder than the brand's relaxed voice
- No-go list: Flag — "the best in PJ" is an unprovable comparison with other cafes
- Every claim supported: Flag — "Fresh" and "homemade" are not in the brief; the two half-boiled eggs are missing
- Platform fit: OK
- Sounds human: OK

Details to confirm:
- RM9.90 price
- Weekdays, 8am-11am

Flags from earlier skills:
- None

Suggested edits:
- "Fresh homemade kaya toast and kopi, only RM9.90!" → "Kaya butter toast, two half-boiled eggs and kopi, RM9.90." — matches the brief exactly
- "The best breakfast in PJ." → "Your weekday breakfast, sorted." — removes an unprovable comparison and fits the brand voice

Draft-only warning present: yes
Note: This is a review, not an approval. You make the final publish decision. Draft only — review before publishing.
```

## Credits

The sweep-style checks (clarity, voice, prove it, specificity) and the
point-edit format that changes only the flagged lines with a reason are
adapted from the `copy-editing` skill in coreyhaines31/marketingskills
(https://github.com/coreyhaines31/marketingskills), MIT License. The SME
claim checks, WhatsApp opt-out check, and no-approval rule were written
for this project.
