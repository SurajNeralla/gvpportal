import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { DashboardShell } from "@/components/DashboardShell";
import { getSession } from "@/lib/mock";
import { getStudents, getDepartments, getPrograms, promoteToAlumni } from "@/lib/api";
import { useSearch } from "@/lib/searchContext";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Download, Search, Eye } from "lucide-react";

export const Route = createFileRoute("/students")({ component: StudentsPage });

function StudentsPage() {
  const session = getSession();
  const apiBase = import.meta.env.VITE_API_URL ?? "";
  const { query, setQuery } = useSearch();
  const [departmentFilter, setDepartmentFilter] = useState<string>("all");
  const [resumeFilter, setResumeFilter] = useState<string>("all");
  const [students, setStudents] = useState<any[]>([]);
  const [departments, setDepartments] = useState<any[]>([]);
  const [programs, setPrograms] = useState<any[]>([]);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const resumeParam = params.get("resume");
      if (resumeParam === "missing" || resumeParam === "uploaded") {
        setResumeFilter(resumeParam);
      }
    }
  }, []);

  const resolveRemoteUrl = (path: string | null) => {
    if (!path) return null;
    return path.startsWith("http") ? path : `${apiBase}${path}`;
  };

  useEffect(() => {
    const load = async () => {
      try {
        const currentSession = getSession();
        const deptArg = currentSession?.departmentId ? Number(currentSession.departmentId) : undefined;
        const [studentData, departmentData, programData] = await Promise.all([getStudents(deptArg), getDepartments(), getPrograms()]);
        setStudents(studentData ?? []);
        setDepartments(departmentData ?? []);
        setPrograms(programData ?? []);
      } catch (err) {
        toast.error(String(err));
      }
    };
    load();
  }, [session?.id]);

  const scoped = useMemo(() => {
    if (!session) return students;
    const deptNum = session.departmentId ? Number(session.departmentId) : undefined;
    const progNum = session.programId ? Number(session.programId) : undefined;
    if (session.role === "tpo" || session.role === "faculty") return students.filter(s => s.department_id === deptNum);
    if (session.role === "dean") return students.filter(s => s.program_id === progNum);
    return students;
  }, [students, session?.id, session?.role, session?.departmentId, session?.programId]);

  const allowedDepts = useMemo(() => {
    if (!session) return departments;
    const deptNum = session.departmentId ? Number(session.departmentId) : undefined;
    const progNum = session.programId ? Number(session.programId) : undefined;
    if (session.role === "tpo" || session.role === "faculty") return departments.filter(d => d.id === deptNum);
    if (session.role === "dean") return departments.filter(d => d.program_id === progNum);
    return departments;
  }, [departments, session?.id, session?.role, session?.departmentId, session?.programId]);

  const filtered = scoped.filter(s =>
    (departmentFilter === "all" || Number(departmentFilter) === s.department_id) &&
    (resumeFilter === "all" || (resumeFilter === "uploaded" ? s.resume_url : !s.resume_url)) &&
    (query === "" || `${s.full_name ?? s.email}`.toLowerCase().includes(query.toLowerCase()) || (s.roll_number ?? "").toLowerCase().includes(query.toLowerCase()))
  );

  const deptName = (id: number) => departments.find(d => d.id === id)?.name ?? String(id);
  const progName = (id: number) => programs.find(p => p.id === id)?.name ?? String(id);

  const handlePromote = async (studentId: number) => {
    try {
      await promoteToAlumni(studentId);
      toast.success("Promoted to Alumni");
      setStudents(prev => prev.map(s => s.id === studentId ? { ...s, is_alumni: true } : s));
    } catch (err) {
      toast.error(String(err));
    }
  };

  return (
    <DashboardShell
      title="Students"
      subtitle={`${filtered.length} students � scoped to your ${session?.role === "dean" ? "program" : "department"}`}
      actions={<Button variant="outline"><Download className="h-4 w-4 mr-2" /> Export CSV</Button>}
    >
      <Card className="p-4 mb-4">
        <div className="flex flex-wrap gap-3">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input className="pl-9" placeholder="Search by name or roll no" value={query} onChange={e => setQuery(e.target.value)} />
          </div>
          <Select value={departmentFilter} onValueChange={setDepartmentFilter}>
            <SelectTrigger className="w-[220px]"><SelectValue placeholder="Department" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All departments</SelectItem>
              {allowedDepts.map(d => <SelectItem key={d.id} value={String(d.id)}>{d.name}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={resumeFilter} onValueChange={setResumeFilter}>
            <SelectTrigger className="w-[220px]"><SelectValue placeholder="Resume Status" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Resume Statuses</SelectItem>
              <SelectItem value="uploaded">Uploaded Resume</SelectItem>
              <SelectItem value="missing">Missing Resume</SelectItem>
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
              <TableHead className="text-right">Program</TableHead>
              <TableHead className="text-right">Resume</TableHead>
              {session?.role === "tpo" && <TableHead className="text-right">Actions</TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.slice(0, 50).map(s => {
              const initials = `${s.full_name ?? s.email}`.split(" ").map((p: string) => p[0]).slice(0,2).join("");
              const resumeUrl = resolveRemoteUrl(s.resume_url);
              return (
                <TableRow key={s.id} className="hover:bg-muted/40">
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <Avatar className="h-8 w-8"><AvatarFallback className="bg-secondary text-primary text-[11px]">{initials}</AvatarFallback></Avatar>
                      <div>
                        <div className="font-medium">{s.full_name ?? s.email}</div>
                        <div className="text-[11px] text-muted-foreground">{s.email}</div>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="font-mono text-xs">{s.roll_number}</TableCell>
                  <TableCell className="text-sm">{deptName(s.department_id)}</TableCell>
                  <TableCell className="text-right tabular-nums">{s.cgpa ?? "—"}</TableCell>
                  <TableCell className="text-right">{progName(s.program_id)}</TableCell>
                  <TableCell className="text-right">
                    {resumeUrl ? (
                      <Badge variant="outline" className="border-success text-success bg-success/5 hover:bg-success/15 transition-colors cursor-pointer" asChild>
                        <a href={resumeUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1">
                          <Eye className="h-3.5 w-3.5" /> Uploaded
                        </a>
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="border-destructive text-destructive bg-destructive/5">
                        Missing
                      </Badge>
                    )}
                  </TableCell>
                  {session?.role === "tpo" && (
                    <TableCell className="text-right">
                      {!s.is_alumni ? (
                        <Button size="sm" variant="outline" onClick={() => handlePromote(s.id)}>
                          Make Alumni
                        </Button>
                      ) : (
                        <Badge variant="secondary">Alumni</Badge>
                      )}
                    </TableCell>
                  )}
                </TableRow>
              );
            })}
            {filtered.length === 0 && (
              <TableRow><TableCell colSpan={6} className="text-center py-10 text-muted-foreground">No students match your filters.</TableCell></TableRow>
            )}
          </TableBody>
        </Table>
      </Card>
    </DashboardShell>
  );
}
