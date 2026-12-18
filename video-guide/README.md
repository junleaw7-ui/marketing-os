# Marketing OS video guide

A 2 min 24 s guide for shop owners, made with Remotion: real screens of AP Hair
(from the look-only copy), a Windows voice, word-by-word captions, zoom and a
spotlight on the part being talked about, a gliding cursor with click rings,
and a quiet music bed made from plain tones.

Storyboard (approved 18 Dec 2026 before the build): `storyboard/index.html`.

## Make it again

The project is built outside OneDrive (node_modules is large), in
`C:/Users/USER/marketing-os-video`. Copy this folder there, then:

1. `npm install`
2. Start the look-only copy: `PREVIEW=1 PORT=3100 node server.js` (in Marketing OS).
3. Screenshots: `node tools/shots.js`, `node tools/shot-brief.js`, `node tools/shot-post.js`
   (Playwright from gstack's node_modules; 1440x810 at 2x into `public/shots`).
   `shots.js` must keep its page order: the zoom boxes in `src/scenes.js` were
   measured on pages opened in that order.
4. Voice: `powershell -File tools/speak.ps1 -lines src/script.json -out public/voice -voice Zira -rate 1.045`
   (Windows OneCore voice at 1.1 speed; also writes each word's start time).
5. `node tools/timing.js` (scene lengths and caption times into `src/timing.json`).
6. Music: `node tools/music.js` (once).
7. `npm run render`, then raise the sound to -16 LUFS with ffmpeg loudnorm.

Change a line in `src/script.json`, run steps 4-5 and render again: zooms,
clicks and captions are tied to spoken words, so they follow the new timing.
If a screen changes, retake its shot and check its boxes in `src/scenes.js`.
