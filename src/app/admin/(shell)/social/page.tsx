import { SocialView } from "@/components/os/admin/social-view";
import { getSocialLinks } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function AdminSocialPage() {
  const links = await getSocialLinks();
  return <SocialView links={links.map((l) => ({ id: l.id, platform: l.platform, url: l.url, sortOrder: l.sortOrder }))} />;
}
