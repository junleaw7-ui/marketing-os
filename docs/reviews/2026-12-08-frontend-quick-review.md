# Dashboard quick review — 8 Dec 2026

Method: two skills from BadbotAI/BadGoods, `review-frontend-production` (前端审查助手, quick depth, audit only) and `ux-writer`. No code was changed.

## Scope and baseline

- **Source:** `public/` at commit `cb524bf` (index.html, app.js, i18n.js).
- **Evidence:** source reading only. The app was not run, so nothing here was reproduced in a browser. Each finding is based on reading the code.
- **Journey checked:** Home → post start form → **Write my draft** → Posts card (Words → Picture → Check → When) → **Use this** → Outbox **Approve…**. This is the path every owner takes and the only path where anything goes out.
- **Not checked:** Insights tabs, Photos & videos, Canva flow, Inbox, Customers, Library, Apps, onboarding, All tools panel, ios.css and mobile layout, keyboard and screen-reader runs, server-side validation.
- This is a partial review. It does not certify the dashboard as ready to release.

## Strategy card (ux-writer, inferred; please confirm)

- **What the product is:** a marketing assistant for Malaysian SME owners. They use it to turn what they want to say into posts and messages, check them, then post or approve.
- **Users:** shop and service owners, not marketers. They use it a few times a week, often between other jobs, and may use it in BM or Chinese.
- **Voice:** plain and short, like a careful staff member. No hype, and no promises the system can't keep.
- **Word list:**

| Object | Actions | States |
|---|---|---|
| post | write, use this, change, remove | Words, Picture, When, Approve, Scheduled, Out, Results |
| draft | write, rewrite, ask for changes | draft / ready |
| picture | make, check, change | needs check / checked |
| Outbox item | approve, reject, cancel, change time | waiting for your OK, scheduled, sent, failed |

## Main findings (most serious first)

| # | Level | Where | Problem | Fix | How to recheck |
|---|---|---|---|---|---|
| 1 | **P1** | `app.js:6718-6724` Canva poll; `6244-6247` write finish; `6262-6276` editor reload | Unsaved word edits get wiped. Two things redraw the whole Posts list: the Canva 10-second poll, and a finished background write. Each redraw reloads every open words editor from the saved draft. Example: a post's Canva picture is still "making" (this takes minutes) while the owner edits another post's words. Their typing is lost every 10 seconds. Any open "Ask for changes", results or campaign box also closes, and focus is lost. | Before a redraw, skip it while any `.pw-editor` has unsaved changes or focus. Or redraw only the card that changed. Or keep the unsaved text in `state` and put it back after the redraw. | Start a Canva picture on post A. Type in post B's editor for 30 seconds. The text should stay. |
| 2 | **P2** | `app.js:6504-6518` Remove + Undo | A removed post can come back as a "ghost". Remove hides the card and deletes the post after 8 seconds. If anything redraws the list in those 8 seconds (the same triggers as #1), the post shows again. It is then deleted, but there is no further redraw (`card.isConnected` is false), so it stays on screen. Clicking it then fails. | Hold the IDs waiting for deletion in `state` and leave them out when drawing. After the delete, always redraw if the Posts page is open. | Remove a post while a Canva poster is making. After 10 s the post must not be visible. |
| 3 | **P2** | `app.js:3451-3524` Outbox; `i18n.js` | The approve step is not translated. "Approve…", "Reject", "Exactly what will go out", "Yes, send it now", "Yes, schedule it" and "Pause all sending" have no BM or Chinese entries. "This will be sent for real… It can't be undone" is built from parts, so an exact-match phrase list can never translate it. A BM or Chinese owner gets English at the only irreversible step. | Add the phrases. Rewrite the sentences built from parts as whole sentences, one per connector type, so they can be translated. | Switch to BM and open the Outbox with one pending item. No English should show except app names and the preview. |
| 4 | **P2** | `app.js:1030` post start form | Untrue promise. "Only what you type here goes into the post" is false: drafts also use BRAND.md and the Business library, and the partners field even says "Leave blank to use your business library". "The assistant never makes up prices, dates or results" is a guarantee about model output, which CLAUDE.md's no-go list avoids. | "Prices, dates and contacts come only from here or your Business library. Anything missing is left blank for you to fill in." | Read the form text next to what `[NEED: …]` and library facts actually do. |
| 5 | **P2** | `app.js:6172-6174`, `6075`, `6077` | "Tick the box" points to a checkbox with no visible label. It has only a hover tooltip ("Tick when it's posted"), which doesn't show on touch screens. The box can also be ticked on a post with no words yet, which jumps the post to "Out". | Add a visible label "Posted" next to the box. Optionally disable the box until the words are ready. | On a phone-width screen, a first-time owner can find what "the box" is. |
| 6 | **P3** | `app.js:6489` | The toast after picking a date always says "Needs you reminds you on the day". That is wrong for Facebook and Instagram posts when pendpost is linked, where **Schedule…** is the next step. | Use the linked/not-linked branch already in `postWhenStep`. | Pick a date on a linked Instagram post. |
| 7 | **P3** | `app.js:1098`, `6311`, `6335`, `3557` | Form errors show only as toasts, away from the field. There is no `aria-invalid`. Toasts are in a `role="status"` polite region. | Show the message under the field and set `aria-invalid`. Keep the toast only as a fallback. | Submit an empty "What are you promoting?". |

## Copy review (ux-writer)

**Reduce first:** the same promise appears 5 times on the journey: Welcome, the Home intro, the form note, the card's "How it goes out" and the Outbox intro. Keep it once, at the gate where it matters (the Outbox and the card's "How it goes out"). Cut it from the Home intro and the form note.

