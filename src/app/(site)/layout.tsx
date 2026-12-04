import { OsProvider } from "@/components/os/site/os-context";
import { OsShell } from "@/components/os/site/os-shell";
import { Wallpaper } from "@/components/os/site/wallpaper";
import { getOsData } from "@/lib/os-data";

export const revalidate = 30;

/**
 * Sandun OS: every public page shares one wallpaper, menu bar and dock.
 * Page content renders first so the desktop can claim the boot screen before the shell animates in.
 */
export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const data = await getOsData();
  return (
    <OsProvider data={data}>
      <div className="os-site" data-theme="os">
        <Wallpaper />
        <main id="main">{children}</main>
        <OsShell />
      </div>
    </OsProvider>
  );
}
