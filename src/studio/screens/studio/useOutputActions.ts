import { useStudioText } from "../../ui/Locale";
import { useCallback, useState } from "react";
import type { JobOutput, JobView } from "../../api";
import { errorMessage, toast, useApi, useSnapshot } from "../../context";
import type { OutputActionId } from "../../domain/composer";
import { useNav } from "../../nav";
import { captureImage, captureLastFrame } from "../../ui/captureFrame";
import { composer } from "./composerStore";

/**
 * What the buttons on a finished output do, the same everywhere (Studio turn, library tile, lightbox):
 * follow-ups go into the Studio box with their source; an upscaled copy is queued right away (0 credit).
 */
export function useOutputActions() {
  const t = useStudioText();
  const api = useApi();
  const snap = useSnapshot();
  const nav = useNav();
  const [busy, setBusy] = useState<string | null>(null);

  const act = useCallback(
    async (id: OutputActionId, job: JobView, output: JobOutput) => {
      const key = `${id}:${output.id}`;
      setBusy(key);
      try {
        switch (id) {
          case "extend":
          case "edit":
            composer.setContext({ kind: id, jobId: job.id, index: output.index, sourcePrompt: job.spec.prompt, model: job.spec.model, resolution: job.spec.resolution, durationSec: job.spec.durationSec, poster: output.poster ?? (output.kind === "image" ? output.url : undefined) });
            nav.go("studio");
            break;
          case "upscale": {
            const up = await api.upscaleOutput(job.id, output.index);
            toast({ tone: "ok", title: up.status === "done" ? t("高清放大成品已在素材库中", "The upscaled output is already in your Library") : t(`已加入 ${up.spec.upscaleTo ?? "1080p"} 高清放大队列（${up.estimate} 积分）`, `Queued ${up.spec.upscaleTo ?? "1080p"} output (${up.estimate} credits)`) });
            break;
          }
          case "useStart": {
            let asset;
            if (output.kind === "image") asset = await api.outputAsAsset(output.id);
            else {
              const shot = output.poster && snap?.env.mode === "demo" ? await captureImage(output.poster) : await captureLastFrame(output.url);
              const base = output.name.replace(/\.[a-z0-9]+$/i, "");
              asset = await api.stageImageData(`${base}-last-frame.png`, shot.data);
            }
            composer.useAsStart({ token: asset.token, name: asset.name, url: asset.url });
            nav.go("studio");
            toast({ tone: "info", title: output.kind === "image" ? t("已将该图片设为首帧", "Image set as the first frame") : t("已截取视频最后一帧作为首帧", "The video's last frame is now your first frame") });
            break;
          }
          case "useIngredient": {
            const asset = await api.outputAsAsset(output.id);
            composer.addIngredient({ token: asset.token, name: asset.name, url: asset.url });
            nav.go("studio");
            break;
          }
          case "download":
            if (api.revealOutput) await api.revealOutput(output.id);
            else toast({ tone: "info", title: t("网页预览版没有本地文件", "The preview has no local file"), body: t("Windows 桌面应用会将所有成品保存到你的素材库文件夹。", "The Windows app saves all results to your Library folder.") });
            break;
          case "openInFlow": {
            const r = await api.openOutputInFlow(output.id);
            if (snap?.env.mode === "demo") toast({ tone: "info", title: t("网页预览版不会打开真实 Chrome", "The preview doesn't open Chrome"), body: t("Windows 桌面应用会在生成此成品的配置文件 Flow 页面中定位并打开它。", "The Windows app opens this item in Flow using the profile that created it.") });
            else nav.viewProfile(r.profileId);
            break;
          }
        }
      } catch (e) {
        toast({ tone: "bad", title: t("操作失败", "Couldn't complete this action"), body: t(errorMessage(e)) }, 6000);
      } finally {
        setBusy((b) => (b === key ? null : b));
      }
    },
    [api, nav, snap?.env.mode, t],
  );

  return { act, busy };
}
