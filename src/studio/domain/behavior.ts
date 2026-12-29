/**
 * Per-profile behavioral fingerprint: each Chrome profile gets its own deterministic "personality" —
 * typing speed, thinking pauses, click rhythm, mouse movement style — so Google sees distinct users,
 * not one machine driving many accounts identically.
 *
 * The profile is derived from the profile ID (seeded), so the same profile always behaves the same
 * way across sessions. Pure domain logic: no Electron, no Node, no browser imports.
 */

export type BehaviorProfile = {
  /** Characters per second range for prompt typing [min, max]. */
  typingCps: [number, number];
  /** Chance of a "thinking" pause after each word (0–1). */
  thinkingPauseChance: number;
  /** Thinking pause duration range in ms [min, max]. */
  thinkingPauseMs: [number, number];
  /** Click settle time range in ms [min, max] — how long to wait after a click before reading the page. */
  clickSettleMs: [number, number];
  /** Mouse movement speed multiplier (0.5 = slow, 1 = normal, 2 = fast). */
  mouseSpeed: number;
  /** How many intermediate points per 100px of mouse travel (higher = smoother, slower). */
  mouseSmoothness: number;
  /** Chance of a slight overshoot before settling on the click target (0–1). */
  overshootChance: number;
};

/** Deterministic PRNG from a string seed (FNV-1a hash → xorshift32). */
function seededRandom(seed: string): () => number {
  let h = 0x811c9dc5;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  let state = h >>> 0 || 1;
  return () => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return (state >>> 0) / 0xffffffff;
  };
}

/** Generates a deterministic behavior profile from a profile ID. */
export function behaviorFor(profileId: string): BehaviorProfile {
  const rng = seededRandom(`behavior:${profileId}`);
  const pick = (min: number, max: number) => min + rng() * (max - min);

  // Typing speed: 4–14 cps range (slow hunt-and-peck to fast touch typist).
  const cpsLo = pick(4, 7);
  const cpsHi = cpsLo + pick(3, 7);
  return {
    typingCps: [Math.round(cpsLo * 10) / 10, Math.round(cpsHi * 10) / 10],
    thinkingPauseChance: pick(0.02, 0.06),
    thinkingPauseMs: [Math.round(pick(300, 600)), Math.round(pick(800, 2000))],
    clickSettleMs: [Math.round(pick(250, 400)), Math.round(pick(500, 900))],
    mouseSpeed: pick(0.7, 1.4),
    mouseSmoothness: pick(0.8, 1.5),
    overshootChance: pick(0.15, 0.4),
  };
}

/** Default behavior for when no profile ID is available (tests, demo). */
export const DEFAULT_BEHAVIOR: BehaviorProfile = {
  typingCps: [5, 10],
  thinkingPauseChance: 0.04,
  thinkingPauseMs: [400, 1200],
  clickSettleMs: [300, 700],
  mouseSpeed: 1,
  mouseSmoothness: 1,
  overshootChance: 0.25,
};
