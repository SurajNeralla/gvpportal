import { createFileRoute } from "@tanstack/react-router";
import { DashboardShell } from "@/components/DashboardShell";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Download, FileText } from "lucide-react";

export const Route = createFileRoute("/reports")({ component: ReportsPage });

const reports = [
  { name: "Department-wise placement report", desc: "Placement % by department, last 12 months", scope: "Program" },
  { name: "Company hiring report",            desc: "Hires per company, average package",          scope: "Program" },
  { name: "Eligible-but-not-applied",         desc: "Students eligible for active drives without applications", scope: "Department" },
  { name: "Resume completeness audit",        desc: "Students missing resume / academic data",      scope: "Department" },
  { name: "Drives summary",                   desc: "All drives + status, applicants, selections",  scope: "Program" },
];

function ReportsPage() {
  return (
    <DashboardShell title="Reports" subtitle="Generate and download placement reports.">
      <div className="grid sm:grid-cols-2 gap-4">
        {reports.map(r => (
          <Card key={r.name} className="p-5">
            <div className="flex items-start gap-3">
              <div className="h-10 w-10 rounded-md bg-secondary text-primary grid place-items-center"><FileText className="h-5 w-5" /></div>
              <div className="flex-1">
                <div className="flex items-center justify-between gap-2">
                  <div className="font-semibold">{r.name}</div>
                  <Badge variant="outline">{r.scope}</Badge>
                </div>
                <p className="text-sm text-muted-foreground mt-1">{r.desc}</p>
                <div className="mt-3 flex gap-2">
                  <Button size="sm" variant="outline"><Download className="h-4 w-4 mr-1.5" /> CSV</Button>
                  <Button size="sm" variant="ghost"><Download className="h-4 w-4 mr-1.5" /> PDF</Button>
                </div>
              </div>
            </div>
          </Card>
        ))}
      </div>
    </DashboardShell>
  );
}
