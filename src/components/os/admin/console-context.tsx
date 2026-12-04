"use client";

import { createContext, useContext } from "react";

import type { AdminProjectRow } from "./shared";

export type { AdminProjectRow };
export { apiJson, toProjectRow } from "./shared";

export type ConsoleCtx = {
  /** Title-bar search query, reset on every section change. */
  q: string;
  flash: (message: string, tone?: "ok" | "error") => void;
  openEdit: (project: AdminProjectRow) => void;
  openImport: () => void;
};

export const ConsoleContext = createContext<ConsoleCtx | null>(null);

export function useConsole(): ConsoleCtx {
  const ctx = useContext(ConsoleContext);
  if (!ctx) throw new Error("useConsole must be used inside <AdminConsole>");
  return ctx;
}
