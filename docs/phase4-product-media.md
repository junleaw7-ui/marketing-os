# Phase 4: product photos and videos from the owner's own photo

Status: **built 29 Nov 2026** (Create → Photos & videos, `media.js`,
`npm run test:media`). Researched 28 Nov with self-hosted open models;
on 29 Nov the user chose hosted APIs instead: **Gemini** for photos and
**Higgsfield** for video.

## Rule that shapes the design

The product must stay the real product. Image Generation already forbids
AI-made product photos, because a changed label, colour or shape would
mislead customers. So the owner always starts from a real photo, the
prompt asks for the product to stay exactly the same and only the scene
to change, and **the owner checks every result side by side with the
real photo** before it can be posted or animated.

## What was compared before building

| Project | Licence | What we took |
|---|---|---|
| triggerdotdev/examples, `product-image-generator` | Apache-2.0 | Upload a product photo, pass it as the reference image with style presets, add a "keep the product identical, only change background, lighting and angle" instruction to every prompt, copy results to our own storage. Its gaps we fixed: it never checks the result against the product, ignores safety blocks, and marks a batch "completed" even when a child fails. |
| fmind/combo-banana | MIT | Upload once, then run several edits from it (our "Use this" on a checked AI photo). Its code was not reused. |
| geopopos/higgsfield_ai_mcp | MIT | Higgsfield status values (queued, in_progress, completed, failed, nsfw), polling, not charged on failure. We did not give the model an MCP tool: the server calls Higgsfield on the owner's click, like pendpost scheduling. |
| Google Gemini docs | | `generateContent` with the photo as `inlineData`, `responseModalities` and `imageConfig.aspectRatio`; editing template "Using the provided image of [subject] ... keep everything else exactly the same"; `finishReason` (`IMAGE_SAFETY`, `NO_IMAGE` ...) and `promptFeedback.blockReason` for blocks. |
| Higgsfield docs | | Presigned upload (`/files/generate-upload-url`, then PUT without our key), submit to the model endpoint, poll `status_url`, download `video.url` (deleted by Higgsfield after 7 days), `/estimate/<model>` for the price, cancel only while queued. |

The 28 Nov self-hosted plan (BiRefNet cut-out, Qwen-Image-Edit-2511,
Wan 2.2 TI2V-5B) would keep product pixels unchanged but needs a 24 GB
GPU. It stays the fallback if hosted output changes products too often.

## How it works

1. **Upload**: JPG, PNG or WebP up to 7 MB, checked by its first bytes,
   saved in `memory/media/` (AP Hair) or `clients/<business>/media/`
   with an index in `media.json`. Gitignored; businesses never see each
   other's files.
2. **New photo** (Gemini, default `gemini-nano-banana-3`, about
   US$0.034 each at 1K): presets Clean shop photo, In a real setting,
   Festive season, Flat lay, Space for text, Describe it yourself; sizes
   1:1, 4:5, 9:16, 16:9; 1 to 4 at a time. The prompt never asks for
   words, prices or logos on the picture.
3. **Video** (Higgsfield **MAGI-2** only, `sand/magi-2/image-to-video`:
   1080p, US$0.08/s with audio included; fields from its API reference:
   `image_url`, `prompt`, `duration` 4-30, `resolution` "1080p",
   `aspect_ratio` 21:9 16:9 4:3 1:1 3:4 9:16, `generate_audio`, `seed`;
   the page offers the shape, default 9:16, and a sound tick box): slow zoom in, turn around it, or still camera
   with gentle movement; 5 s, 10 s, 30 s, 1, 2 or 3 minutes. Both models
   make at most 30 s per request, so longer videos are made in 30-second
   parts: each part's last frame (ffmpeg) is uploaded as the next part's
   start image with "continue smoothly from this frame", and the parts
   are joined into one MP4 (ffmpeg concat, re-encoded if needed). If a
   later part fails or is canceled, the parts already made (and charged)
   are joined and kept. The price (estimate for one part times the
   parts) is shown first. The server polls every 6 seconds, keeps
   polling after a restart, gives up on a part after 30 minutes,
   downloads each part, then deletes the request on Higgsfield. Daily
   limits: 6 videos and 600 seconds of video.
   On 29 Nov 2026 MAGI-2 answered `403 model_unavailable` for this API
   key and was not in the key's `GET /models` catalog (it is marked
   "Higgsfield Exclusive"/"Contact sales"). A zero-cost test the same
   day showed the key and balance work: a Seedance 2.5 request with a
   missing image was queued (then failed, not charged), while MAGI-2 was
   refused in 0.01 s with `model_unavailable` (not in Higgsfield's
   errors doc). So MAGI-2 must be unlocked by Higgsfield sales for the
   account; the page says so in plain words. Chaining parts can let the product drift over
   a long video; the owner's side-by-side check covers the whole video.
