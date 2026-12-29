/**
 * Reading Flow's UI from an isolated world. Elements are found by Angular class names, Material icon names and
 * ARIA (docs/build-1.0/poc-flow.md §8) — never by translated text — so the driver works in any UI language.
 * One script, several queries; it only reads the DOM (plus scrolling an option into view).
 */

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
  inView: boolean;
}

export interface Ctl extends Box {
  text: string;
  icons: string[];
  disabled: boolean;
  checked: boolean;
}

export interface Chip extends Ctl {
  img: string | null;
}

export interface ComposerState {
  /** Flow's "Agent" chip is on (generation would go through the agent): the driver turns it off. */
  agent: Ctl | null;
  textbox: Ctl | null;
  text: string;
  /** Characters mentioned in the prompt (`span.mention-chip[data-entity-id]`); `invalid` = Flow marked it. */
  mentions: { id: string; invalid: boolean }[];
  /** Indexes in `chips` Flow marked with its error icon (the model does not accept that ingredient). */
  invalid: number[];
  /** The composer is in "extend" mode (Flow's extend chip is shown). */
  extend: boolean;
  trigger: Ctl | null;
  generate: Ctl | null;
  clear: Ctl | null;
  add: Ctl | null;
  empty: Ctl[];
  chips: Chip[];
}

export interface Field extends Ctl {
  value: string;
}

export interface PageState {
  url: string;
  /** The project (or item) title field in the top bar. */
  title: Field | null;
  lang: string;
  ready: string;
  composer: ComposerState | null;
  newProject: Ctl | null;
  /** Flow's home page (its own prompt box there is never the project composer). */
  home?: boolean;
  /** Home's "Projects" tab (the New project tile is under it since the 12/2026 home). */
  projectsTab?: Ctl | null;
  snack: string | null;
  picker: boolean;
  overlay: boolean;
  /** Google account menu present (signed in). */
  account: boolean;
  /** A Google sign-in link/page is shown. */
  signIn: boolean;
  /** A reCAPTCHA challenge is open. */
  challenge: boolean;
}

export interface Radio extends Ctl {
  group: string;
}

export interface SettingsState {
  radios: Radio[];
  model: Ctl | null;
  /** Image settings since 12/2026: the aspect ratio is a menu (video still has radios). */
  aspect?: Ctl | null;
  cost: number | null;
  duration?: (Ctl & { min: number; max: number; step: number; value: number; seconds: number | null }) | null;
}

export interface MenuItemState extends Ctl {
  label: string;
}

export interface PickerOption extends Box {
  title: string;
  full: string;
  selected: boolean;
  thumb: string | null;
}

export interface PickerState {
  open: boolean;
  /** Project selector of the picker (assets of another project of the same account can be used). */
  project: Field | null;
  upload: Ctl | null;
  add: Ctl | null;
  search: Box | null;
  close: Ctl | null;
  options: PickerOption[];
}

/** A result opened in Flow's edit view (`/project/<id>/edit/<item>`) or a scene (`/project/<id>/scene/<id>`). */
export interface EditViewState {
  url: string;
  /** The header's Download button (opens the size menu: GIF, original, 1080p, 4K). */
  download: Ctl | null;
  /** Any Download button in the header (a scene's "Download scene" exports at once, without a menu). */
  downloadAny: Ctl | null;
}

/** Flow's character page (`/project/<id>/character[/<characterId>]`). */
export interface CharacterPageState {
  url: string;
  characterId: string | null;
  /** "Upload" on the new-character page (not the picker's upload). */
  upload: Ctl | null;
  name: Field | null;
  editName: Ctl | null;
  voiceEmpty: Ctl | null;
  /** Text of the chosen voice card (e.g. "sulafat"), null when none. */
  voice: string | null;
  voiceRemove: Ctl | null;
  personality: Field | null;
  done: Ctl | null;
  /** The portrait is shown (a flow-content image in the page). */
  portrait: boolean;
  /** An upload progress ("34%") is shown. */
  busy: boolean;
}

export interface VoiceItem extends Box {
  title: string;
  selected: boolean;
}

/** Flow's "Choose a voice" dialog on a character page. */
export interface VoiceDialogState {
  open: boolean;
  search: Box | null;
  items: VoiceItem[];
  sample: Field | null;
  performance: Field | null;
  add: Ctl | null;
  close: Ctl | null;
}

