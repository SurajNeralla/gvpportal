import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { DashboardShell } from "@/components/DashboardShell";
import { getSession } from "@/lib/mock";
import { getDepartments, getPrograms, getStudents } from "@/lib/api";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/departments")({ component: DepartmentsPage });

function DepartmentsPage() {
  const session = getSession();
  const [departments, setDepartments] = useState<any[]>([]);
  const [programs, setPrograms] = useState<any[]>([]);
  const [students, setStudents] = useState<any[]>([]);

  useEffect(() => {
    const load = async () => {
      const [departmentData, programData, studentData] = await Promise.all([getDepartments(), getPrograms(), getStudents()]);
      setDepartments(departmentData ?? []);
      setPrograms(programData ?? []);
      setStudents(studentData ?? []);
    };
    load();
  }, []);

  const scoped = session?.role === "dean" ? departments.filter(d => d.program_id === session.programId) : departments;
  const programLabel = (id: number) => programs.find(p => p.id === id)?.name ?? String(id);

  return (
    <DashboardShell title="Departments" subtitle="Manage departments and assigned TPOs across your program.">
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {scoped.map(d => {
          const deptStudents = students.filter(s => s.department_id === d.id);
          const total = deptStudents.length;
          const avgCgpa = total ? (deptStudents.reduce((sum, s) => sum + (s.cgpa ?? 0), 0) / total).toFixed(2) : "0.00";
          return (
            <Card key={d.id} className="p-5">
              <div className="flex items-start justify-between">
                <div>
                  <div className="font-semibold">{d.name}</div>
                  <div className="text-xs text-muted-foreground">{programLabel(d.program_id)}</div>
                </div>
                <Badge variant="outline">{total} students</Badge>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
                <div><div className="text-muted-foreground text-xs">Students</div><div className="font-semibold text-lg">{total}</div></div>
                <div><div className="text-muted-foreground text-xs">Avg CGPA</div><div className="font-semibold text-lg">{avgCgpa}</div></div>
              </div>
              <div className="mt-4 flex gap-2">
                <Button variant="outline" size="sm">Assign TPO</Button>
                <Button variant="ghost" size="sm">View</Button>
              </div>
            </Card>
          );
        })}
      </div>
    </DashboardShell>
  );
}
