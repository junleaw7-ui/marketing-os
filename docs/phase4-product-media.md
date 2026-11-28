# Phase 4 (planned): product photos and videos from the owner's own photo

Status: **researched 28 Nov 2026, not built.** The owner asked for a
separate image model: upload a real product photo, get posting images
and short videos.

## Rule that shapes the choice

The product must stay the real product. Image Generation already forbids
AI-made product photos, because a changed label, colour or shape would
mislead customers. So the pipeline cuts the real product out and only
changes what's around it, then animates the result. It never redraws the
product from a text prompt.

## Recommended open models

| Step | Model | Licence | Hardware (from the repo) | Why |
|------|-------|---------|--------------------------|-----|
| Cut out the product | **BiRefNet** (ZhengPeng7/BiRefNet) | MIT | about 3.5–5.5 GB GPU memory at 1024×1024 (figures differ in the README) | Clean edges; keeps product pixels unchanged. Avoid BRIA RMBG-1.4/2.0 (rembg's default): non-commercial weights. |
| New scene around the product | **Qwen-Image-Edit-2511** (QwenLM/Qwen-Image) | Apache-2.0 | 20B model; a 4 GB VRAM mode exists through DiffSynth-Studio offloading (slow) | Instruction editing with consistency across images; diffusers and native ComfyUI support. FLUX.1 Kontext [dev] is the main alternative but its weights are non-commercial. |
| Relight to match the scene (optional) | **IC-Light** (lllyasviel/IC-Light) | Apache-2.0 | not stated | Makes a cut-out product look lit by its new background. Use BiRefNet, not its bundled RMBG-1.4 (non-commercial). |
| Photo to short video | **Wan 2.2 TI2V-5B** (Wan-Video/Wan2.2) | Apache-2.0 | at least 24 GB VRAM (e.g. RTX 4090), 720p, 24 fps | The only size that fits a consumer GPU; diffusers and ComfyUI. The 14B image-to-video model needs 80 GB. |

Not chosen: **LTX-Video**. Its code is Apache-2.0 but the current weights
use the LTX-2 Community License, and the repo says it is no longer under
active development (successor: Lightricks/LTX-2). **HunyuanVideo**: its
licence excludes some regions.

## Where it would run

This laptop is unlikely to have a 24 GB GPU. Options, to decide before
building:

1. A hosted inference service that runs these same open models per
   request (pay per image or video, API key in \`.env\`).
2. A rented GPU running ComfyUI with these models, called by the server.
3. A local GPU, if one is available.

Whichever it is, the server (never the model) calls it, uploads stay in
the business's own folder, and results are drafts the owner reviews
before using them, like every other output.

## Sources

- https://github.com/ZhengPeng7/BiRefNet
- https://github.com/QwenLM/Qwen-Image
- https://github.com/lllyasviel/IC-Light
- https://github.com/Wan-Video/Wan2.2
- https://github.com/Lightricks/LTX-Video
- https://github.com/danielgatis/rembg
