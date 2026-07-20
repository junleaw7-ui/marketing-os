---
name: ad-copy-writer
description: Writes paid ad copy (Meta or Google) for Pixel & Co.'s own lead-generation campaigns. Use when the founder needs ad headline/body variants for a paid campaign promoting Pixel & Co.'s services.
---

# Ad Copy Writer

## When to use this skill

Use when the founder is running a paid ad campaign for Pixel & Co.
itself (Meta or Google Ads) and needs headline and body copy variants.
Not for client ad accounts, and not for organic social captions (use
`social-post-generator`).

## Required inputs

- Platform (Meta / Google)
- Service or offer being advertised
- Target audience if narrower than default ICP
- Optional: budget context, specific CTA, landing page destination

## Process

1. Read `BRAND.md` — ad copy is often tempted toward hype; hold the
   line on no-go items (no guaranteed-results claims) especially here.
2. Read the tail of `MEMORY.md` for recent campaign context.
3. Produce 2-3 headline variants and 1-2 body copy variants to allow
   A/B testing, per platform character norms:
   - Google: short headlines (~30 char), concise description lines
   - Meta: slightly longer headline allowed, body can build more context
4. Never state pricing, guarantees, or results not explicitly given in
   the brief.
5. Include one clear CTA per variant.

## Output format

```
Platform: [platform]
Offer: [what's being advertised]

Headline variants:
1. [headline]
2. [headline]
3. [headline]

Body copy variants:
1. [body]
2. [body]

CTA: [button text, e.g. "Learn More" / "Send Message"]
Note: Draft only — review before publishing.
```

## Example

**Input:** Google Ads, promoting Pixel & Co.'s SEO audit service,
targeting retail SME owners in Klang Valley.

**Output:**
```
Platform: Google
Offer: SEO audit service for retail SMEs

Headline variants:
1. SEO Audit for KL Retail SMEs
2. Find Out Why Your Site Isn't Ranking
3. Local SEO Help for Malaysian Retailers

Body copy variants:
1. A clear, no-jargon audit of what's holding your site back — built
   for Malaysian retail SMEs.
2. We check the 3 most common issues costing SMEs search traffic, and
   tell you exactly what to fix first.

CTA: Learn More
Note: Draft only — review before publishing.
```