/** A scene/video timeline in the edit view. */
export interface TimelineState {
  clips: (Box & { last: boolean; selected: boolean })[];
  /** The "+" after the selected clip (menu: add clip / extend). */
  add: Ctl | null;
}

export interface SourceState { mediaIds: string[]; model: string; }

/** The edit view's version history (12/2026): one tile per version; clicking a tile opens that version. */
export interface HistoryState {
  /** The button that shows/hides the panel (history icon). */
  toggle: Ctl | null;
  tiles: (Box & { selected: boolean })[];
}

export interface DialogState {
  open: boolean;
  text: string;
  buttons: (Ctl & { primary?: boolean })[];
}

export type Query =
  | { kind: "page" }
  | { kind: "edit" }
  | { kind: "settings" }
  | { kind: "menu" }
  | { kind: "picker" }
  | { kind: "option"; title: string }
  | { kind: "tooltip" }
  | { kind: "images" }
  | { kind: "projectOption"; title: string }
  | { kind: "newProject" }
  | { kind: "character" }
  | { kind: "voice" }
  | { kind: "timeline" }
  | { kind: "source" }
  | { kind: "history"; index?: number }
  | { kind: "dialog" }
  | { kind: "focus" };

/** The element that has the keyboard focus: whether it takes text, and its text. */
export interface FocusState {
  editable: boolean;
  value: string;
}

