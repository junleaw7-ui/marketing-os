---
name: video-hook-writer
description: Generates 5 hook variants to test for the first 3 seconds of a short-form video, from a single topic. Use when the founder wants options to test before committing to a full script.
---

# Video Hook Writer

## When to use this skill

Use when the founder has a video topic but wants several hook options to
consider before writing (or requesting) a full script. For the full
script itself, use `video-script-writer`.

## Required inputs

- Topic

## Process

1. Read `BRAND.md` for voice/tone — hooks should be attention-grabbing but
   honest, never misleading clickbait that misrepresents what follows.
2. Read the tail of `MEMORY.md` to avoid repeating a hook style used very
   recently.
3. Generate exactly 5 distinct hook variants for the same topic, varying
   the approach (e.g. a question, a bold claim, a relatable scenario, a
   contrarian statement, a direct statement) rather than 5 minor rewordings
   of the same idea.
4. Each hook must be short enough to land within roughly the first 3
   seconds of a spoken video.
5. Do not include fabricated statistics or claims not grounded in the
   topic as given.

## Output format

```
Video Hooks — [topic]

1. [hook — approach type]
2. [hook — approach type]
3. [hook — approach type]
4. [hook — approach type]
5. [hook — approach type]

Note: Draft only — review before producing.
```

## Example

**Input:** Topic — why SMEs should stop guessing with their marketing
budget.

**Output:**
```
Video Hooks — Why SMEs should stop guessing with their marketing budget

1. (Question) "How much should you actually be spending on marketing?"
2. (Bold claim) "Most SMEs are either overspending or underspending on
   marketing — and don't know which."
3. (Relatable scenario) "You set a marketing budget... by picking a
   number that felt okay. Sound familiar?"
4. (Contrarian) "More marketing budget isn't always the answer."
5. (Direct statement) "Here's how to actually calculate your marketing
   budget — no guessing."

Note: Draft only — review before producing.
```
