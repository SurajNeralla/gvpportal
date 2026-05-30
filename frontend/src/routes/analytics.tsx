import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { DashboardShell } from "@/components/DashboardShell";
import { getSession } from "@/lib/mock";
import { getStudents, getDepartments, getPrograms } from "@/lib/api";
import { Card } from "@/components/ui/card";
import { Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

export const Route = createFileRoute("/analytics")({ component: AnalyticsPage });

const COLORS = ["var(--primary)", "var(--accent)", "var(--success)", "var(--warning)", "var(--chart-3)"];

function AnalyticsPage() {
  const session = getSession();
  const [students, setStudents] = useState<any[]>([]);
  const [departments, setDepartments] = useState<any[]>([]);
  const [programs, setPrograms] = useState<any[]>([]);
  const [departmentId, setDepartmentId] = useState<number | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const dept = params.get("departmentId");
    const deptNum = dept ? Number(dept) : undefined;
    setDepartmentId(deptNum ?? null);

    const load = async () => {
      const [studentData, departmentData, programData] = await Promise.all([getStudents(deptNum), getDepartments(), getPrograms()]);
      setStudents(studentData ?? []);
      setDepartments(departmentData ?? []);
      setPrograms(programData ?? []);
    };
    load();
  }, []);

  const scoped = useMemo(() => {
    if (!session) return students;
    if (session.role === "dean") return students.filter(s => s.program_id === session.programId);
    return students;
  }, [students, session]);

  const byDept = departments
    .filter(d => session?.role === "dean" ? d.program_id === session.programId : true)
    .map(d => ({
      dept: d.name.replace(/.*-\s*/, ""),
      count: scoped.filter(s => s.department_id === d.id).length,
    }))
    .filter(d => d.count > 0);

  const byProgram = programs
    .filter(p => session?.role === "dean" ? p.id === session.programId : true)
    .map(p => ({
      name: p.name,
      value: scoped.filter(s => s.program_id === p.id).length,
    }))
    .filter(p => p.value > 0);

  // Department-specific summary when a departmentId query param is present
  const departmentSummary = (() => {
    if (!departmentId) return null;
    const dept = departments.find(d => d.id === departmentId);
    const total = students.length;
    const avgCgpa = total ? (students.reduce((sum, s) => sum + (s.cgpa ?? 0), 0) / total).toFixed(2) : "0.00";
    const avgBacklogs = total ? (students.reduce((sum, s) => sum + (s.backlogs ?? 0), 0) / total).toFixed(2) : "0.00";
    const placed = students.filter(s => (s.package != null) || s.placement_status === "placed" || s.placementStatus === "placed").length;
    const placementPercent = total ? Math.round((placed / total) * 100) : 0;
    return { dept, total, avgCgpa, avgBacklogs, placed, placementPercent };
  })();

  return (
    <DashboardShell title="Analytics" subtitle="Placement performance across departments and time.">
      {departmentSummary ? (
        <div className="mb-6">
          <Card className="p-5">
            <div className="flex items-start justify-between">
              <div>
                <div className="font-semibold text-lg">{departmentSummary.dept?.name ?? `Department ${departmentId}`}</div>
                <div className="text-xs text-muted-foreground">Department analytics</div>
              </div>
              <div className="text-right">
                <div className="text-sm text-muted-foreground">Students</div>
                <div className="font-semibold text-2xl">{departmentSummary.total}</div>
              </div>
            </div>
            <div className="mt-4 grid grid-cols-4 gap-4 text-sm">
              <div><div className="text-muted-foreground text-xs">Avg CGPA</div><div className="font-semibold">{departmentSummary.avgCgpa}</div></div>
              <div><div className="text-muted-foreground text-xs">Placed</div><div className="font-semibold">{departmentSummary.placed}</div></div>
              <div><div className="text-muted-foreground text-xs">Placement %</div><div className="font-semibold">{departmentSummary.placementPercent}%</div></div>
              <div><div className="text-muted-foreground text-xs">Avg Backlogs</div><div className="font-semibold">{departmentSummary.avgBacklogs}</div></div>
            </div>
          </Card>
        </div>
      ) : null}

      <div className="grid lg:grid-cols-3 gap-4">
        <Card className="p-5 lg:col-span-2">
          <h3 className="font-semibold mb-3">Students by department</h3>
          <div className="h-72">
            <ResponsiveContainer>
              <BarChart data={byDept}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="dept" stroke="var(--muted-foreground)" fontSize={11} interval={0} angle={-20} textAnchor="end" height={70} />
                <YAxis stroke="var(--muted-foreground)" fontSize={12} />
                <Tooltip contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 8 }} />
                <Legend />
                <Bar dataKey="count" fill="var(--accent)" radius={[6,6,0,0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
        <Card className="p-5">
          <h3 className="font-semibold mb-3">Students by program</h3>
          <div className="h-72">
            <ResponsiveContainer>
              <PieChart>
                <Pie data={byProgram} dataKey="value" nameKey="name" innerRadius={55} outerRadius={90} paddingAngle={2}>
                  {byProgram.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Pie>
                <Tooltip contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 8 }} />
                <Legend verticalAlign="bottom" height={32} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>
    </DashboardShell>
  );
}
