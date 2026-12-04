import { MessagesView } from "@/components/os/admin/messages-view";
import { getMessages } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function AdminMessagesPage({ searchParams }: { searchParams: Promise<{ m?: string }> }) {
  const [messages, sp] = await Promise.all([getMessages(), searchParams]);
  return (
    <MessagesView
      initialId={typeof sp.m === "string" ? sp.m : null}
      messages={messages.map((m) => ({
        id: m.id,
        name: m.name,
        email: m.email,
        subject: m.subject,
        message: m.message,
        read: m.read,
        createdAt: m.createdAt.toISOString(),
      }))}
    />
  );
}
