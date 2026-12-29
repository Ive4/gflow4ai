# Changelog

Desktop releases of GFlow4AI. Downloads with SHA-256: <https://gflow4ai.andrewbabo.com/download>. The same notes, in English and Vietnamese: <https://gflow4ai.andrewbabo.com/changelog>.

## 0.5.15 — 2026-12-29 · Dependency and security maintenance

- Updated the Windows app dependencies, including Electron 45.8.2, zod 4.6.7 and the logo-removal SDK 1.0.48.
- Windows release self-test: 43/43 passed in 168 seconds, including two real logo-bearing videos and one already-clean video; originals preserved.
- Existing profiles and library locations remain unchanged. This is still an unsigned beta, not a full A–Z certification.

## 0.5.14 — 2026-12-29 · Extend and edit on the new Flow, lighter Chrome

- Flow now extends and edits every video with Omni 1.2 Flash, including Veo videos. Extend works again for Veo and the app shows the right estimate: 4 seconds added for 4 credits (360p source) or 12 credits (720p or Veo source).
- Fixed: an extended video repeated its first part, because Flow now returns the whole extended video.
- After an extend or edit, the app picks the right version in Flow before editing or upscaling the original.
- Chrome closes by itself: 15 seconds after a profile finishes its work, or after 10 unused minutes. Both can be changed in Settings. It reopens when new work arrives.
- After signing in, Done checks the session and leaves Chrome closed, so signing in to many accounts no longer leaves many Chrome windows open.

## 0.5.13 · Works with the new Google Flow (December 2026)

- Google Flow changed its home page, settings panel and download links; images, videos, extend, edit, upscale, input images, ingredients and characters work again.
- New image model Nano Banana 3 and more image aspect ratios read from Flow's new menu.
- New setting, on by default: agree to Flow's image-rights question automatically when an input image is uploaded. Turn it off to answer yourself.
- Flow is recognised by icons and layout, not by words, so accounts whose Flow is not in Vietnamese or English work the same.

## 0.5.12 · Remote API/MCP for cloud agents

- Remote access in Settings → API & agent: a temporary Cloudflare quick link or your own domain, without opening a port on your PC.
- Claude.ai, ChatGPT and other cloud agents sign in with OAuth by pasting a key that allows remote use; disconnect any app at once.
- Remote calls send image data instead of file paths and receive signed download links valid for 1 hour; the activity log marks remote calls with masked IPs.
- New guides: Remote access for cloud agents, Use your own domain with Cloudflare Tunnel, Remote access security.

## 0.5.11 · Update notices

- The app checks the website and offers new versions; you choose Get update or Later. Nothing installs by itself.

## 0.5.10 · Google Omni Flash 1.2 · up to 15-second videos

- New Google model Omni Flash 1.2: pick any length from 3 to 15 seconds at 360p or 720p; the app reads duration and price back from Flow before creating.
- Edit, extend and 720p upscale for Omni 1.2 clips.
- Omni 1.2 in the local REST API and MCP with the same credit limits.
- Optional Gemini logo removal (the original is always kept).

## 0.5.6 · Built-in guide · English interface

- Built-in user guide (Ctrl+8): step-by-step articles that work offline, each with a button that opens the matching screen. The same guide is on the website with real screenshots.
- Full English interface: choose English or Tiếng Việt in Settings › General.
- Safer actions: generating a finished job again asks first because Flow may charge credits; clearing the Queue and discarding character edits ask first too.
- Local MCP accepts at most 10 calls per batch; the call log keeps only safe tool names and marks failed calls.

## 0.5.5 · GFlow4AI identity

- Original GF logo and emerald/coral theme. The executable and data-folder names stay `FlowStudio.exe` and `Flow Studio` so existing profiles keep working.

Earlier versions (0.1–0.5.3, as “Flow Studio”): profiles with a proxy each, the live browser wall, batches, the queue and library, characters and voices, the local REST API and MCP, and Chrome-off waiting. See `desktop/README.md` for when each arrived.
