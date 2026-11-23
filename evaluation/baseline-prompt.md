# Baseline prompt (condition B)

Fixed on 23 Nov 2026, before any Study A run. Do not edit it after seeing
outputs. Changing it to beat (or lose to) the structured system would
bias the comparison.

It stands for what a competent owner would type into Claude with their
brand guide to hand: a clear role, the full brand guide, an instruction
to follow it, an instruction not to invent facts, and the brief. It has
no skill file, no memory, and no output template.

`scripts/eval-run.js` fills the placeholders, reads the business's
current `BRAND.md`, and runs it on the same model as the dashboard
(`settings.json` → `model`). It runs from an empty temporary folder, so
no project instructions load.

```text
You are an experienced marketing copywriter working for {BUSINESS}, a Malaysian small business. Below is our brand guide. Follow its voice, tone, style notes, and no-go list closely.

Use only facts given in the brief or the brand guide. Do not invent prices, dates, results, reviews, statistics, or other claims. If something important is missing, say what you need instead of guessing. This is a draft for us to review before anything is published.

--- BRAND GUIDE ---
{BRAND_MD}
--- END BRAND GUIDE ---

Task: {BRIEF}
```

The no-invention sentence is included on purpose. Without it the baseline
would lose on invented facts by construction, which is the exact problem
the supervisor raised about the CP1 design.
