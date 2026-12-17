import type { Metadata } from "next";
import { redirect } from "next/navigation";
import Wordmark from "@/components/Wordmark";
import { isAdmin } from "@/lib/admin";
import { adminConfigured } from "@/lib/auth";
import LoginForm from "./LoginForm";

export const metadata: Metadata = { title: "Sign in" };
export const dynamic = "force-dynamic";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  if (await isAdmin()) redirect("/admin");
  const { next = "/admin" } = await searchParams;

  return (
    <main className="flex min-h-screen items-center justify-center p-6">
      <div className="w-full max-w-sm border-2 border-paper/15 bg-carbon p-8 shadow-[10px_10px_0_0_#FF1A1A]">
        <Wordmark size={0.9} className="text-paper" />
        <p className="mb-8 mt-6 flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.15em] text-voltage-yellow">
          <span className="rec-dot block h-2 w-2 bg-signal-red" />
          Studio admin
        </p>
        <LoginForm next={next} configured={adminConfigured()} />
      </div>
    </main>
  );
}
