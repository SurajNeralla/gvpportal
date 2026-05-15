import { createFileRoute } from "@tanstack/react-router";
import { DashboardShell } from "@/components/DashboardShell";
import { departments, programs, students, getSession } from "@/lib/mock";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/departments")({ component: DepartmentsPage });

function DepartmentsPage() {
  const session = getSession();
  const scoped = session?.role === "dean" ? departments.filter(d => d.programId === session.programId) : departments;

  return (
    <DashboardShell title="Departments" subtitle="Manage departments and assigned TPOs across your program.">
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {scoped.map(d => {
          const total = students.filter(s => s.departmentId === d.id).length;
          const placed = students.filter(s => s.departmentId === d.id && s.placementStatus === "placed").length;
          const rate = total ? Math.round((placed / total) * 100) : 0;
          return (
            <Card key={d.id} className="p-5">
              <div className="flex items-start justify-between">
                <div>
                  <div className="font-semibold">{d.name}</div>
                  <div className="text-xs text-muted-foreground">{programs.find(p => p.id === d.programId)?.name}</div>
                </div>
                <Badge variant="outline">{rate}%</Badge>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
                <div><div className="text-muted-foreground text-xs">Students</div><div className="font-semibold text-lg">{total}</div></div>
                <div><div className="text-muted-foreground text-xs">Placed</div><div className="font-semibold text-lg">{placed}</div></div>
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
