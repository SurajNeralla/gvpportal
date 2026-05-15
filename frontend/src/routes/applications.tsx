import { createFileRoute } from "@tanstack/react-router";
import { DashboardShell } from "@/components/DashboardShell";
import { applications, drives, students, getSession } from "@/lib/mock";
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
  const rows = role === "student"
    ? applications.filter(a => a.studentId === session?.id)
    : applications;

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
            {rows.map(a => {
              const stu = students.find(s => s.id === a.studentId);
              const drv = drives.find(d => d.id === a.driveId);
              return (
                <TableRow key={a.id}>
                  {role !== "student" && (
                    <TableCell>
                      <div className="font-medium">{stu?.name}</div>
                      <div className="text-[11px] text-muted-foreground font-mono">{stu?.rollNo}</div>
                    </TableCell>
                  )}
                  <TableCell>
                    <div className="font-medium">{drv?.company}</div>
                    <div className="text-[11px] text-muted-foreground">{drv?.role}</div>
                  </TableCell>
                  <TableCell className="text-sm">{a.appliedAt}</TableCell>
                  <TableCell>{statusBadge(a.status)}</TableCell>
                  <TableCell className="text-right">
                    <Button size="sm" variant="ghost">View</Button>
                  </TableCell>
                </TableRow>
              );
            })}
            {rows.length === 0 && <TableRow><TableCell colSpan={5} className="text-center py-10 text-muted-foreground">No applications yet.</TableCell></TableRow>}
          </TableBody>
        </Table>
      </Card>
    </DashboardShell>
  );
}
