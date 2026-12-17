import MediaLibrary from "@/components/admin/MediaLibrary";
import { listMediaAction } from "@/app/admin/actions";

export const metadata = { title: "Media library" };

export default async function MediaPage() {
  return <MediaLibrary items={await listMediaAction()} />;
}
