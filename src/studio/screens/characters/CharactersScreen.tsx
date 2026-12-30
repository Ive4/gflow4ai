import { useStudioText } from "../../ui/Locale";
import { Mic, MoreHorizontal, Plus, RefreshCw, Trash2, UserRound } from "lucide-react";
import { useMemo, useState } from "react";
import type { CharacterView, Snapshot } from "../../api";
import { useAction, useApi } from "../../context";
import { BINDING_LABEL, voiceLabel, type BindingState } from "../../domain/character";
import { readyForJobs } from "../../domain/composer";
import { Avatar } from "../../ui/Avatar";
import { Button, cx, Dialog, Menu } from "../../ui/primitives";
import { CharacterDrawer } from "./CharacterDrawer";

export const BINDING_TONE: Record<BindingState, string> = {
  ready: "bg-ok",
  stale: "bg-warn",
  failed: "bg-bad",
  missing: "bg-idle",
};

export const bindingOf = (c: CharacterView, profileId: string): BindingState => c.bindings[profileId] ?? "missing";

/** 角色与音色 (S07): characters live on this machine; each profile gets its own build when needed. */
export function CharactersScreen({ snap }: { snap: Snapshot }) {
  const t = useStudioText();
  const api = useApi();
  const { busy, run } = useAction();
  const [editing, setEditing] = useState<{ id: string | null } | null>(null);
  const [deleting, setDeleting] = useState<CharacterView | null>(null);
  const [syncing, setSyncing] = useState<CharacterView | null>(null);
  const current = editing?.id ? (snap.characters.find((c) => c.id === editing.id) ?? null) : null;

  return (
    <div className="mx-auto flex w-full max-w-[1320px] flex-col gap-6 px-8 pb-12 pt-10 max-[1100px]:px-5">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[32px] font-semibold leading-tight tracking-tight text-ink">{t("角色与音色", "Characters & voices")}</h1>
          <p className="mt-1 text-sm text-ink-2">{t("保存在本机 · 在执行任务的账号中自动重建，0 积分", "Saved locally · recreated in the account running the job, 0 credits")}</p>
        </div>
        <Button variant="primary" icon={<Plus className="size-4" aria-hidden />} onClick={() => setEditing({ id: null })}>
          {t("新建角色", "New character")}
        </Button>
      </header>

      {snap.characters.length === 0 ? (
        <div className="glass-card flex flex-col items-center gap-3 rounded-panel px-6 py-16 text-center">
          <span className="spark-fill flex size-14 items-center justify-center rounded-full text-on-ink" aria-hidden>
            <UserRound className="size-6" />
          </span>
          <p className="text-base font-semibold text-ink">{t("暂无角色", "No characters yet")}</p>
          <p className="max-w-[460px] text-[13px] text-ink-2">{t("上传一张肖像照并选择音色即可创建角色，随后在工作室中输入 @名称 即可引用。执行任务的配置文件会自动在其 Flow 账号中重建该角色。", "Create a character from a portrait, choose a voice, then type @Name in Studio. The profile running your job recreates the character in its Flow account.")}</p>
          <Button variant="primary" icon={<Plus className="size-4" aria-hidden />} onClick={() => setEditing({ id: null })}>
            {t("创建你的第一个角色", "Create your first character")}
          </Button>
        </div>
      ) : (
        <ul className="grid gap-4 [grid-template-columns:repeat(auto-fill,minmax(250px,1fr))]">
          {snap.characters.map((c) => (
            <li key={c.id}>
              <CharacterCard
                c={c}
                snap={snap}
                selected={editing?.id === c.id}
                onOpen={() => setEditing({ id: c.id })}
                onSync={() => setSyncing(c)}
                onDelete={() => setDeleting(c)}
              />
            </li>
          ))}
        </ul>
      )}

      <CharacterDrawer open={!!editing} character={current} snap={snap} onClose={() => setEditing(null)} onSaved={(c) => setEditing({ id: c.id })} onSync={(c) => setSyncing(c)} onDelete={(c) => setDeleting(c)} />
      <SyncDialog character={syncing} snap={snap} onClose={() => setSyncing(null)} />
      <Dialog
        open={!!deleting}
        onClose={() => setDeleting(null)}
        title={t(`删除角色 ${deleting?.name ?? ""}？`, `Delete character ${deleting?.name ?? ""}?`)}
        width={480}
        footer={
          <>
            <Button variant="ghost" onClick={() => setDeleting(null)} data-autofocus>
              {t("保留", "Keep")}
            </Button>
            <Button
              variant="danger"
              loading={busy === "del"}
              onClick={() =>
                void run("del", async () => {
                  const id = deleting!.id;
                  await api.deleteCharacter(id);
                  setDeleting(null);
                  if (editing?.id === id) setEditing(null);
                }, t("已从本机删除该角色", "Character deleted from your computer"))
              }
            >
              {t("从本机删除", "Delete from computer")}
            </Button>
          </>
        }
      >
        <p className="text-sm leading-relaxed text-ink-2">{t(`角色将从本机移除；包含 @${deleting?.name ?? ""} 的提示词将无法再关联它。各配置文件 Flow 账号中已创建的副本保持不变 — 应用不会删除 Flow 中的任何内容。`, `The character is removed from this computer; prompts with @${deleting?.name ?? ""} can no longer attach it. Copies created in profiles' Flow accounts remain unchanged — nothing is deleted in Flow.`)}</p>
      </Dialog>
    </div>
  );
}

