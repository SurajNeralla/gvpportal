import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { DashboardShell } from "@/components/DashboardShell";
import { getSession } from "@/lib/mock";
import { getApplications, getMyApplications } from "@/lib/api";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export const Route = createFileRoute("/applications")({ component: ApplicationsPage });

function statusBadge(s: string) {
  const map: Record<string, string> = {
    selected: "bg-success text-success-foreground",
    shortlisted: "bg-accent text-accent-foreground",
    applied: "",
    rejected: "bg-destructive text-destructive-foreground",
  };
  return <Badge className={map[s] ?? ""} variant={s === "applied" ? "outline" : "default"}>{s}</Badge>;
}

function ApplicationsPage() {
  const session = getSession();
  const role = session?.role;
  const [rows, setRows] = useState<any[]>([]);

  useEffect(() => {
    const load = async () => {
      try {
        const data = role === "student" ? await getMyApplications() : await getApplications();
        setRows(data ?? []);
      } catch (error) {
        console.error(error);
      }
    };
    load();
  }, [role]);

  return (
    <DashboardShell title="Applications" subtitle={role === "student" ? "Track your application status." : "All applications across drives."}>
      <Card>
        <Table>
          <TableHeader>
            <TableRow>
              {role !== "student" && <TableHead>Student</TableHead>}
              <TableHead>Drive</TableHead>
              <TableHead>Applied</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map(a => (
              <TableRow key={a.id}>
                {role !== "student" && (
                  <TableCell>
                    <div className="font-medium">{a.student_name}</div>
                    <div className="text-[11px] text-muted-foreground font-mono">{a.student_id}</div>
                  </TableCell>
                )}
                <TableCell>
                  <div className="font-medium">{a.drive_company}</div>
                  <div className="text-[11px] text-muted-foreground">{a.drive_role}</div>
                </TableCell>
                <TableCell className="text-sm">{new Date(a.applied_at).toLocaleDateString()}</TableCell>
                <TableCell>{statusBadge(a.status)}</TableCell>
                <TableCell className="text-right">
                  <Button size="sm" variant="ghost">View</Button>
                </TableCell>
              </TableRow>
            ))}
            {rows.length === 0 && (
              <TableRow><TableCell colSpan={5} className="text-center py-10 text-muted-foreground">No applications yet.</TableCell></TableRow>
            )}
          </TableBody>
        </Table>
      </Card>
    </DashboardShell>
  );
}
