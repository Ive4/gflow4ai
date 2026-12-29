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
      { title: "GFlow4AI — Flow Studio interactive demo" },
      { name: "description", content: "Bản xem trước giao diện Flow Studio: mỗi hồ sơ Google một Chrome và proxy riêng, xem màn hình nhiều tài khoản cùng lúc." },
      { property: "og:title", content: "Flow Studio — nhiều hồ sơ Google Flow, mỗi hồ sơ một Chrome riêng" },
      { property: "og:description", content: "Bản xem trước app Windows quản lý hồ sơ Google Flow với proxy riêng và màn hình trực tiếp." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

/** Web preview of the desktop UI with an in-memory sample-data API (no Chrome, no network). */
function Index() {
  const [locale,setLocale]=useState<StudioLocale>('vi');
  const [app, setApp] = useState<{ api: StudioApi; App: typeof import("@/studio/StudioApp").StudioApp } | null>(null);
  useEffect(() => {
    let alive = true;
    void Promise.all([import("@/studio/demo/demoApi"), import("@/studio/StudioApp")]).then(([demo, ui]) => {
      // Preview-only opening states (?demo=slow | ?demo=fail) for checking the loading and error screens.
      const params=new URLSearchParams(window.location.search);
      const q = params.get("demo");
      const locale = params.get('lang')==='en'?'en':'vi';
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