const PROBE = String.raw`(q) => {
  const ICON_FONT = /symbols|material|icons/i;
  const shown = (e) => { if (!e) return false; const r = e.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return false; const s = getComputedStyle(e); return s.visibility !== 'hidden' && s.display !== 'none' && Number(s.opacity) > 0.05; };
  const box = (e) => { const r = e.getBoundingClientRect(); return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2), w: Math.round(r.width), h: Math.round(r.height), inView: r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth }; };
  const icons = (e) => { const out = []; for (const c of e.querySelectorAll('*')) { if (c.children.length) continue; const t = (c.textContent || '').trim(); if (t && /^[a-z0-9_]+$/.test(t) && ICON_FONT.test(getComputedStyle(c).fontFamily)) out.push(t); } return out; };
  const text = (e) => { let t = ' ' + (e.innerText || e.textContent || '').replace(/\s+/g, ' ') + ' '; for (const i of icons(e)) t = t.replace(' ' + i + ' ', ' '); return t.replace(/\s+/g, ' ').trim(); };
  const ctl = (e) => shown(e) ? Object.assign(box(e), { text: text(e).slice(0, 200), icons: icons(e), disabled: !!(e.disabled || e.getAttribute('aria-disabled') === 'true'), checked: e.getAttribute('aria-checked') === 'true' || e.getAttribute('aria-selected') === 'true' }) : null;
  const num = (s) => { const m = /(\d[\d.,]*)/.exec(s || ''); return m ? Number(m[1].replace(/[.,]/g, '')) : null; };
  const overlay = () => document.querySelector('.cdk-overlay-container') || document.body;
  const HOME = 'flow-home-page, .home-page-container';
  const MEDIA_IMG = /^https:\/\/(?:flow-content\.google\/image\/|flow\.google\.com\/asb\/|lh3\.googleusercontent\.com\/asb\/)/;
  const NEW_PROJECT = 'button.projects-grid-new-project-button, button.mdc-fab, button.mat-mdc-fab';
  const composer = () => { const t = [...document.querySelectorAll('div.ProseMirror[role=textbox]')].find((e) => !e.closest(HOME)); if (!t) return null; const up = (sel) => { let p = t; while (p && !p.querySelector(sel)) p = p.parentElement; return p; }; const p = up('.settings-trigger-button') || up('.generate-icon-button'); return p ? { root: p, textbox: t } : null; };
  const field = (e) => { const v = ctl(e); return v ? Object.assign(v, { value: (e.value !== undefined ? e.value : e.textContent) || '' }) : null; };
  switch (q.kind) {
    case 'page': {
      const c = composer();
      const tf = [...document.querySelectorAll('input.editable-text-input')].find(shown);
      const res = { url: location.href, title: tf ? field(tf) : null, lang: document.documentElement.lang || '', ready: document.readyState, composer: null, newProject: null, snack: null, picker: shown(document.querySelector('.sidebar-upload-btn')), overlay: !!overlay().querySelector('.cdk-overlay-pane *'),
        account: !!document.querySelector('a[href^="https://accounts.google.com/SignOutOptions"]'),
        signIn: location.hostname === 'accounts.google.com' || [...document.querySelectorAll('a[href*="accounts.google.com/ServiceLogin"], a[href*="accounts.google.com/v3/signin"], a[href*="accounts.google.com/AccountChooser"]')].some(shown),
        challenge: [...document.querySelectorAll('iframe[src*="/recaptcha/"][src*="bframe"]')].some(shown) };
      if (c) {
        const buttons = [...c.root.querySelectorAll('button')];
        const agent = c.root.querySelector('.agent-mode-chip, flow-agent-mode-switch button[aria-pressed]');
        res.composer = {
          agent: agent && agent.getAttribute('aria-pressed') === 'true' ? ctl(agent) : null,
          textbox: ctl(c.textbox),
          text: (c.textbox.innerText || '').trim().slice(0, 400),
          mentions: [...c.textbox.querySelectorAll('.mention-chip[data-entity-id]')].map((m) => ({ id: m.getAttribute('data-entity-id') || '', invalid: m.classList.contains('mention-chip-invalid') })),
          invalid: [...c.root.querySelectorAll('button.chip-container')].map((b, i) => (b.querySelector('.disabled-error-icon') || (b.closest('flow-ingredient-chip') || b).querySelector('.disabled-error-icon') ? i : -1)).filter((i) => i >= 0),
          extend: !!c.root.querySelector('.extend-mode-chip'),
          trigger: ctl(c.root.querySelector('.settings-trigger-button')),
          generate: ctl(c.root.querySelector('.generate-icon-button')),
          clear: ctl(buttons.find((b) => { const i = icons(b); return i.length === 1 && i[0] === 'close' && !b.classList.contains('extend-mode-chip'); }) || null),
          add: ctl(buttons.find((b) => b.getAttribute('aria-haspopup') === 'true' && icons(b).includes('add')) || null),
          empty: [...c.root.querySelectorAll('button.empty-chip')].map(ctl).filter(Boolean),
          chips: [...c.root.querySelectorAll('button.chip-container')].map((b) => { const v = ctl(b); return v ? Object.assign(v, { img: (b.querySelector('img') || {}).src || null }) : null; }).filter(Boolean),
        };
      }
      const fab = [...document.querySelectorAll(NEW_PROJECT)].find((b) => shown(b) && icons(b).includes('add'));
      res.newProject = ctl(fab || null);
      res.home = !!document.querySelector(HOME);
      res.projectsTab = ctl([...document.querySelectorAll('button.home-tab-pill[role=tab]')].find((b) => icons(b).includes('grid_view')) || null);
      const sn = [...document.querySelectorAll('.mat-mdc-snack-bar-label, .mdc-snackbar__label, mat-snack-bar-container, [role=alert]')].find(shown);
      res.snack = sn ? text(sn).slice(0, 300) : null;
      return res;
    }
    case 'settings': {
      const root = overlay();
      const radios = [...root.querySelectorAll('button[role=radio].mat-button-toggle-button')].map((b) => { const v = ctl(b); return v ? Object.assign(v, { group: b.getAttribute('name') || '' }) : null; }).filter(Boolean);
      const trig = [...root.querySelectorAll('button[aria-haspopup=menu]')].find((b) => !b.classList.contains('aspect-ratio-menu-trigger') && icons(b).includes('arrow_drop_down'));
      const cost = root.querySelector('.credit-cost-link');
      const range = root.querySelector('input[type=range]');
      const duration = range && shown(range.parentElement) ? Object.assign(ctl(range.parentElement), { min: Number(range.min), max: Number(range.max), step: Number(range.step), value: Number(range.value), seconds: (() => { const label = range.parentElement.parentElement.innerText; const m = label.match(/\d+/g); return m ? Number(m[m.length - 1]) : null; /* the number shown, whatever the unit word of the language */ })() }) : null;
      return { radios, model: ctl(trig || null), aspect: ctl(root.querySelector('button.aspect-ratio-menu-trigger')), cost: cost ? num(cost.textContent) : null, duration };
    }
    case 'edit': {
      const dl = [...document.querySelectorAll('button[aria-haspopup=menu]')].filter((b) => icons(b).includes('download') && shown(b));
      const head = dl.find((b) => b.closest('.cta-buttons, .header-right-container, .header-base')) || dl.filter((b) => b.getBoundingClientRect().top < 120)[0] || null;
      const any = [...document.querySelectorAll('button')].filter((b) => shown(b) && b.getBoundingClientRect().top < 120 && icons(b).includes('download'));
      return { url: location.href, download: ctl(head), downloadAny: ctl(any[0] || null) };
    }
    case 'menu':
      return [...overlay().querySelectorAll('[role=menuitem], [role=menuitemradio]')].map((b) => { const v = ctl(b); return v ? Object.assign(v, { label: v.text.replace(/^\p{Extended_Pictographic}\s*/u, '').trim() }) : null; }).filter(Boolean);
    case 'picker': {
      const up = document.querySelector('.sidebar-upload-btn');
      const scope = (up && (up.closest('.cdk-overlay-pane') || up.closest('[role=dialog]'))) || overlay();
      const options = [...scope.querySelectorAll('button.asset-item[role=option]')].filter(shown).map((b) => { const t = b.querySelector('.asset-title'); const img = b.querySelector('img'); return Object.assign(box(b), { title: ((t && t.textContent) || '').trim(), full: text(b), selected: b.getAttribute('aria-selected') === 'true', thumb: (img && img.src) || null }); });
      const search = [...scope.querySelectorAll('input.search-input')].find(shown);
      const close = [...scope.querySelectorAll('button')].find((b) => { const i = icons(b); return i.length === 1 && i[0] === 'close'; });
      const ps = scope.querySelector('mat-select.sidebar-project-selector');
      return { open: shown(up), project: ps ? Object.assign(ctl(ps) || box(ps), { value: text(ps) }) : null, upload: ctl(up), add: ctl(scope.querySelector('.detail-add-to-prompt-btn')), search: search ? box(search) : null, close: ctl(close || null), options };
    }
    case 'newProject': {
      const b = [...document.querySelectorAll(NEW_PROJECT)].find((e) => shown(e) && icons(e).includes('add'));
      if (!b) return null;
      b.scrollIntoView({ block: 'center' });
      return ctl(b);
    }
    case 'projectOption': {
      const o = [...overlay().querySelectorAll('mat-option')].find((e) => text(e) === q.title);
      if (!o) return null;
      o.scrollIntoView({ block: 'center' });
      return box(o);
    }
    case 'character': {
      const m = /\/character\/([0-9a-f-]{36})/.exec(location.pathname);
      const main = document.querySelector('main') || document.body;
      const up = [...main.querySelectorAll('button')].find((b) => shown(b) && !b.classList.contains('sidebar-upload-btn') && icons(b).includes('upload'));
      const name = document.querySelector('input.name-input');
      const nameRow = name && name.parentElement;
      const editName = nameRow ? [...nameRow.parentElement.querySelectorAll('button')].find((b) => icons(b).includes('edit')) : null;
      const card = document.querySelector('button.voice-card-start-btn');
      const head = [...document.querySelectorAll('button')].filter((b) => shown(b) && b.getBoundingClientRect().top < 80 && !icons(b).length && text(b));
      const done = head.find((b) => /tonal/.test(b.className)) || head[head.length - 1] || null;
      const pers = document.querySelector('textarea.personality-textarea');
      return {
        url: location.href,
        characterId: m ? m[1] : null,
        upload: ctl(up || null),
        name: name ? field(name) : null,
        editName: ctl(editName || null),
        voiceEmpty: ctl(document.querySelector('button.voice-selector-empty-btn, button.voice-selector-empty')),
        voice: card ? text(card) : null,
        voiceRemove: ctl(document.querySelector('button.voice-remove-btn')),
        personality: pers ? field(pers) : null,
        done: ctl(done),
        portrait: [...main.querySelectorAll('img')].some((i) => shown(i) && MEDIA_IMG.test(i.src || '')),
        busy: [...main.querySelectorAll('*')].some((e) => !e.children.length && /^\d{1,3}%$/.test((e.textContent || '').trim()) && shown(e)),
      };
    }
    case 'voice': {
      const sample = document.querySelector('textarea.sample-dialogue-input');
      const dlg = (sample && (sample.closest('mat-dialog-container') || sample.closest('.cdk-overlay-pane'))) || null;
      if (!dlg || !shown(sample)) return { open: false, search: null, items: [], sample: null, performance: null, add: null, close: null };
      const search = [...dlg.querySelectorAll('input.search-input')].find(shown);
      const items = [...dlg.querySelectorAll('button.asset-item')].filter(shown).map((b) => { const t = b.querySelector('.asset-title'); const full = text(b); return Object.assign(box(b), { title: ((t && t.textContent) || full.split(' ')[0] || '').trim(), selected: b.classList.contains('asset-item-active') || b.getAttribute('aria-selected') === 'true' }); });
      const perf = dlg.querySelector('textarea.performance-input');
      const close = [...dlg.querySelectorAll('button')].find((b) => { const i = icons(b); return i.length === 1 && i[0] === 'close'; });
      return { open: true, search: search ? box(search) : null, items, sample: field(sample), performance: perf ? field(perf) : null, add: ctl(dlg.querySelector('.detail-add-to-prompt-btn')), close: ctl(close || null) };
    }
    case 'source': {
      // The version Flow has open: its ingredient chips (older UI) or the player's own video (12/2026 edit view);
      // the model from the composer's model chip (a plain label since 12/2026) or a button naming it.
      const idOf = (u) => { const m = (u || '').match(/\/(?:image|video)\/([0-9a-f-]{36})(?:[/?#]|$)/); return m ? m[1] : null; };
      const ids = [...document.querySelectorAll('.chip-image[src]')].map(e => idOf(e.getAttribute('src')));
      for (const v of document.querySelectorAll('video.video-element, video.video-canvas')) if (shown(v)) ids.push(idOf(v.currentSrc || v.getAttribute('src')));
      const model = [...document.querySelectorAll('.model-chip, button')].filter(shown).map(text).find(t => t.includes('Omni 1.2 Flash')) || '';
      return { mediaIds: [...new Set(ids.filter(Boolean))], model };
    }
    case 'history': {
      // Recognised by element names and the history icon only, never by words.
      const tiles = [...document.querySelectorAll('flow-editor-history-step-video flow-tile-container, flow-editor-history-panel flow-tile-container')].filter((e, i, a) => a.indexOf(e) === i);
      if (typeof q.index === 'number' && tiles[q.index]) tiles[q.index].scrollIntoView({ block: 'center' });
      const toggle = [...document.querySelectorAll('header button, flow-editor-header button')].find((b) => shown(b) && icons(b).includes('history'));
      return { toggle: ctl(toggle || null), tiles: tiles.map((t) => Object.assign(box(t), { selected: t.classList.contains('selected') })) };
    }
    case 'timeline': {
      const clips = [...document.querySelectorAll('.timeline-contents .clip')].filter(shown).map((c) => Object.assign(box(c), { last: c.classList.contains('is-last'), selected: c.classList.contains('selected') }));
      const add = [...document.querySelectorAll('.add-clip-button-container button')].find(shown);
      return { clips, add: ctl(add || null) };
    }
    case 'focus': {
      const e = document.activeElement;
      const editable = !!e && (e.tagName === 'INPUT' || e.tagName === 'TEXTAREA' || e.isContentEditable);
      return { editable, value: editable ? (e.isContentEditable ? (e.innerText || '') : (e.value || '')) : '' };
    }
    case 'dialog': {
      const d = [...document.querySelectorAll('mat-dialog-container, [role=alertdialog]')].find(shown);
      if (!d) return { open: false, text: '', buttons: [] };
      // primary: the button Flow styles as the main action (language-free; used to answer its two-button questions).
      const bs = [...d.querySelectorAll('mat-dialog-actions button, .mat-mdc-dialog-actions button, [role=alertdialog] button')].filter(shown);
      return { open: true, text: text(d).slice(0, 500), buttons: (bs.length ? bs : [...d.querySelectorAll('button')]).map((b) => { const c = ctl(b); return c && Object.assign(c, { primary: /primary|filled|unelevated|flat-button/.test(String(b.className)) && !/secondary|tonal|transparent|text-button/.test(String(b.className)) }); }).filter(Boolean) };
    }
    case 'option': {
      const b = [...document.querySelectorAll('button.asset-item[role=option]')].find((e) => (((e.querySelector('.asset-title') || {}).textContent) || '').trim() === q.title);
      if (!b) return null;
      b.scrollIntoView({ block: 'center' });
      const selected = b.getAttribute('aria-selected') === 'true';
      // 12/2026: list rows carry an icon only; the selected row's picture is shown in the detail pane.
      const img = b.querySelector('img') || (selected ? [...document.querySelectorAll('flow-add-menu-detail-pane img')].find(shown) : null);
      return Object.assign(box(b), { title: q.title, full: text(b), selected, thumb: (img && img.src) || null });
    }
    case 'tooltip':
      return num([...document.querySelectorAll('.credit-cost-tooltip')].filter(shown).map((e) => e.textContent || '').join(' '));
    case 'images': {
      const out = {};
      for (const img of document.querySelectorAll('img')) { const m = /^https:\/\/flow-content\.google\/image\/([0-9a-f-]{36})\?/.exec(img.src || ''); if (m) out[m[1]] = img.src; }
      // 12/2026 tiles name their media in data-media-id; the link is a browser-session one (sized for the tile).
      for (const img of document.querySelectorAll('img[data-media-id]')) { const id = img.getAttribute('data-media-id'); if (id && !out[id] && /^https:\/\/(?:flow\.google\.com|lh3\.googleusercontent\.com)\/asb\//.test(img.src || '')) out[id] = img.src; }
      return out;
    }
  }
  return null;
}`;

