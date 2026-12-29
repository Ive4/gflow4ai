import { createContext, useContext, type ReactNode } from "react";

export type ScreenId = "studio" | "queue" | "library" | "characters" | "profiles" | "screens" | "settings" | "guide";

export type SettingsTabId = "general" | "chrome" | "auto" | "api" | "about";

export interface Nav {
  screen: ScreenId;
  /** Shows a screen; for Settings, `tab` opens that tab. */
  go(screen: ScreenId, tab?: SettingsTabId): void;
  /** Opens the live viewer of a running profile (or its card when Chrome is off). */
  viewProfile(profileId: string): void;
  /** Opens the in-app guide at one article. */
  openGuide(slug: string): void;
}

const NavContext = createContext<Nav | null>(null);

export function NavProvider({ value, children }: { value: Nav; children: ReactNode }) {
  return <NavContext.Provider value={value}>{children}</NavContext.Provider>;
}

export function useNav(): Nav {
  const nav = useContext(NavContext);
  if (!nav) throw new Error("useNav outside NavProvider");
  return nav;
}
