# Owner session script (Studies B and D, RQ2 survey)

About 65 minutes, one participant at a time, on the researcher's laptop
with the dashboard running at http://127.0.0.1:3000.

Who takes part: someone who does the marketing for a real Malaysian small
business without a proper marketing team: the owner, or a worker who helps
them. Record which (owner / worker) and how many people share the marketing
work.

## Before the session (researcher)

- [ ] Dashboard started clean, so Study B's two drafts are fair (PowerShell:
      `$env:CLEAN_RUNS='1'; npm start`); `npm run validate` passes; no
      connected apps switched on for any business
- [ ] `node scripts/eval-sessions.js --new P1` (next free code): blank sheets
      in `evaluation/results/sessions/P1/` to fill in during or right after
      the session (about, survey, SUS, tasks, drafts, open answers)
- [ ] Signed in as the owner before the participant sits down; they use
      this account and do not sign up. Then open the browser console (F12)
      and run `localStorage.removeItem('businessChosen')` and reload, so the
      Welcome screen shows for Task 1
- [ ] Screen and audio recording only if the participant agrees; otherwise notes only
- [ ] Printed: information sheet, consent form, task survey, SUS form, observation sheet
- [ ] Stopwatch ready
- [ ] Note owner or worker, and how many people share the marketing work

## 1. Welcome and consent (5 min)

Say:

> "Thank you for coming. I'm testing a marketing tool I built for my
> final-year project, not testing you. If something is confusing, that's
> the tool's fault and exactly what I need to find. Please think out loud
> as you go: say what you're looking for and what you expect to happen.
> Everything the tool writes is a draft; nothing gets posted or sent.
> You can stop at any time without giving a reason. Your name and your
> business's name won't appear in my report."

Give the information sheet; collect signed consent.

## 2. Task survey (5 min)

Participant fills in [task-survey.md](task-survey.md).

## 3. Tasks with think-aloud (30 min)

Read each task aloud. Don't help unless they are stuck for 2 minutes. If
you do help, mark the task "assisted". For each task record: completed
yes / assisted / no, time, hesitations, errors, and quotes.

1. **Set up your business.** "Add your own business to the tool. When it
   shows you the brand profile it wrote, change anything that doesn't
   sound like you, then approve it."
   - They start on the Welcome screen (see Before the session). Note
     whether they find Change the wording when something is wrong. Write
     the new business's folder name (`clients/<name>/`) in about.csv: Study
     B needs it.
2. **Plan your week.** "You want to put out 3 posts next week. Get the
   tool to plan them."
   - Note whether they find Plan my week without help (Home when nothing
     is planned, the Posts page, or the menu under Business).
3. **Get a draft.** "Get the tool to write a post you might really use
   this month for your business."
   - Whatever they choose is fine. Note how they started it: New post
     (on Home, on Posts or in the menu), a planned post on Home or Posts,
     or Search. Note whether they follow the post card's
     steps: Words, Picture (or Video), Post.
4. **Ask for a change.** "You want that draft to be shorter (or any change
   you like). Ask the tool to change it, then mark it ready."
   - Note whether they do it on the post card (Ask for changes) or
     elsewhere.
5. **Find a skill.** "Find the part of the tool that writes a WhatsApp
   broadcast to your customers."
   - Any route is fine; note which one (New post → Share some news or
     Promote an offer with WhatsApp, or Search).
6. **Adjust your voice.** "You feel the tool sounds a bit too formal for
   you. Change that for future drafts."

Optional, not scored, for owners with workers: let them sign up on a second
browser, let them in from Settings → Team as a Worker, and ask them to post a
ready post. Note whether they
understand that only the owner changes the ad limits. Keep it out of the
six-task count and SUS.

Skill runs take up to 2 minutes. Say so the first time, and use the
waiting time to ask what they expect to see.

## 4. SUS questionnaire (5 min)

Standard SUS (Brooke, 1996). Give the 10 items exactly as written,
1 = strongly disagree to 5 = strongly agree. "System" means the
marketing tool they just used.

1. I think that I would like to use this system frequently.
2. I found the system unnecessarily complex.
3. I thought the system was easy to use.
4. I think that I would need the support of a technical person to be able to use this system.
5. I found the various functions in this system were well integrated.
6. I thought there was too much inconsistency in this system.
7. I would imagine that most people would learn to use this system very quickly.
8. I found the system very cumbersome to use.
9. I felt very confident using the system.
10. I needed to learn a lot of things before I could get going with this system.

**Scoring:**
- Odd items: score − 1.
- Even items: 5 − score.
- Sum all 10 and multiply by 2.5, giving 0–100.

If a participant prefers Bahasa Malaysia, explain an item verbally, but
keep the English form. Record that you did so; it is a reported
limitation, as no validated BM version is used.

## 5. Open questions (5 min)

1. What was most confusing about using the tool?
2. What would you change to make it easier to use?
3. Which of today's drafts would you actually post, and what would you change first?

## 6. Draft comparison, Study B (10 min)

Before the session, ask the participant for one real brief: a post they
need soon, with its real details (price, date, call to action). Their
business only exists after Task 1, so make the two drafts while they fill
in the SUS form (about 30 seconds):

`node scripts/eval-run.js --owner --participant P1 --business <folder> --skill caption-writing --brief "..."`

It makes one draft with the dashboard (structured) and one with the
baseline prompt. Print or open them as "Draft 1" and "Draft 2" in the order
the script gives (randomised; the order is in `order.csv`, kept out of
sight). Have them edit in a plain text editor, so the final text can be
saved as `draft-1-final.md` and `draft-2-final.md` in the same folder.

Say:

> "Here are two drafts for the post you told me about. Please edit each
> one until you'd be happy to post it. If one is unusable, say so and
> stop."

Record for each draft:
- editing time
- whether they would post it (yes / after edits / no)
- the final edited text, saved as `draft-N-final.md`, for edit distance

Then ask: "Which did you prefer, and why?" Write the times, would post,
preferred draft (1 or 2) and reason in that folder's `session.csv`.

## 7. Close

Thank them. Remind them their business folder will be deleted after the
project is marked. Note the delete date in the results folder.

## After the sessions

`node scripts/eval-sessions.js` scores every session and writes
`evaluation/results/sessions/summary.md`: SUS per person and the mean
against 68, the six tasks (alone, assisted, not done), Study B (edit time
and characters changed for S and B, would post, preferred) and the RQ2
ranking (suitability and acceptance per task, with each skill's tier). An
empty cell stays empty; nothing is filled in by guess.

## Observation sheet columns

`participant, owner or staff, task, completed (yes/assisted/no), seconds, hesitations, errors, route, first menu item, quotes`

- **route**: how they started (New post, a planned post on Home, Posts,
  Search, other).
- **first menu item**: the first item they opened in the left menu for
  that task, or "none" if they stayed on the page.

## Data handling

- Results go in `evaluation/results/` (gitignored).
- The participant's business folder is `clients/<name>/` (gitignored for anything except the two demo businesses).
- Neither is ever committed or uploaded.
