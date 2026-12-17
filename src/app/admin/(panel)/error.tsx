"use client";

import { useEffect } from "react";
import { Button, PageHeader } from "@/components/admin/ui";

/** Keeps an admin failure inside the admin shell, with a way out. */
export default function AdminError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[REC ODD admin] ", error);
  }, [error]);

  return (
    <div>
      <PageHeader title="Something went wrong" sub="The page failed to load. Your saved content is untouched." />
      <div className="border-2 border-signal-red bg-signal-red/10 p-6">
        <p className="text-sm text-paper/80">
          If this keeps happening, check the server logs and that the data folder is writable.
        </p>
        {error.digest && <p className="mt-2 font-mono text-[10px] text-paper/40">REF {error.digest}</p>}
        <div className="mt-5 flex gap-2">
          <Button tone="primary" onClick={reset}>TRY AGAIN</Button>
          <Button tone="ghost" onClick={() => location.assign("/admin")}>DASHBOARD</Button>
        </div>
      </div>
    </div>
  );
}