4. **Check**: AI results start as "needs check". Only the owner's own
   photos and checked results can be used in the Schedule form or as
   the start of a video.

**Update 30 Nov 2026:** videos now use **MiniMax H3 Highspeed**
(`minimax/h3-highspeed/image-to-video`, in this key's model list) at
**15 seconds only**: one request, 768P, US$0.06/s (Higgsfield's estimate:
US$0.90 for 15 s), `aspect_ratio` "auto" (same as the photo) by default,
no sound field. Fields from its API reference: `prompt` (required, max
7000), `image_url`, `end_image_url`, `duration` 4-15, `resolution`
480P/768P, `aspect_ratio` auto adaptive 21:9 16:9 4:3 1:1 3:4 9:16. MAGI-2
stays in the code, locked by Higgsfield; the part-joining code stays for
longer lengths (`media.videoLengths`).

**Update 29 Nov 2026 (later):** videos now use **Wan 3.0 Prime**
(`alibaba/wan-3.0-prime/image-to-video`) at 15 seconds, 720p, with sound
always on (`generate_audio: true`; the prompt asks for soft background
sound, no talking or lyrics). Fields from its API reference: `prompt`
and `image_url` (required), `end_image_url`, `duration` 2-30,
`resolution` 480p/720p/1080p, `aspect_ratio` 16:9 4:3 1:1 3:4 9:16
adaptive, `generate_audio` (default true), `enable_thinking`, `seed`.
Higgsfield's estimate: US$0.105/s at 720p (US
.58 for 15 s), the same with
or without sound. Chosen after comparing free estimates for every
image-to-video model in the account with sound: PixVerse V6 (US$0.90/15 s)
and Wan 3.0 (US
.13) were cheaper; the user picked Wan 3.0 Prime.

**Update 11 Dec 2026:** videos now use **Kling 4.0**
(`kling-video/v4.0/image-to-video`) at 5 seconds, 720p, about US$0.63.
`scripts/video-compare.js` made one 5-second clip each from the same
picture: Kling 4.0 kept the whole bottle in frame and the brand line,
tagline, name and size correct (270 s); Wan 3.0 Prime (83 s) and Wan 3.0
(323 s) zoomed in until the bottle was cut off and changed letters on
the label. The API has no shape field: the clip follows the photo.

**A person in the clip (11 Dec 2026):** a video may show one person, but
only when the owner's idea asks for one (`asksForPerson` in
`media-prompts.js`); otherwise the rule stays "no people". The photo can't
show them, so the written prompt describes them in full: look, clothes, the
side they come from, where they stop, one small gesture and how they end.
`scripts/video-compare.js --person` made the same idea ("I want my product
to be promote by a smooth hair woman") from the few words and from the
written prompt, both Kling 4.0 at 5 seconds (US$1.26). Each passed 10 of 11
checks: with few words she only strokes her hair; with the written prompt
she presents the product, but her fingertips touch the label's edge and her
face leaves the picture at the end. The ending rule was changed after that
and has not been tried. One clip each, so this is not proof.
Read for this: Kling's image-to-video guide,
https://github.com/Yuyyxz/kling-prompt-engineering (MIT) and
https://github.com/tryvinci/vinci (MIT). No code was copied.

## Safety and cost

- Only the dashboard (same origin, `X-Requested-With: dashboard`) can
  upload, generate, check or delete.
- Keys stay in `.env`: the Higgsfield key is sent only to Higgsfield's
  own host (a `status_url` on any other host is ignored) and never to the
  storage or download URLs.
- Daily limits shared by all businesses (`settings.json` → `media`:
  40 photos, 6 videos). Failed photos don't count.
- Safety blocks and errors come back as plain messages (for example
  "Google's safety filter stopped this picture").
- Every upload, result, check and delete is written to `logs/media.log`.

## Limitations

- Gemini redraws the whole image, so small changes to a label or printed
  text are possible. The owner's check is the safeguard; there is no
  automatic comparison.
- Gemini image models have no free tier; Higgsfield needs a paid balance.
- AI photos carry Google's SynthID watermark; platforms may label them as
  AI-made.

## Sources

- https://aistudio.google.com/docs/image-generation and
  https://aistudio.google.com/api-reference/generate-content
- https://www.philschmid.de/gemini-image-generation-product
- https://docs.higgsfield.ai/docs/concepts/file-uploads.md,
  https://docs.higgsfield.ai/docs/concepts/requests.md,
  https://docs.higgsfield.ai/docs/models/seedance-2/image-to-video.md,
  https://docs.higgsfield.ai/docs/concepts/billing-and-retention.md
- https://github.com/triggerdotdev/examples/tree/main/product-image-generator
- https://github.com/fmind/combo-banana
- https://github.com/geopopos/higgsfield_ai_mcp
- Fallback models: https://github.com/ZhengPeng7/BiRefNet,
  https://github.com/QwenLM/Qwen-Image, https://github.com/Wan-Video/Wan2.2
