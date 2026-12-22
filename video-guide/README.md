# Marketing OS video guide

`marketing-os-loop.mp4` (22 Dec 2026, second version): the presentation
film, about 3 minutes 49 seconds, made to play again and again beside the
poster for people walking by. It shows the system as it is today: setting up
a business from its website, Home, New post, Posts grouped by where they are
with three steps, a real caption, the photo picker, AI photos, the Video step
and a real video, Ready to post, the owner's approval of a worker's post,
Ready to send, the brand check, the Calendar, Messages with a real reply,
auto-reply, Customers, Insights, competitors and trends, a competitor ad,
Ideas, Advertise (marked as tried in Test mode only) and Ask AI. It ends on
Make, Check, Post, Learn and the Marketing OS name. No chapter cards, no "how
a job runs" (the poster shows it), the voice at normal speed, captions of one
whole sentence, and no Chinese words on screen: the screens and outputs were
picked so none shows. The film is `src/films/loop` (Loop in
`src/index.jsx`). It is not in git (too large): it sits beside this file on
the computer that made it.

Make it again: retake the screens (`python tools/shots2.py`, look-only copy on
port 3101), speak it with `SPEED=1.0 GAPS=0.85 python tools/speak.py loop`,
then `npx remotion render src/index.jsx Loop out/loop.mp4 --concurrency=2`,
raise the sound to -16 LUFS and compress it. The worker's Ready to post and
Check's answer are stand-in answers in the screenshot browser only.

## The earlier guide (6 minutes)

`marketing-os-guide.mp4`: one guide film of about 6 minutes, for shop owners
and for anyone who wants to see what Marketing OS really makes. It follows one
post from a few typed words to the moment it goes out, and shows the real
output right after the step that makes it (a caption, AI photos, the Ad film,
a week plan, a customer reply, a competitor ad breakdown). Five chapters, with
a bar along the top: Make a post, Check and post, Plan, Customers, Learn.

Made with Remotion: real screens of AP Hair from the look-only copy, a natural
male voice (Kokoro-82M, voice `am_puck`), word-by-word captions, zoom and a
spotlight on the part being talked about, a gliding cursor with click rings,
and a quiet music bed made from plain tones. The Insights numbers on screen
are AP Hair's demo records, and the screen says so.

- `src/Film.jsx` makes a film from a scene list (`makeFilm`), with the
  chapter bar.
- `src/Board.jsx` lays out pictures, videos and text cards on the stage.
- `src/films/guide/scenes.js` is the film: it takes the screen scenes from
  `films/how` and the output boards from `films/sup`, and adds the chapter
  cards and the Ready to post and Ready to send windows.

## Make it again

The project is built outside OneDrive (node_modules is large), in
`C:/Users/USER/marketing-os-video`. Copy this folder there, then:

1. `npm install`
2. Start the look-only copy: `PREVIEW=1 PORT=3101 node server.js` (in Marketing OS).
3. Screenshots: `python tools/shots2.py` (Python Playwright with Chrome; 1440x810
   at 2x into `public/shots`, plus `boxes.json` with where each heading,
   button and card sits: the zoom boxes in the scene files come from it).
   The look-only copy refuses Check, so for the Ready to post shot the script
   answers Check with a stand-in reply; nothing is posted.
   `python tools/shots2.py home inbox` retakes only those.
4. The real outputs (photos, sketches, the three Ad film versions, the
   competitor ad) are copied from Marketing OS's media folder into
   `public/sup` (not in git).
5. Voice: `python tools/speak.py guide` (Kokoro: `pip install kokoro-onnx
   soundfile`, with `kokoro-v1.0.onnx` and `voices-v1.0.bin` in `tts/models`).
   It speaks each phrase, writes `public/voice/guide/<id>.wav` and the start
   time of every word into `src/films/guide/timing.json`.
   `python tools/speak.py guide g15` speaks one scene again.
6. Music: `node tools/music.js` (once).
7. Check the layout: `python tools/guide-starts.py` lists each scene's frames;
   `node tools/stills.mjs Guide <frames>` renders those stills into `out/stills`.
8. `npm run render`, then raise the sound to -16 LUFS with ffmpeg loudnorm
   (48 kHz) and compress for GitHub (under 100 MB).

Change a line in `src/films/guide/script.json`, run step 5 for it and render
again: zooms, clicks and captions are tied to spoken words, so they follow the
new timing. If a screen changes, retake its shot and check its boxes.
