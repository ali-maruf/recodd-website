import LeadsTable from "@/components/admin/LeadsTable";
import { listSubmissions } from "@/lib/submissions";

export const metadata = { title: "Leads" };

export default async function LeadsPage() {
  return <LeadsTable leads={await listSubmissions()} />;
}