function CharacterCard({ c, snap, selected, onOpen, onSync, onDelete }: { c: CharacterView; snap: Snapshot; selected: boolean; onOpen: () => void; onSync: () => void; onDelete: () => void }) {
  const t = useStudioText();
  const ready = snap.profiles.filter((p) => bindingOf(c, p.id) === "ready");
  const stale = snap.profiles.filter((p) => bindingOf(c, p.id) === "stale").length;
  return (
    <article className={cx("glass-card group flex h-full flex-col gap-3 rounded-panel p-3 transition-shadow", selected && "ring-2 ring-spark-2/60")}>
      <button type="button" onClick={onOpen} className="relative block aspect-[5/4] w-full overflow-hidden rounded-tile bg-canvas-deep" aria-label={t(`编辑角色 ${c.name}`, `Edit character ${c.name}`)}>
        <img src={c.portrait.url} alt="" loading="lazy" className="size-full object-cover transition-transform duration-300 group-hover:scale-[1.02]" />
      </button>
      <div className="flex items-start gap-2 px-1">
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-lg font-semibold tracking-tight text-ink">
            <button type="button" onClick={onOpen} className="max-w-full truncate text-left hover:underline decoration-line-strong underline-offset-4" tabIndex={-1}>
              {c.name}
            </button>
          </h2>
          <span className={cx("mt-1 inline-flex max-w-full items-center gap-1.5 rounded-full px-2.5 py-1 text-[12px] font-medium", c.voice.kind === "custom" ? "bg-spark-2/12 text-ink" : "bg-brand-soft text-brand-ink")}>
            <Mic className="size-3.5 shrink-0" aria-hidden />
            <span className="truncate">{c.voice.kind === "custom" ? t(`自定义音色 · ${c.voice.base}`, `Custom voice · ${c.voice.base}`) : t(`音色：${t(voiceLabel(c.voice))}`, `Voice: ${t(voiceLabel(c.voice))}`)}</span>
          </span>
        </div>
        <Menu
          label={t(`${c.name} 的操作`, `Actions for ${c.name}`)}
          items={[
            { label: t("编辑", "Edit"), icon: <UserRound className="size-3.5" />, onSelect: onOpen },
            { label: t("同步到配置文件…", "Sync to profiles…"), icon: <RefreshCw className="size-3.5" />, onSelect: onSync },
            { label: t("从本机删除", "Delete from computer"), icon: <Trash2 className="size-3.5" />, danger: true, onSelect: onDelete },
          ]}
          trigger={(p) => (
            <button type="button" {...p} aria-label={t(`${c.name} 的操作`, `Actions for ${c.name}`)} title={t("操作", "Actions")} className="inline-flex size-8 items-center justify-center rounded-full text-ink-2 hover:bg-ink/5 hover:text-ink">
              <MoreHorizontal className="size-4" aria-hidden />
            </button>
          )}
        />
      </div>
      <div className="mt-auto flex items-center gap-2 px-1 pb-1">
        <span className="text-[12px] text-ink-2">
          {t(`已在 ${ready.length}/${snap.profiles.length} 个配置文件就绪`, `Available in ${ready.length}/${snap.profiles.length} profiles`)}{stale ? t(` · ${stale} 个需更新`, ` · ${stale} need updating`) : ""}
        </span>
        <span className="flex flex-1 justify-end -space-x-2">
          {ready.slice(0, 4).map((p) => (
            <span key={p.id} className="rounded-full ring-2 ring-surface" title={p.name}>
              <Avatar index={p.avatar} size={26} />
            </span>
          ))}
          {ready.length > 4 && <span className="tabular flex size-[26px] items-center justify-center rounded-full bg-ink/8 text-[11px] font-semibold text-ink-2 ring-2 ring-surface">+{ready.length - 4}</span>}
        </span>
      </div>
    </article>
  );
}

