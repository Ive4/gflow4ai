import a0 from "../assets/avatars/a0.webp";
import a1 from "../assets/avatars/a1.webp";
import a2 from "../assets/avatars/a2.webp";
import a3 from "../assets/avatars/a3.webp";
import a4 from "../assets/avatars/a4.webp";
import a5 from "../assets/avatars/a5.webp";
import a6 from "../assets/avatars/a6.webp";
import a7 from "../assets/avatars/a7.webp";
import type { Tone } from "../domain/profile";
import { cx, TONE } from "./primitives";

export const AVATARS = [
  { src: a0, name: "Bảng clap", tint: "var(--avatar-tint-0)" },
  { src: a1, name: "Máy quay", tint: "var(--avatar-tint-1)" },
  { src: a2, name: "Ánh sao", tint: "var(--avatar-tint-2)" },
  { src: a3, name: "Cuộn phim", tint: "var(--avatar-tint-3)" },
  { src: a4, name: "Trăng", tint: "var(--avatar-tint-4)" },
  { src: a5, name: "Nút phát", tint: "var(--avatar-tint-5)" },
  { src: a6, name: "Vé xem phim", tint: "var(--avatar-tint-6)" },
  { src: a7, name: "Mây", tint: "var(--avatar-tint-7)" },
] as const;

export function Avatar({ index, size = 44, tone, pulse, className }: { index: number; size?: number | undefined; tone?: Tone | null | undefined; pulse?: boolean | undefined; className?: string | undefined }) {
  const a = AVATARS[((index % AVATARS.length) + AVATARS.length) % AVATARS.length] ?? AVATARS[0];
  const dot = Math.max(9, Math.round(size * 0.24));
  return (
    <span className={cx("relative inline-flex shrink-0 items-center justify-center rounded-full", className)} style={{ width: size, height: size, background: a.tint }}>
      <img src={a.src} alt="" width={size} height={size} draggable={false} className="pointer-events-none select-none object-contain" style={{ width: size * 0.86, height: size * 0.86 }} />
      {tone && (
        <span
          aria-hidden
          className={cx("absolute bottom-0 right-0 rounded-full ring-2 ring-surface", TONE[tone].dot, pulse && "animate-pulse-dot")}
          style={{ width: dot, height: dot }}
        />
      )}
    </span>
  );
}
