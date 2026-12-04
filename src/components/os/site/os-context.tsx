"use client";

import { createContext, useCallback, useContext, useMemo, useRef, useState, type MutableRefObject } from "react";
import type { OsData } from "@/lib/os-data";

export type ShellApi = {
  bounce: (appId: string, times?: number) => void;
  /** Centre of an app's dock icon, for window open/minimise genie effects. */
  dockPoint: (appId: string) => { x: number; y: number };
  openPalette: () => void;
  intro: () => void;
};

/** What the desktop page tells the shell while it is mounted. */
export type DesktopBridge = {
  open: (id: string, toggle?: boolean) => void;
  openApps: string[];
  active: string;
};

/** Desktop state that survives leaving `/` for a full page and coming back. */
export type DesktopMemo = { revealed: boolean; open: Record<string, boolean> | null; focused: string | null; viewerSlug: string | null };

type Ctx = {
  memo: MutableRefObject<DesktopMemo>;
  data: OsData;
  shell: MutableRefObject<ShellApi | null>;
  registerShell: (api: ShellApi | null) => void;
  /** True while the desktop boot screen is on; the shell holds its own intro until it ends. */
  booting: MutableRefObject<boolean>;
  desktop: DesktopBridge | null;
  setDesktop: (d: DesktopBridge | null) => void;
  wallpaper: number;
  setWallpaper: (i: number) => void;
};

const OsContext = createContext<Ctx | null>(null);

export function OsProvider({ data, children }: { data: OsData; children: React.ReactNode }) {
  const shell = useRef<ShellApi | null>(null);
  const booting = useRef(false);
  const memo = useRef<DesktopMemo>({ revealed: false, open: null, focused: null, viewerSlug: null });
  const [desktop, setDesktopState] = useState<DesktopBridge | null>(null);
  const [wallpaper, setWp] = useState(() => {
    if (typeof window === "undefined") return 0;
    try {
      return Number(localStorage.getItem("sm-os-wallpaper") || 0) || 0;
    } catch {
      return 0;
    }
  });

  const registerShell = useCallback((api: ShellApi | null) => {
    shell.current = api;
  }, []);
  const setDesktop = useCallback((d: DesktopBridge | null) => setDesktopState(d), []);
  const setWallpaper = useCallback((i: number) => {
    setWp(i);
    try {
      localStorage.setItem("sm-os-wallpaper", String(i));
    } catch {
      /* private mode */
    }
  }, []);

  const value = useMemo(
    () => ({ memo, data, shell, registerShell, booting, desktop, setDesktop, wallpaper, setWallpaper }),
    [data, registerShell, desktop, setDesktop, wallpaper, setWallpaper],
  );
  return <OsContext.Provider value={value}>{children}</OsContext.Provider>;
}

export function useOs() {
  const ctx = useContext(OsContext);
  if (!ctx) throw new Error("useOs must be used inside <OsProvider>");
  return ctx;
}
