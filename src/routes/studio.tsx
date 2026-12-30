import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import type { StudioApi } from "@/studio/api";
import { LogoMark } from "@/studio/ui/Logo";
import type { StudioLocale } from '@/studio/ui/Locale';

export const Route = createFileRoute("/studio")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { name: "robots", content: "noindex, follow" },
      { title: "GFlow4AI — Flow Studio 交互式演示" },
      { name: "description", content: "Flow Studio 界面预览：每个 Google 配置文件独立 Chrome 与代理，同时查看多账号浏览器画面。" },
      { property: "og:title", content: "Flow Studio — 多 Google Flow 配置文件，独立 Chrome 管理" },
      { property: "og:description", content: "Windows 应用预览：独立代理管理多个 Google Flow 配置文件并实时查看浏览器画面。" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

/** Web preview of the desktop UI with an in-memory sample-data API (no Chrome, no network). */
function Index() {
  const [locale,setLocale]=useState<StudioLocale>('zh');
  const [app, setApp] = useState<{ api: StudioApi; App: typeof import("@/studio/StudioApp").StudioApp } | null>(null);
  useEffect(() => {
    let alive = true;
    void Promise.all([import("@/studio/demo/demoApi"), import("@/studio/StudioApp")]).then(([demo, ui]) => {
      // Preview-only opening states (?demo=slow | ?demo=fail) for checking the loading and error screens.
      const params=new URLSearchParams(window.location.search);
      const q = params.get("demo");
      const locale = params.get('lang')==='en'?'en':'zh';
      setLocale(locale);
      const firstLoad = q === "slow" || q === "fail" ? q : "ok";
      const api=demo.createDemoApi({ locale, firstLoad, ...(q === "history" ? { history: 450 } : {}) });
      if(q==='capture'){
        const get=api.getSnapshot.bind(api);
        let original:ReturnType<StudioApi['getSnapshot']>=null;
        let localized:ReturnType<StudioApi['getSnapshot']>=null;
        api.getSnapshot=()=>{const snap=get();if(snap!==original){original=snap;localized=snap?{...snap,profiles:[],jobs:[],jobsMore:false,characters:[]}:null}return localized};
      }
      if (alive) setApp({ api, App: ui.StudioApp });
    });
    return () => {
      alive = false;
    };
  }, []);

  if (!app) {
    return (
      <div className="studio-root relative flex h-screen w-full items-center justify-center overflow-hidden">
        <div className="studio-canvas-glow" aria-hidden />
        <div className="relative animate-breathe">
          <LogoMark size={48} />
        </div>
      </div>
    );
  }
  return <app.App api={app.api} locale={locale} />;
}
