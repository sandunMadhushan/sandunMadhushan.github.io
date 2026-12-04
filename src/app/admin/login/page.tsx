import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminLockScreen } from "@/components/os/admin/lock-screen";

export const metadata: Metadata = {
  title: "Admin Console",
  robots: { index: false, follow: false },
};

export default function AdminLoginPage() {
  return (
    <Suspense fallback={<div className="os-root" />}>
      <AdminLockScreen />
    </Suspense>
  );
}
