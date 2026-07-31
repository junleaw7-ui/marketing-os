---
name: hook-writing
description: Generates and ranks opening hooks for a piece of content, informed by performance-mining patterns where available. Use before writing a full script or caption, to test angles first.
tier: fully-autonomous
stage: generate
buildsOn: performance-mining
replaces: The blank-page tax on every piece of content — the hook is most of what determines whether it gets read, and the part people spend the least time on.
---

# Hook Writing

## When to use this skill

Use when the founder has a content topic and wants several ranked hook
options before committing to a full script or caption.

## Required inputs

- Topic
- Platform (LinkedIn/Instagram/TikTok/etc.)
- Optional: performance-mining findings on what's worked before

## Process

1. Read `BRAND.md` for voice and the tail of `MEMORY.md` to avoid
   repeating a recently used hook.
2. If performance-mining findings are supplied, weight hook styles toward
   what they show has worked — cite which pattern each hook draws on.
3. Generate 5 distinct hook variants, varying approach (question, bold
   claim, relatable scenario, contrarian, direct statement).
4. Never fabricate a statistic or result inside a hook.
5. Rank the hooks with a one-line reason for the top pick.

## Output format

```
Hook Options — [topic], [platform]

1. [hook] — [approach type]
2. [hook] — [approach type]
...

Top pick: [#] — Reason: [reasoning]

Note: Draft only — review before using.
```

## Maturity ladder

- **Human-led**: whatever first line comes to mind, posted as-is.
- **Human-assisted**: 15-20 ranked hooks generated per idea, per platform,
  from proven patterns — the founder picks, then posts.
- **Fully autonomous** (this skill's tier): every content idea in the
  queue arrives with hook variants already attached, re-ranked as new
  performance data comes in via performance-mining.

## Example

**Input:** Topic — why inconsistent posting hurts SME marketing. Platform
— LinkedIn.

**Output:**
```
Hook Options — Why inconsistent posting hurts SME marketing, LinkedIn

1. "Your content isn't the problem. Your schedule is." — Contrarian
2. "How much does inconsistent posting actually cost you?" — Question
3. "We see this every week: great content, posted twice, then silence
   for a month." — Relatable scenario
4. "Consistency beats perfection. Every time." — Direct statement
5. "Most SME owners think they have a content problem. They have a
   schedule problem." — Bold claim

Top pick: #1 — Reason: contrarian framing creates curiosity without
overpromising, and fits the "confident, not shouting" brand voice.

Note: Draft only — review before using.
```
