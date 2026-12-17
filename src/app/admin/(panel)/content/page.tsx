import ContentEditor from "@/components/admin/ContentEditor";
import { getContent, listBackups } from "@/lib/content";

export const metadata = { title: "Site copy" };

export default async function ContentPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const { tab } = await searchParams;
  const [initial, backups] = await Promise.all([getContent(), listBackups()]);
  return <ContentEditor initial={initial} initialTab={tab} backups={backups} />;
}