/**
 * The upscale entry of Flow's download menu: its label starts with the language-free size — `1080p` on Veo
 * videos, `720p` on Omni 360p videos (whose menu has no other 720p entry; Veo's "720p original" is never asked for).
 */
export const menuItemUpscale = (items: readonly MenuItemState[], to: "1080p" | "720p" = "1080p") => items.find((i) => new RegExp(`^${to}(?:\\s|$)`).test(i.label)) ?? null;
export const menuItem1080 = (items: readonly MenuItemState[]) => menuItemUpscale(items, "1080p");

/**
 * Credits a Flow menu entry states next to its label (e.g. "4K · 50 credits", "… 20 tín dụng"); null when it
 * states none — the free 1080p/720p entries observed on 03/11/2026 show no number (AC-UPS-02).
 */
export function menuItemPrice(item: Pick<MenuItemState, "label" | "text">): number | null {
  // Any language: drop the size tokens ("1080p", "4K", "(1K)"), then a number followed by a word is the price.
  const m = /(\d[\d.,]*)\s*\p{L}{2,}/u.exec(`${item.label} ${item.text}`.replace(/\(?\b\d+\s?[pPkK]\b\)?/g, " "));
  if (!m) return null;
  const n = Number(m[1]!.replace(/[.,]/g, ""));
  return Number.isFinite(n) ? n : null;
}

