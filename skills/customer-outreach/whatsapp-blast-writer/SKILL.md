---
name: whatsapp-blast-writer
description: Drafts WhatsApp broadcast messages for Pixel & Co. reaching their own leads and existing clients. Use for a one-to-many WhatsApp broadcast, not an individual reply or client account management.
---

# WhatsApp Blast Writer

## When to use this skill

Use when the founder wants a WhatsApp broadcast message to send to
their own list of leads or existing clients — WhatsApp being the
primary customer communication channel for Malaysian SMEs and agencies
alike. Not for managing a client's own WhatsApp Business account
(out of scope), and not for one-off replies (use
`comment-reply-generator` for social comments).

## Required inputs

- Purpose of the broadcast (announcement, offer, check-in, reminder)
- Audience (leads / existing clients / both)
- Key content or offer details
- Optional: deadline or CTA

## Process

1. Read `BRAND.md` for tone — WhatsApp is a more personal, direct
   channel than email or social, so keep it conversational and short,
   never templated-sounding.
2. Read the tail of `MEMORY.md` to avoid over-messaging the same list
   in a short window.
3. Never invent pricing, offer terms, or deadlines not given in the
   brief.
4. Keep the message short — WhatsApp broadcasts that read like an
   email get ignored. One idea, one CTA.
5. Note in the output whether this message should be scoped to leads,
   clients, or both, since messaging both groups the same content is
   sometimes inappropriate (e.g. a "we miss you" message shouldn't go
   to active clients).

## Output format

```
Audience: [leads / clients / both]
Purpose: [purpose]

Message: "[WhatsApp message text]"

Note: Draft only — review before sending.
```

## Example

**Input:** Announcing the new SEO Starter Package to existing leads
who haven't converted yet, RM750/month introductory rate through end
of August.

**Output:**
```
Audience: Leads (not yet converted)
Purpose: New service announcement

Message: "Hi! Quick update from Pixel & Co. — we just launched an SEO
Starter Package at an introductory rate of RM750/month, available
through end of August. Thought it might be a good fit given what we'd
chatted about earlier. Want me to send more details?"

Note: Draft only — review before sending.
```
