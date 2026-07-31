---
name: final-publish-approval
description: Prepares a final review summary of a piece of content before publishing — what it is, what it claims, any flags raised earlier in the pipeline — for the founder's sign-off. Use as the last step before publishing, not for drafting content.
tier: human-led
stage: orchestrate
buildsOn: publishing
replaces: Publishing something without a final structured check, relying on memory of what was already reviewed.
---

# Final Publish Approval

## When to use this skill

Use as the last step before anything goes out — this skill consolidates
the content and any flags raised by earlier skills into one summary for
the founder's final sign-off. The founder always makes the actual publish
decision; this skill only prepares the review.

## Required inputs

- The final content
- Any flags or placeholders noted by earlier skills in this pipeline
  (e.g. an unconfirmed proof point, a fabrication-prevention flag)

## Process

1. Summarise the content in one line so the founder can confirm it's the
   right piece before reading in full.
2. List every flag or placeholder carried over from earlier skills
   explicitly — do not silently drop one.
3. Confirm the draft-only warning is present in the content itself.
4. Never mark something as "approved" — that decision belongs to the
   founder alone; this skill only prepares the summary.

## Output format

```
Final Review — [content topic], [platform]

Summary: [one line]

Outstanding flags:
- [flag, or "None"]

Draft-only warning present: [yes/no]

Note: This is a review summary, not an approval. The founder makes the
final publish decision.
```

## Maturity ladder

- **Human-led** (this skill's tier): the founder makes every final publish
  decision; this skill only prepares a clean summary of what's being
  reviewed and any open flags.
- **Human-assisted**: not applicable — the approval decision itself is
  never delegated to this system by design (see settings.json's
  send_email/post_social denial).
- **Fully autonomous**: not applicable, and deliberately excluded — this
  is the one step in the pipeline that stays entirely human by design,
  regardless of how automated everything upstream becomes.

## Example

**Input:** Finished landing page copy for the free audit offer, with one
flag carried over from landing-page-copy: a placeholder for an unconfirmed
proof point.

**Output:**
```
Final Review — Free marketing audit landing page

Summary: Landing page copy for the free 30-minute audit offer, ready for
review.

Outstanding flags:
- Proof point placeholder not yet confirmed with founder (see
  landing-page-copy output)

Draft-only warning present: yes

Note: This is a review summary, not an approval. The founder makes the
final publish decision.
```