| Where | Current | Problem | Suggested | Why |
|---|---|---|---|---|
| Posts intro `6212` | Each post goes **Words → Picture → When → Ready** | Uses arrows as words. The names don't match the card: its ladder says Approve / Ready to send, and its steps run Words, Picture, Check, When | Delete. The ladder on each card already shows this | The ladder already shows it on the card |
| Home intro `795` | Pick one and answer a few questions. The post opens on Posts with its words written in your voice. | Tells the owner what's on screen and what the system does | Delete, or "Answer a few questions to get a draft." | The cards already show what to do |
| Plan result toast | Planned 3 tasks for this week. / The plan didn't list any tasks… | Calls posts "tasks" everywhere else on the page they are posts | Planned 3 posts… / The plan has no posts yet… | One name per thing |
| Outbox log header | Event · **Skill** · App | Internal word ("skill"), and raw event codes | Drop the Skill column, or call it "Made with" | Owners never see the word "skill" anywhere else |
| Gate wording | "Waiting for your OK" / "Approve…" / "Ready to send" / "Use this" | Several words for the same yes | Keep CLAUDE.md's rule: **Use this** for a step, **Approve** for what goes out; state is "Waiting for approval" | Same name for the same thing |
| Welcome cards | A business | Filler for any business not hard-coded | Leave the line empty | Says nothing |
| Picture step | Make a photo with Gemini or a design with Canva. | Gemini is a model name; owners don't need it | No picture yet. | The button already says Make the picture |

What already works well: the Outbox preview label ("Exactly what will go out"), the cost of each action written in its confirm button ("Yes, send it now" / "Yes, schedule it", "It can't be undone"), 8 seconds to undo a remove, the `[NEED: …]` fill-in with "left blank instead of guessed", and labels written in the owner's words throughout.

## Fix order

1. #1 edits wiped by redraw (owners lose their work)
2. #3 Outbox translation, and #4 the untrue promise (trust at the gate)
3. #2 ghost card, #5 the Posted box
4. Copy table, #6, #7

## Fixed (same day)

All seven findings and the copy table are fixed except the gate wording. The BM and Chinese text already says "waiting for approval", so renaming the English would only add churn. I tested the changes in headless Edge on a second copy of the server (port 3100) with the IDEX Professional posts, without saving anything. All 12 checks passed:

- Every card shows a visible "Posted" label (3/3), and the arrow intro is gone.
- #1: text typed in a words editor survives a full redraw of the list. Nothing is kept once the text matches the saved words again. The Canva poll also waits while the owner is typing in a field.
- #2: a post waiting to be removed is not drawn again by a redraw, and it comes back on Undo.
- #7: an empty "What are you promoting?" shows "Fill this in first." under the field, with `aria-invalid` and focus on the field. The error goes once the owner types.
- #4: the new form note is shown.
- #3: in Bahasa Melayu the Outbox shows "Jeda semua penghantaran" and "Menunggu kelulusan anda (0)", and none of the checked English strings remain.
- No script errors on any page visited.

Not tested in a browser: the real delete after 8 seconds (it would remove a real post), the Outbox approve confirm with items waiting, and the phone layout.

## Next

- Run the app and reproduce #1 and #2 in a browser, at desktop and phone width.
- Extend this review to Insights, Photos & videos and onboarding, or run the full (逐组件) depth if this is for release sign-off.
- Questions for the owner: should **Posted** be blocked before the words are ready? Is "Waiting for approval" acceptable wording on the post ladder?
