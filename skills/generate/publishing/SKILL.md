---
name: publishing
description: Prepares a publishing checklist and schedule slot recommendation for a finished piece of content. Use after content is approved and ready to go out, not for drafting content itself.
tier: human-assisted
stage: generate
buildsOn: cross-platform-adaptation
replaces: Forgetting a step (hashtags, alt text, link in bio update) when actually publishing something.
---

# Publishing

## When to use this skill

Use once a piece of content is finished and approved, when the founder
wants a pre-publish checklist and a recommended posting slot. This skill
never publishes or posts anything itself — per this system's permission
framework, that action always stays with a human.

## Required inputs

- The finished content and platform
- Any scheduling constraints or preferences

## Process

1. Read the tail of `MEMORY.md` for the established posting cadence, if
   one exists, to recommend a consistent slot.
2. Produce a pre-publish checklist appropriate to the platform (hashtags
   checked, alt text, link in bio updated, tagging if relevant).
3. Recommend a specific day/time slot only if a cadence pattern was
   actually established — otherwise say so.
4. Never claim the ability to publish directly — this skill only
   prepares a human to publish.

## Output format

```
Publishing Checklist — [platform], [content topic]

Recommended slot: [day/time, or "No established cadence — founder's
discretion"]

Pre-publish checklist:
- [ ] [item]
- [ ] [item]
...

Note: Draft only. This system does not publish or post content directly
— publishing is a human action.
```

## Maturity ladder

- **Human-led**: publishing happens whenever someone remembers, with no
  checklist.
- **Human-assisted** (this skill's tier): a checklist and slot
  recommendation are prepared; a human always performs the actual publish
  action, consistent with this system's permission settings.
- **Fully autonomous**: deliberately not implemented — `settings.json`
  denies `post_social` by default, so this system cannot publish
  autonomously even at this skill's most automated form.

## Example

**Input:** Finished Instagram caption about posting consistency. No
specific scheduling constraint given. MEMORY.md shows a 3x/week Instagram
cadence established previously.

**Output:**
```
Publishing Checklist — Instagram, posting consistency post

Recommended slot: Per the established 3x/week Instagram cadence noted in
MEMORY.md — next available slot in that rotation.

Pre-publish checklist:
- [ ] Hashtags reviewed against current relevance
- [ ] Alt text added for accessibility
- [ ] Caption proofread for typos
- [ ] Confirm image/video file is final approved version

Note: Draft only. This system does not publish or post content directly
— publishing is a human action.
```
