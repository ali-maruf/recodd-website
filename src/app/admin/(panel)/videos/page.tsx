import VideosEditor from "@/components/admin/VideosEditor";
import { getContent } from "@/lib/content";

export const metadata = { title: "Videos" };

export default async function VideosPage() {
  return <VideosEditor initial={await getContent()} />;
}
