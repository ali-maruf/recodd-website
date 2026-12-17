import type { Metadata } from "next";

export const metadata: Metadata = {
  title: { default: "Admin — REC ODD", template: "%s — REC ODD Admin" },
  robots: { index: false, follow: false },
};

export default function AdminRoot({ children }: { children: React.ReactNode }) {
  return <div className="min-h-screen bg-void font-[family-name:var(--font-body)] text-paper">{children}</div>;
}
