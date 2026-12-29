import { useStudioText } from "../../ui/Locale";
import { ImagePlus, Mic, Play, RefreshCw, Search, Sparkles, Square, Trash2, X } from "lucide-react";
import { useEffect, useId, useMemo, useState } from "react";
import type { AssetView, CharacterView, Snapshot } from "../../api";
import { errorMessage, toast, useApi } from "../../context";
import { BINDING_LABEL, CHAR_NAME_MAX, PERSONALITY_MAX, searchVoices, validateCharacter, VOICE_DESC_MAX, VOICE_SAMPLE_MAX, voiceById, type CharacterField, type VoiceChoice, type VoiceGender } from "../../domain/character";
import { StudioError } from "../../api";
import { Avatar } from "../../ui/Avatar";
import { Button, cx, Field, IconButton, Overlay, Segmented, Spinner, TextArea, TextInput } from "../../ui/primitives";
import { useVoicePreview } from "./useVoicePreview";
import { BINDING_TONE, bindingOf } from "./CharactersScreen";

type VoiceMode = VoiceChoice["kind"];

interface Form {
  name: string;
  personality: string;
  portrait: AssetView | null;
  body: AssetView | null;
  mode: VoiceMode;
  preset: string;
  base: string;
  description: string;
  sample: string;
}

const fromCharacter = (c: CharacterView | null): Form => ({
  name: c?.name ?? "",
  personality: c?.personality ?? "",
  portrait: c?.portrait ?? null,
  body: c?.body ?? null,
  mode: c?.voice.kind ?? "auto",
  preset: c?.voice.kind === "preset" ? c.voice.preset : "Achird",
  base: c?.voice.kind === "custom" ? c.voice.base : "Achird",
  description: c?.voice.kind === "custom" ? c.voice.description : "",
  sample: c?.voice.kind === "custom" ? c.voice.sample : "",
});

/** What saving would change: text, picture tokens and the effective voice (unused voice fields don't count). */
const formKey = (f: Form) => JSON.stringify([f.name.trim(), f.personality.trim(), f.portrait?.token ?? null, f.body?.token ?? null, voiceOf(f)]);

const voiceOf = (f: Form): VoiceChoice => (f.mode === "auto" ? { kind: "auto" } : f.mode === "preset" ? { kind: "preset", preset: f.preset } : { kind: "custom", base: f.base, description: f.description, sample: f.sample });

