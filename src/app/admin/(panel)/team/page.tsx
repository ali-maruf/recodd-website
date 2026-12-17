import TeamEditor from "@/components/admin/TeamEditor";
import { getContent } from "@/lib/content";

export const metadata = { title: "Team" };

export default async function TeamPage() {
  return <TeamEditor initial={await getContent()} />;
}
