import { QueryClient } from "@tanstack/react-query";
import { createRouter, rootRouteId } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";

import { routeTree } from "@/routeTree.gen";

// Match routes without running loaders or rendering: loaders may need a server or
// network the test run lacks, and jsdom never loads the stylesheets React waits on.
describe("App routing", () => {
  it("matches a page for / instead of falling back to not found", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    const matches = router.matchRoutes("/");

    expect(matches.at(-1)?.routeId).toBe("/");
  });
  it("keeps the interactive sample at /studio, outside marketing",()=>{
    const router=createRouter({routeTree,context:{queryClient:new QueryClient()}});
    expect(router.matchRoutes('/studio').at(-1)?.routeId).toBe('/studio');
    expect(router.routesById['/studio'].options.staticData?.sitemap).toBe(false);
  });
  it("matches /zh home route for Simplified Chinese", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });
    expect(router.matchRoutes("/zh").at(-1)?.routeId).toBe("/zh");
  });
  it("matches independent client detail pages in both languages",()=>{
    const router=createRouter({routeTree,context:{queryClient:new QueryClient()}});
    for(const prefix of ['', '/zh'])expect(router.matchRoutes(prefix+'/agents/claude-code').at(-1)?.routeId).toBe('/{-$locale}/agents/$slug');
  });
});
