import { can, requireUser } from "@/lib/server/auth";
import { listContent, listTeam } from "@/lib/server/queries";
import { ContentBoard } from "@/components/admin/ContentBoard";
import { isoDay } from "@/lib/format";

export default async function ContentPage({ searchParams }: { searchParams: Promise<{ new?: string }> }) {
  const user = await requireUser();
  const [rows, team] = await Promise.all([listContent(), listTeam()]);
  const { new: startNew } = await searchParams;
  const items = rows.map(({ item, owner }) => ({
    id: item.id,
    title: item.title,
    chapter: item.chapter,
    status: item.status,
    publishOn: isoDay(item.publishOn),
    ownerId: item.ownerId,
    ownerName: owner,
    notes: item.notes,
    instagramUrl: item.instagramUrl,
  }));
  return (
    <ContentBoard
      items={items}
      team={team.filter((t) => t.active).map((t) => ({ id: t.id, name: t.name }))}
      canEdit={can(user, "editor")}
      startNew={startNew === "1"}
    />
  );
}
