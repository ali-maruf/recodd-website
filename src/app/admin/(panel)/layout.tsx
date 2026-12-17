import Sidebar from "@/components/admin/Sidebar";
import { ToastHost } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin";
import { listSubmissions } from "@/lib/submissions";
import { isDataWritable } from "@/lib/storage";
import { backend, hasBlob } from "@/lib/backend";
import { MAX_UPLOAD_BYTES, MAX_UPLOAD_LABEL } from "@/lib/media";

export const dynamic = "force-dynamic";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  const newLeads = (await listSubmissions()).filter((s) => s.status === "new").length;

  return (
    // Upload limit exposed to the client so it can refuse oversize files
    // before sending a single byte.
    <div
      className="lg:flex"
      data-storage={backend()}
      data-blob={hasBlob() ? "on" : "off"}
      data-upload-max={MAX_UPLOAD_BYTES}
      data-upload-max-label={MAX_UPLOAD_LABEL}
    >
      <Sidebar newLeads={newLeads} />
      <div className="min-w-0 flex-1">
        {backend() === "files" && !isDataWritable() && (
          <div className="border-b-2 border-signal-red bg-signal-red px-4 py-2 text-xs font-semibold text-paper md:px-8">
            The data folder is read-only, so nothing can be saved: edits, uploads and new enquiries will all fail.
            Set DATA_DIR to a writable volume and restart. See README → “Hosting the admin”.
          </div>
        )}
        {/* Only a problem when there is no database: with one connected, this
            host stores everything in Redis and Blob instead of on disk. */}
        {backend() === "files" && process.env.VERCEL && (
          <div className="border-b-2 border-signal-red bg-signal-red px-4 py-2 text-xs font-semibold text-paper md:px-8">
            No database connected, so nothing here can be saved — this host has no disk that survives a deploy.
            Add Upstash Redis (and Blob for images) under Storage in your Vercel project, then redeploy.
          </div>
        )}
        {backend() === "cloud" && !hasBlob() && (
          <div className="border-b-2 border-voltage-yellow bg-voltage-yellow px-4 py-2 text-xs font-semibold text-void md:px-8">
            Copy and leads are saving normally. Image uploads need Blob — add it under Storage in your Vercel
            project and redeploy. Reels can use YouTube links in the meantime.
          </div>
        )}
        <main className="mx-auto max-w-6xl px-4 py-8 md:px-8 md:py-10">{children}</main>
      </div>
      <ToastHost />
    </div>
  );
}
