# Third-party notices

GFlow4AI is MIT-licensed (see `LICENSE`). It builds on the work below; each keeps its own license. The packaged Windows app also ships `THIRD_PARTY_NOTICES.txt`.

| Component | Used for | License |
| --- | --- | --- |
| Electron | Desktop app shell | MIT |
| React | Interface | MIT |
| TanStack Router / Start | Website | MIT |
| Tailwind CSS | Website styling | MIT |
| Radix UI | Website primitives | MIT |
| lucide-react | Icons | ISC |
| zod | Input validation | MIT |
| proxy-chain | Per-profile proxy forwarder | Apache-2.0 |
| @pilio/gemini-watermark-remover | Optional local logo removal | MIT |
| FDnCNN model (AllenK), ONNX Runtime Web | Used by the logo remover | MIT |
| mediabunny | Used by the logo remover for video | MPL-2.0 |
| Manrope | Font | SIL Open Font License 1.1 (`desktop/src/renderer/fonts/manrope-OFL.txt`) |
| Google Sans Flex | Font | SIL Open Font License 1.1 (`desktop/src/renderer/fonts/OFL.txt`) |
| Lobe Icons | Agent logos on the website | MIT (`public/notices/lobe-icons-LICENSE.txt`) |

`cloudflared` (Apache-2.0) is **not** bundled: when you turn on Remote access the app downloads the official Cloudflare release, pinned to a version and checked against its SHA-256 before every run.

## Trademarks

“Google”, “Google Flow”, “Veo”, “Gemini” and “Chrome” are trademarks of Google LLC. GFlow4AI is independent of Google and is not sponsored or endorsed by it. Names and logos of AI agents and tools shown on the website belong to their owners; no endorsement is implied. Third-party trademarks and logos are not covered by this project's source license.
