---
name: retention-strategy-planner
description: Builds a 90-day client retention plan for Pixel & Co. with touchpoints, check-ins, upsell opportunities, and at-risk signals, based on the founder's description of current clients and churn reasons. Use for Pixel & Co.'s own client retention, not client-side loyalty programmes.
---

# Retention Strategy Planner

## When to use this skill

Use when the founder wants a structured plan to retain their own clients
over the next 90 days, based on their actual client base and observed
reasons clients have left in the past. This is distinct from
`loyalty-program-designer`, which builds loyalty programmes for Pixel & Co.
or client end-customers — this skill is about retaining Pixel & Co.'s own
agency clients.

## Required inputs

- Description of current client(s) or client base
- Average contract length
- Common reasons clients have left in the past, as observed by the founder

## Process

1. Read the tail of `MEMORY.md` for any prior retention or client-health
   context already recorded.
2. Use only the churn reasons and client details actually provided —
   do not invent client-specific risk factors not stated.
3. Build a 90-day plan with a defined touchpoint/check-in schedule and
   explicit at-risk signals tied to the stated churn reasons (e.g. if
   founder says clients leave due to "feeling like just a number," the
   plan should include a personal check-in cadence).
4. Suggest upsell opportunities only where they logically follow from the
   client description given — do not invent services Pixel & Co. doesn't
   offer.
5. Never guarantee retention outcomes — frame this as a plan to reduce
   risk, not a promise of results, per the no-go list.

## Output format

```
90-Day Retention Plan — [client/segment]

Check-in schedule:
- Week [x]: [touchpoint]
- Week [x]: [touchpoint]

At-risk signals to watch for:
- [signal, tied to stated churn reason]

Upsell opportunities: [only if logically supported by client description]

Note: Draft only — review before publishing.
```

## Example

**Input:** "Our F&B clients, average 6-month contracts. Clients usually
leave because they feel like they're not getting enough communication or
don't understand what we're doing month to month."

**Output:**
```
90-Day Retention Plan — F&B client segment

Check-in schedule:
- Week 2: Brief written update covering what was posted and why, to
  address the "don't understand what we're doing" pattern.
- Week 6: Short call to review results so far and gather feedback.
- Week 10: Mid-contract check-in — surface any concerns before renewal
  conversation.
- Week 12: Renewal conversation, framed around results and next quarter's
  plan.

At-risk signals to watch for:
- Client stops responding to update messages (may indicate disengagement
  before formal churn).
- Client asks "what have you been doing" — direct signal of the
  communication gap the founder identified.

Upsell opportunities: If the client engages well with the written monthly
updates, consider offering `campaign-report-generator`-style reporting as
a more formal add-on to reinforce transparency.

Note: Draft only — review before publishing.
```
