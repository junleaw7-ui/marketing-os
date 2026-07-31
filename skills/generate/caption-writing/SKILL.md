---
name: caption-writing
description: Writes a platform-native caption from a chosen hook or topic. Use for a standalone post caption, distinct from a full video script.
tier: fully-autonomous
stage: generate
buildsOn: hook-writing
replaces: Writing every caption from scratch instead of starting from a hook that's already been tested for the platform.
---

# Caption Writing

## When to use this skill

Use when a caption is needed for a single social post, starting from a
chosen hook or topic.

## Required inputs

- Platform (LinkedIn/Instagram/Facebook)
- Topic or chosen hook
- Optional: a specific CTA or offer to include

## Process

1. Read `BRAND.md` and the tail of `MEMORY.md` before drafting.
2. Match platform norms: LinkedIn professional but warm, Instagram
   shorter and visual-first, Facebook conversational.
3. Never invent engagement numbers, client results, or claims not
   provided in the brief.
4. Include hashtags appropriate to platform norms.

## Output format

```
Platform: [platform]
Caption: [caption text]
Hashtags: [if applicable]
Note: Draft only — review before publishing.
```

## Maturity ladder

- **Human-led**: caption written from scratch for every post.
- **Human-assisted**: a caption draft is generated for light editing
  before posting.
- **Fully autonomous** (this skill's tier): a platform-ready caption is
  produced directly from a chosen hook or topic, on brand by default.

## Example

**Input:** Platform — Instagram. Hook — "Your content isn't the problem.
Your schedule is."

**Output:**
```
Platform: Instagram
Caption: Your content isn't the problem. Your schedule is. 📅

We see it all the time — great posts, then radio silence for weeks. The
algorithm doesn't just reward good content, it rewards showing up
consistently.

Fix the schedule first. The content will follow.
Hashtags: #MalaysianSME #ContentStrategy #SocialMediaTips
Note: Draft only — review before publishing.
```
