---
name: cross-platform-adaptation
description: Adapts one finished piece of content (video, caption, script) into versions suited to other platforms. Use after content exists for one platform and needs repurposing, not for original creation.
tier: fully-autonomous
stage: generate
buildsOn: video-production
replaces: Manually rewriting the same content three different ways for three different platforms.
---

# Cross-Platform Adaptation

## When to use this skill

Use when a finished piece of content already exists for one platform and
needs adapting for others — not for creating original content from
scratch.

## Required inputs

- The original content (script, caption, or video description)
- Original platform
- Target platform(s)

## Process

1. Read `BRAND.md` for platform-specific tone norms (LinkedIn
   professional-warm, Instagram visual-casual, TikTok direct/fast).
2. Adapt format and pacing to the target platform's norms — do not just
   re-post the same text with a different hashtag set.
3. Preserve the core message and any facts/claims exactly as given —
   adaptation changes format, not substance.
4. Flag if a target platform genuinely doesn't suit the content (e.g. a
   long-form LinkedIn post doesn't compress well to a single tweet-length
   caption) rather than forcing a poor fit silently.

## Output format

```
Cross-Platform Adaptation — [original platform] to [target platform(s)]

Original: [brief recap]

[Target platform 1]: [adapted content]
[Target platform 2]: [adapted content]

Note: Draft only — review before publishing.
```

## Maturity ladder

- **Human-led**: content rewritten by hand for each additional platform.
- **Human-assisted**: not the target design — reformatting existing,
  approved content is mechanical enough to automate fully.
- **Fully autonomous** (this skill's tier): one finished piece of content
  is automatically reshaped for every other platform in use.

## Example

**Input:** Original LinkedIn caption about posting consistency. Target —
Instagram.

**Output:**
```
Cross-Platform Adaptation — LinkedIn to Instagram

Original: LinkedIn post explaining that consistency beats posting
frequency for the algorithm.

Instagram: Posting more isn't the fix. Posting consistently is. 📅
We see it constantly — great posts, then silence for weeks. Fix the
schedule first, the content will follow.
#MalaysianSME #ContentStrategy

Note: Draft only — review before publishing.
```