/** "同步到配置文件" (AC-CHR-08): pick profiles; one 0-credit sync job each, within the concurrency limit. */
export function SyncDialog({ character, snap, onClose }: { character: CharacterView | null; snap: Snapshot; onClose: () => void }) {
  const t = useStudioText();
  const api = useApi();
  const { busy, run } = useAction();
  const usable = useMemo(() => snap.profiles.filter((p) => readyForJobs(p).ok), [snap.profiles]);
  // null = not touched yet: every usable profile that does not have this character ready is pre-selected.
  const [picked, setPicked] = useState<Set<string> | null>(null);
  const c = character;
  const need = c ? usable.filter((p) => bindingOf(c, p.id) !== "ready").map((p) => p.id) : [];
  const usableIds = new Set(usable.map((p) => p.id));
  const chosen = new Set([...(picked ?? need)].filter((id) => usableIds.has(id)));
  return (
    <Dialog
      open={!!c}
      onClose={() => {
        setPicked(null);
        onClose();
      }}
      title={t(`将 ${c?.name ?? ""} 同步到配置文件`, `Sync ${c?.name ?? ""} to profiles`)}
      description={t("每个配置文件将运行一个任务，在其素材项目中创建该角色 — 0 积分，不生成图片或视频。", "Each profile runs a job to create the character in its asset project — 0 credits, no images or videos generated.")}
      width={520}
      footer={
        <>
          <Button
            variant="ghost"
            onClick={() => {
              setPicked(null);
              onClose();
            }}
          >
            {t("取消", "Cancel")}
          </Button>
          <Button
            variant="primary"
            disabled={!chosen.size}
            loading={busy === "sync"}
            onClick={() =>
              void run("sync", async () => {
                await api.syncCharacters([c!.id], [...chosen]);
                setPicked(null);
                onClose();
              }, t(`已加入 ${chosen.size} 个同步任务（0 积分）`, `Queued ${chosen.size} sync jobs (0 credits)`))
            }
          >
            {t(`同步到 ${chosen.size} 个配置文件`, `Sync ${chosen.size} profiles`)}
          </Button>
        </>
      }
    >
      {c && (
        <ul className="flex flex-col gap-1">
          {snap.profiles.map((p) => {
            const r = readyForJobs(p);
            const st = bindingOf(c, p.id);
            const on = chosen.has(p.id);
            return (
              <li key={p.id}>
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={on}
                  disabled={!r.ok}
                  onClick={() => {
                    const next = new Set(chosen);
                    if (next.has(p.id)) next.delete(p.id);
                    else next.add(p.id);
                    setPicked(next);
                  }}
                  className={cx("flex w-full items-center gap-3 rounded-[14px] px-2 py-2 text-left disabled:cursor-not-allowed disabled:opacity-50", on ? "bg-surface shadow-sm" : "hover:bg-ink/4")}
                >
                  <span className={cx("flex size-5 shrink-0 items-center justify-center rounded-md border", on ? "border-ink bg-ink text-on-ink" : "border-line-strong bg-surface")} aria-hidden>
                    {on && "✓"}
                  </span>
                  <Avatar index={p.avatar} size={30} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-ink">{p.name}</span>
                    <span className="block truncate text-[12px] text-ink-3">{t(r.label)}</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-[12px] text-ink-2">
                    <span className={cx("size-2 rounded-full", BINDING_TONE[st])} aria-hidden />
                    {t(BINDING_LABEL[st])}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </Dialog>
  );
}
