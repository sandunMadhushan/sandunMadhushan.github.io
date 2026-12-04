import type { Metadata } from "next";
import { AdminConsole } from "@/components/os/admin/admin-console";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Admin Console",
  robots: { index: false, follow: false },
};

async function counts() {
  try {
    const [projectCount, unreadCount] = await Promise.all([
      prisma.project.count(),
      prisma.message.count({ where: { read: false } }),
    ]);
    return { projectCount, unreadCount };
  } catch {
    return { projectCount: 0, unreadCount: 0 };
  }
}

export default async function AdminShellLayout({ children }: { children: React.ReactNode }) {
  const { projectCount, unreadCount } = await counts();
  return (
    <AdminConsole projectCount={projectCount} unreadCount={unreadCount}>
      {children}
    </AdminConsole>
  );
}
