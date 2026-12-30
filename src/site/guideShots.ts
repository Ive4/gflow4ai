import { pick } from '@/studio/guide';
import { shotSpec } from '@/studio/guide/shots';
import { ORIGIN, type Locale } from './content';
import { GUIDE_SHOT_URLS } from './guideShotsManifest';

/**
 * Step screenshots of the website guide: real captures of the shared Studio UI with web sample data,
 * one per catalogued shot and language, blurred for proxies/IPs/emails/keys/paths before upload.
 * The offline app guide does not use them (it opens the live screen instead).
 */
export interface GuideShotImage {
  src: string;
  srcSet: string;
  alt: string;
  width: number;
  height: number;
}

/** Captures are 1440×900 CSS px (16:10). */
const W = 1440;
const H = 900;

export function guideShotImage(id: string, locale: Locale): GuideShotImage | null {
  const urls = GUIDE_SHOT_URLS[`${id}-${locale}`] ?? GUIDE_SHOT_URLS[`${id}-en`];
  const spec = shotSpec(id);
  if (!urls || !spec) return null;
  return { src: urls.w960, srcSet: `${urls.w960} 960w, ${urls.w1600} 1600w`, alt: pick(spec.alt, locale), width: W, height: H };
}

/** Absolute URL of a shot (social previews and structured data need absolute links). */
export function guideShotAbsolute(id: string, locale: Locale): string | undefined {
  const urls = GUIDE_SHOT_URLS[`${id}-${locale}`] ?? GUIDE_SHOT_URLS[`${id}-en`];
  return urls ? ORIGIN + urls.w1600 : undefined;
}

/** Width the article column shows a step picture at, for the browser to pick 960 or 1600. */
export const STEP_SHOT_SIZES = '(max-width: 900px) calc(100vw - 40px), 760px';
