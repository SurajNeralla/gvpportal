import { createFileRoute } from "@tanstack/react-router";
import { DashboardShell } from "@/components/DashboardShell";
import { departments, getSession, students, deptName, progName } from "@/lib/mock";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Download, Search } from "lucide-react";
import { useMemo, useState } from "react";

export const Route = createFileRoute("/students")({ component: StudentsPage });

function StudentsPage() {
  const session = getSession();
  const [q, setQ] = useState("");
  const [dept, setDept] = useState<string>("all");
  const [status, setStatus] = useState<string>("all");

  // RBAC scoping (mock): TPO/Faculty restricted to their department; Dean to their program.
  const scoped = useMemo(() => {
    if (!session) return students;
    if (session.role === "tpo" || session.role === "faculty") return students.filter(s => s.departmentId === session.departmentId);
    if (session.role === "dean") return students.filter(s => s.programId === session.programId);
    return students;
  }, [session]);

  const allowedDepts = useMemo(() => {
    if (!session) return departments;
    if (session.role === "tpo" || session.role === "faculty") return departments.filter(d => d.id === session.departmentId);
    if (session.role === "dean") return departments.filter(d => d.programId === session.programId);
    return departments;
  }, [session]);

  const filtered = scoped.filter(s =>
    (dept === "all" || s.departmentId === dept) &&
    (status === "all" || s.placementStatus === status) &&
    (q === "" || s.name.toLowerCase().includes(q.toLowerCase()) || s.rollNo.toLowerCase().includes(q.toLowerCase()))
  );

  return (
    <DashboardShell
      title="Students"
      subtitle={`${filtered.length} students · scoped to your ${session?.role === "dean" ? "program" : "department"}`}
      actions={<Button variant="outline"><Download className="h-4 w-4 mr-2" /> Export CSV</Button>}
    >
      <Card className="p-4 mb-4">
        <div className="flex flex-wrap gap-3">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input className="pl-9" placeholder="Search by name or roll no" value={q} onChange={e => setQ(e.target.value)} />
          </div>
          <Select value={dept} onValueChange={setDept}>
            <SelectTrigger className="w-[220px]"><SelectValue placeholder="Department" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All departments</SelectItem>
              {allowedDepts.map(d => <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={status} onValueChange={setStatus}>
            <SelectTrigger className="w-[180px]"><SelectValue placeholder="Status" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              <SelectItem value="placed">Placed</SelectItem>
              <SelectItem value="in_process">In process</SelectItem>
              <SelectItem value="not_placed">Not placed</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </Card>

      <Card>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Student</TableHead>
              <TableHead>Roll No</TableHead>
              <TableHead>Department</TableHead>
              <TableHead className="text-right">CGPA</TableHead>
              <TableHead className="text-right">Backlogs</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Package</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.slice(0, 50).map(s => {
              const initials = s.name.split(" ").map(p => p[0]).slice(0,2).join("");
              return (
                <TableRow key={s.id} className="hover:bg-muted/40">
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <Avatar className="h-8 w-8"><AvatarFallback className="bg-secondary text-primary text-[11px]">{initials}</AvatarFallback></Avatar>
                      <div>
                        <div className="font-medium">{s.name}</div>
                        <div className="text-[11px] text-muted-foreground">{s.email}</div>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="font-mono text-xs">{s.rollNo}</TableCell>
                  <TableCell className="text-sm">
                    <div>{deptName(s.departmentId)}</div>
                    <div className="text-[11px] text-muted-foreground">{progName(s.programId)}</div>
                  </TableCell>
                  <TableCell className="text-right tabular-nums">{s.cgpa}</TableCell>
                  <TableCell className="text-right tabular-nums">{s.backlogs}</TableCell>
                  <TableCell>
                    <Badge
                      variant={s.placementStatus === "placed" ? "default" : "outline"}
                      className={
                        s.placementStatus === "placed" ? "bg-success text-success-foreground" :
                        s.placementStatus === "in_process" ? "border-warning text-warning-foreground bg-warning/15" : ""
                      }
                    >
                      {s.placementStatus.replace("_", " ")}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right tabular-nums">{s.package ? `₹${s.package} LPA` : "—"}</TableCell>
                </TableRow>
              );
            })}
            {filtered.length === 0 && (
              <TableRow><TableCell colSpan={7} className="text-center py-10 text-muted-foreground">No students match your filters.</TableCell></TableRow>
            )}
          </TableBody>
        </Table>
      </Card>
    </DashboardShell>
  );
}