/** Ngăn kéo sửa nhân vật (S07): name, personality, portrait/body, voice; per-profile build state. */
export function CharacterDrawer({
  open,
  character,
  snap,
  onClose,
  onSaved,
  onSync,
  onDelete,
}: {
  open: boolean;
  character: CharacterView | null;
  snap: Snapshot;
  onClose: () => void;
  onSaved: (c: CharacterView) => void;
  onSync: (c: CharacterView) => void;
  onDelete: (c: CharacterView) => void;
}) {
  const t = useStudioText();
  const api = useApi();
  const [f, setF] = useState<Form>(() => fromCharacter(character));
  const [errors, setErrors] = useState<Partial<Record<CharacterField, string>>>({});
  const [saving, setSaving] = useState(false);
  const [askDiscard, setAskDiscard] = useState(false);
  const [picking, setPicking] = useState<"portrait" | "body" | null>(null);
  const [q, setQ] = useState("");
  const [gender, setGender] = useState<"all" | VoiceGender>("all");
  const ids = { name: useId(), personality: useId(), desc: useId(), sample: useId(), discard: useId() };
  const key = character?.id ?? "new";
  const voice = useVoicePreview();
  const { stop: stopVoice } = voice;
  useEffect(() => {
    if (!open) stopVoice();
  }, [open, stopVoice]);
  useEffect(() => {
    if (!open) return;
    setF(fromCharacter(character));
    setErrors({});
    setQ("");
    setAskDiscard(false);
    // Only when another character is opened, not on every snapshot of the same one.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, open]);

  // The saved voice is listed first so it is visible without scrolling (it does not jump while picking).
  const savedVoice = character?.voice.kind === "preset" ? character.voice.preset : character?.voice.kind === "custom" ? character.voice.base : null;
  const voices = useMemo(() => {
    const list = searchVoices(q).filter((v) => gender === "all" || v.gender === gender);
    const i = list.findIndex((v) => v.id === savedVoice);
    return i > 0 ? [list[i]!, ...list.slice(0, i), ...list.slice(i + 1)] : list;
  }, [q, gender, savedVoice]);
  const set = (patch: Partial<Form>) => {
    setF((cur) => ({ ...cur, ...patch }));
    setErrors((e) => {
      const n = { ...e };
      for (const k of Object.keys(patch)) delete n[(k === "description" ? "voiceDescription" : k === "sample" ? "voiceSample" : k === "preset" || k === "base" || k === "mode" ? "voice" : k) as CharacterField];
      return n;
    });
  };

  const dirty = formKey(f) !== formKey(fromCharacter(character));
  // Esc, the close button and a click outside all come here: unsaved edits are never dropped silently.
  const requestClose = () => (dirty && !saving ? setAskDiscard(true) : onClose());

  const pick = async (slot: "portrait" | "body") => {
    setPicking(slot);
    try {
      const [a] = await api.pickImages({ multiple: false });
      if (a) set(slot === "portrait" ? { portrait: a } : { body: a });
    } catch (e) {
      toast({ tone: "bad", title: t("Chưa chọn được ảnh", "Couldn't select image"), body: t(errorMessage(e)) }, 6000);
    } finally {
      setPicking(null);
    }
  };

  const save = async () => {
    const input = { name: f.name, personality: f.personality, portrait: f.portrait?.token ?? null, body: f.body?.token ?? null, voice: voiceOf(f) };
    const v = validateCharacter(input, snap.characters, character?.id);
    if (!v.ok) {
      setErrors(v.errors);
      return;
    }
    setSaving(true);
    try {
      const saved = await api.saveCharacter(input, character?.id);
      toast({ tone: "ok", title: character ? t(`Đã lưu ${saved.name}`, `Saved ${saved.name}`) : t(`Đã tạo ${saved.name}`, `Created ${saved.name}`), body: character && character.contentHash !== saved.contentHash ? t("Các bản đã dựng trong Flow sẽ được dựng lại khi cần.", "Existing copies in Flow will be recreated when needed.") : t("Chỉ lưu trên máy — chưa gửi gì lên Flow.", "Saved only on your computer — nothing sent to Flow yet.") });
      onSaved(saved);
    } catch (e) {
      if (e instanceof StudioError && e.fields) setErrors(e.fields as Partial<Record<CharacterField, string>>);
      else toast({ tone: "bad", title: t("Chưa lưu được", "Couldn't save"), body: t(errorMessage(e)) }, 6000);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Overlay open={open} onClose={requestClose} label={character ? t(`Sửa nhân vật ${character.name}`, `Edit character ${character.name}`) : t("Nhân vật mới", "New character")} placement="right">
      <div className="flex items-center gap-3 px-6 pb-3 pt-5">
        {f.portrait ? <img src={f.portrait.url} alt="" className="size-12 rounded-tile object-cover" /> : <span className="spark-fill flex size-12 items-center justify-center rounded-tile text-on-ink" aria-hidden><Sparkles className="size-5" /></span>}
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-xl font-semibold tracking-tight text-ink">{character ? character.name : t("Nhân vật mới", "New character")}</h2>
          <p className="text-[13px] text-ink-2">{character ? t("Chỉnh sửa nhân vật", "Edit character") : t("Lưu trên máy, chưa gửi lên Flow", "Saved locally, not sent to Flow yet")}</p>
        </div>
        <IconButton label={t("Đóng (Esc)", "Close (Esc)")} size="sm" variant="quiet" onClick={requestClose}>
          <X className="size-4" />
        </IconButton>
      </div>
      {askDiscard && (
        <div role="alertdialog" aria-labelledby={ids.discard} className="mx-6 mb-3 flex flex-wrap items-center gap-3 rounded-tile border border-warn/30 bg-warn-soft px-4 py-3">
          <div className="min-w-0 flex-1">
            <p id={ids.discard} className="text-sm font-semibold text-warn-ink">{t("Bỏ thay đổi?", "Discard changes?")}</p>
            <p className="text-[13px] text-ink-2">{t("Các thay đổi chưa lưu của nhân vật này sẽ mất.", "Unsaved changes to this character will be lost.")}</p>
          </div>
          <Button size="sm" variant="ghost" onClick={() => setAskDiscard(false)} data-autofocus>
            {t("Tiếp tục sửa", "Keep editing")}
          </Button>
          <Button size="sm" variant="danger" onClick={() => { setAskDiscard(false); onClose(); }}>
            {t("Bỏ thay đổi", "Discard")}
          </Button>
        </div>
      )}

      <div className="scroll-area flex min-h-0 flex-1 flex-col gap-5 px-6 pb-4">
        <Field label={t("Tên", "Name")} htmlFor={ids.name} error={errors.name ? t(errors.name) : undefined} aside={<span className="tabular text-[12px] text-ink-3">{[...f.name].length}/{CHAR_NAME_MAX}</span>} hint={t("Gõ @Tên trong Studio để gắn nhân vật này", "Type @Name in Studio to attach this character")}>
          <TextInput id={ids.name} value={f.name} maxLength={CHAR_NAME_MAX + 10} invalid={!!errors.name} onChange={(e) => set({ name: e.target.value })} placeholder={t("Ví dụ: Bà Tư", "Example: Grandma Tu")} data-autofocus />
        </Field>
        <Field label={t("Tính cách / mô tả", "Personality / description")} htmlFor={ids.personality} error={errors.personality ? t(errors.personality) : undefined} aside={<span className="tabular text-[12px] text-ink-3">{[...f.personality].length}/{PERSONALITY_MAX}</span>}>
          <TextArea id={ids.personality} rows={3} value={f.personality} invalid={!!errors.personality} onChange={(e) => set({ personality: e.target.value })} placeholder={t("Tuổi, nghề, tính tình, cách nói chuyện…", "Age, occupation, personality, speaking style…")} />
        </Field>

        <div className="grid grid-cols-2 gap-4">
          <ImagePick label={t("Chân dung", "Portrait")} required asset={f.portrait} error={errors.portrait ? t(errors.portrait) : undefined} busy={picking === "portrait"} onPick={() => void pick("portrait")} />
          <ImagePick label={t("Toàn thân (tuỳ chọn)", "Full body (optional)")} asset={f.body} error={errors.body ? t(errors.body) : undefined} busy={picking === "body"} onPick={() => void pick("body")} onClear={() => set({ body: null })} />
        </div>

        <section className="flex flex-col gap-3" aria-label={t("Giọng nói", "Voice")}>
          <div className="flex items-center justify-between gap-3">
            <span className="text-[13px] font-semibold text-ink">{t("Giọng nói", "Voice")}</span>
            <Segmented<VoiceMode>
              label={t("Kiểu giọng", "Voice type")}
              size="sm"
              value={f.mode}
              onChange={(mode) => set({ mode })}
              options={[
                { value: "auto", label: t("Flow tự chọn", "Let Flow choose") },
                { value: "preset", label: t("Có sẵn", "Preset") },
                { value: "custom", label: t("Tuỳ chỉnh", "Custom") },
              ]}
            />
          </div>
          {errors.voice && (
            <p className="text-[13px] text-bad-ink" role="alert">
              {t(errors.voice)}
            </p>
          )}
          {f.mode === "auto" && <p className="rounded-tile bg-ink/4 px-3 py-2.5 text-[13px] text-ink-2">{t("Flow chọn giọng theo mô tả nhân vật. Chọn giọng có sẵn để mọi video giữ cùng một giọng.", "Flow chooses a voice based on your character description. Choose a preset to keep the same voice across videos.")}</p>}
          {f.mode !== "auto" && (
            <>
              <div className="flex items-center gap-2">
                <label className="flex h-10 flex-1 items-center gap-2 rounded-field border border-line-strong bg-surface px-3">
                  <Search className="size-4 text-ink-3" aria-hidden />
                  <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("Tìm giọng (tên, trầm, ấm, nữ…)", "Search voices (name, deep, warm, female…)")} aria-label={t("Tìm giọng", "Search voices")} className="h-full min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-ink-3" />
                </label>
                <Segmented<"all" | VoiceGender>
                  label={t("Lọc giọng", "Filter voices")}
                  size="sm"
                  value={gender}
                  onChange={setGender}
                  options={[
                    { value: "all", label: t("Tất cả", "All") },
                    { value: "female", label: t("Nữ", "Female") },
                    { value: "male", label: t("Nam", "Male") },
                  ]}
                />
              </div>
              <div role="radiogroup" aria-label={f.mode === "custom" ? t("Giọng gốc", "Base voice") : t("Giọng có sẵn", "Preset voice")} className="scroll-area -mx-1 flex max-h-64 flex-col gap-0.5 overflow-y-auto px-1">
                {voices.length === 0 && <p className="px-2 py-3 text-[13px] text-ink-3">{t("Không có giọng nào khớp “", "No voices match “")}{q}”.</p>}
                {voices.map((v) => {
                  const on = (f.mode === "preset" ? f.preset : f.base) === v.id;
                  const heard = voice.state?.voiceId === v.id ? voice.state.phase : null;
                  return (
                    <div key={v.id} className={cx("flex items-center gap-1 rounded-[12px] pr-1", on ? "bg-brand-soft" : "hover:bg-ink/4")}>
                    <button
                      type="button"
                      role="radio"
                      aria-checked={on}
                      onClick={() => set(f.mode === "preset" ? { preset: v.id } : { base: v.id })}
                      className="flex min-w-0 flex-1 items-center gap-3 rounded-[12px] px-2.5 py-2 text-left"
                    >
                      <span className={cx("flex size-4 shrink-0 items-center justify-center rounded-full border", on ? "border-brand bg-brand" : "border-line-strong")} aria-hidden>
                        {on && <span className="size-1.5 rounded-full bg-on-ink" />}
                      </span>
                      <Mic className={cx("size-4 shrink-0", on ? "text-brand-ink" : "text-ink-3")} aria-hidden />
                      <span className="min-w-0 flex-1">
                        <span className="text-sm font-medium text-ink">{v.id}</span>
                        <span className="text-[13px] text-ink-2"> — {t(v.vi, v.en)}</span>
                      </span>
                    </button>
                    <IconButton
                      label={heard ? t(`Dừng nghe ${v.id}`, `Stop previewing ${v.id}`) : f.mode === "custom" ? t(`Nghe giọng gốc ${v.id}`, `Preview base voice ${v.id}`) : t(`Nghe thử giọng ${v.id}`, `Preview voice ${v.id}`)}
                      size="sm"
                      variant="quiet"
                      aria-pressed={heard === "playing"}
                      onClick={() => void voice.toggle(v.id)}
                    >
                      {heard === "loading" ? <Spinner className="size-3.5" /> : heard === "playing" ? <Square className="size-3.5 fill-current" aria-hidden /> : <Play className="size-3.5" aria-hidden />}
                    </IconButton>
                    </div>
                  );
                })}
              </div>
              <p className="text-[12px] text-ink-3">
                <Play className="mr-1 inline size-3 align-[-1px]" aria-hidden />
                {t("Nghe thử: 0 credit, không mở Flow — tải mẫu giọng của Flow một lần rồi phát từ máy.", "Voice preview: 0 credits, no Flow browser — downloads the Flow sample once and plays it locally.")}
                {f.mode === "custom" && " Bản nghe là giọng gốc; mô tả và câu thoại mẫu chỉ áp dụng khi Flow tạo giọng."}
              </p>
              {f.mode === "custom" && (
                <div className="flex flex-col gap-3 rounded-tile border border-line bg-surface/60 p-3">
                  <p className="text-[12px] text-ink-2">
                    {t("Giọng tuỳ chỉnh dựa trên", "Custom voice based on")} <strong className="font-semibold text-ink">{voiceById(f.base)?.id ?? f.base}</strong>{t("; app tạo nó trong Flow với tên “Giọng", "; created in Flow with the name “Voice")} {f.name.trim() || "…"}”.
                  </p>
                  <Field label={t("Mô tả giọng", "Voice description")} htmlFor={ids.desc} error={errors.voiceDescription} aside={<span className="tabular text-[12px] text-ink-3">{[...f.description].length}/{VOICE_DESC_MAX}</span>}>
                    <TextArea id={ids.desc} rows={2} value={f.description} invalid={!!errors.voiceDescription} onChange={(e) => set({ description: e.target.value })} placeholder={t("Ví dụ: giọng nữ lớn tuổi, ấm, nói chậm, hơi run", "Example: an older female voice, warm, slow, slightly trembling")} />
                  </Field>
                  <Field label={t("Câu thoại mẫu", "Sample line")} htmlFor={ids.sample} error={errors.voiceSample} aside={<span className="tabular text-[12px] text-ink-3">{[...f.sample].length}/{VOICE_SAMPLE_MAX}</span>}>
                    <TextInput id={ids.sample} value={f.sample} invalid={!!errors.voiceSample} onChange={(e) => set({ sample: e.target.value })} placeholder={t("Trời ơi, coi bộ cũng được đó nghen!", "Oh wow, that looks pretty good!")} />
                  </Field>
                </div>
              )}
            </>
          )}
        </section>

        {character && (
          <section className="flex flex-col gap-2" aria-label={t("Tình trạng trên từng hồ sơ", "Status by profile")}>
            <span className="text-[13px] font-semibold text-ink">{t("Tình trạng trên từng hồ sơ", "Status by profile")}</span>
            <ul className="flex flex-col divide-y divide-line rounded-tile border border-line bg-surface/60">
              {snap.profiles.map((p) => {
                const st = bindingOf(character, p.id);
                return (
                  <li key={p.id} className="flex items-center gap-3 px-3 py-2">
                    <Avatar index={p.avatar} size={24} />
                    <span className="min-w-0 flex-1 truncate text-[13px] text-ink">{p.name}</span>
                    <span className="inline-flex items-center gap-1.5 text-[12px] text-ink-2" title={character.bindingErrors?.[p.id]}>
                      <span className={cx("size-2 rounded-full", BINDING_TONE[st])} aria-hidden />
                      {t(BINDING_LABEL[st])}
                    </span>
                  </li>
                );
              })}
            </ul>
            <p className="text-[12px] text-ink-3">{t("Khi việc có @", "When a job with @")}{character.name} {t("chạy trên hồ sơ “Chưa dựng” hoặc “Cần cập nhật”, app dựng lại trong dự án kho của hồ sơ đó trước (0 credit).", "runs on a profile marked “Not created” or “Needs update”, the character is recreated in that profile's asset project first (0 credits).")}</p>
          </section>
        )}
      </div>

      <div className="flex items-center gap-2 border-t border-line px-6 py-4">
        {character && (
          <IconButton label={t("Xoá nhân vật", "Delete character")} variant="quiet" className="text-bad-ink hover:bg-bad-soft" onClick={() => onDelete(character)}>
            <Trash2 className="size-4" />
          </IconButton>
        )}
        <span className="flex-1" />
        {character && (
          <Button variant="secondary" icon={<RefreshCw className="size-4" aria-hidden />} onClick={() => onSync(character)}>
            {t("Đồng bộ lên hồ sơ", "Sync to profiles")}
          </Button>
        )}
        <Button variant="primary" loading={saving} onClick={() => void save()}>
          {character ? t("Lưu", "Save") : t("Tạo nhân vật", "Create character")}
        </Button>
      </div>
    </Overlay>
  );
}

function ImagePick({ label, asset, required, error, busy, onPick, onClear }: { label: string; asset: AssetView | null; required?: boolean; error?: string | undefined; busy?: boolean; onPick: () => void; onClear?: () => void }) {
  const t = useStudioText();
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-[13px] font-medium text-ink">
        {label}
        {required && <span className="text-bad-ink"> *</span>}
      </span>
      <div className={cx("group relative aspect-[4/3] overflow-hidden rounded-tile border bg-surface/60", error ? "border-bad" : "border-line-strong", !asset && "border-dashed")}>
        {asset ? <img src={asset.url} alt={`${label}: ${asset.name}`} className="size-full object-cover" /> : null}
        <button type="button" onClick={onPick} disabled={busy} aria-label={asset ? t(`Đổi ảnh ${label.toLowerCase()}`, `Change ${label.toLowerCase()} image`) : t(`Chọn ảnh ${label.toLowerCase()}`, `Choose ${label.toLowerCase()} image`)} className={cx("absolute inset-0 flex flex-col items-center justify-center gap-1 text-[12px] font-medium transition-opacity", asset ? "bg-ink/40 text-on-ink opacity-0 group-hover:opacity-100 focus-visible:opacity-100" : "text-ink-2 hover:text-ink")}>
          <ImagePlus className="size-5" aria-hidden />
          {busy ? t("Đang mở…", "Opening…") : asset ? t("Đổi ảnh", "Change image") : t("Chọn ảnh", "Choose image")}
        </button>
        {asset && onClear && (
          <IconButton label={t(`Bỏ ảnh ${label.toLowerCase()}`, `Remove ${label.toLowerCase()} image`)} size="xs" variant="secondary" className="absolute right-1.5 top-1.5" onClick={onClear}>
            <X className="size-3.5" />
          </IconButton>
        )}
      </div>
      {error && (
        <p className="text-[12px] text-bad-ink" role="alert">
          {error}
        </p>
      )}
      {!error && required && <p className="text-[12px] text-ink-3">{t("JPG/PNG/WebP ≤ 20 MB, rõ mặt", "JPG/PNG/WebP ≤ 20 MB, with a clear face")}</p>}
    </div>
  );
}