export function probeExpression(q: Query): string {
  return `(${PROBE})(${JSON.stringify(q)})`;
}

/** Entry of the image aspect menu: its label starts with the language-free ratio ("16:9 Widescreen"). */
export const menuItemAspect = (items: readonly MenuItemState[], aspect: string) => items.find((i) => i.label === aspect || i.label.startsWith(`${aspect} `)) ?? null;

/** Radio for an icon name (kind, mode, aspect). */
export const radioByIcon = (s: SettingsState, icon: string) => s.radios.find((r) => r.icons.includes(icon)) ?? null;

/** Radio whose label (icons removed) is exactly `label` — for language-free labels like `720p`, `x2`. */
export const radioByLabel = (s: SettingsState, label: string) => s.radios.find((r) => r.text === label) ?? null;

/** Duration radio: `4s`, `4 giây`, `4 sec` … → the leading number; only labels that are a number plus a unit word. */
export const radioByDuration = (s: SettingsState, sec: number) => s.radios.find((r) => new RegExp(`^${sec}\\s*\\p{L}{0,8}$`, "u").test(r.text)) ?? null;

/** Flow's extend entry of the timeline "+" menu (icon, language-free). */
export const menuItemExtend = (items: readonly MenuItemState[]) => items.find((i) => i.icons.includes("keyboard_double_arrow_right")) ?? null;

/** Text of a voice card names the preset in lower case ("sulafat"); custom voices add a word. */
export const voiceShown = (card: string | null, preset: string) => !!card && card.toLowerCase().split(/\s+/).includes(preset.toLowerCase());

export const ASPECT_ICON: Record<string, string> = {
  "16:9": "crop_16_9",
  "9:16": "crop_9_16",
  "4:3": "crop_landscape",
  "1:1": "crop_square",
  "3:4": "crop_portrait",
};
