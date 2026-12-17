"use client";

import { createContext, useContext } from "react";
import type { Content } from "@/lib/content-types";

const Ctx = createContext<Content | null>(null);

/**
 * Hands the live content (read on the server, per request) to client
 * components. Server components call getContent() directly instead.
 */
export function ContentProvider({ content, children }: { content: Content; children: React.ReactNode }) {
  return <Ctx.Provider value={content}>{children}</Ctx.Provider>;
}

export function useContent(): Content {
  const c = useContext(Ctx);
  if (!c) throw new Error("useContent() must be used inside <ContentProvider>");
  return c;
}
