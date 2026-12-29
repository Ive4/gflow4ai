import { createFileRoute } from '@tanstack/react-router';
import { downloads } from '@/site/Download';

/** Update manifest the desktop app reads to offer new versions (from the same download registry as /download). */
const SITE = 'https://gflow4ai.andrewbabo.com';
const abs = (u: string) => new URL(u, SITE).href;

export const Route = createFileRoute('/update.json')({
  staticData: { sitemap: false },
  server: {
    handlers: {
      GET: () =>
        new Response(
          JSON.stringify({ version: downloads.version, date: downloads.date, page: `${SITE}/download`, setup: { url: abs(downloads.setup.url), sha256: downloads.setup.sha256, bytes: downloads.setup.bytes } }),
          { headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'public, max-age=600' } },
        ),
    },
  },
});
