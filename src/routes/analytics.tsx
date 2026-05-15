import { createFileRoute } from "@tanstack/react-router";
import { DashboardShell } from "@/components/DashboardShell";
import { students, departments, getSession } from "@/lib/mock";
import { Card } from "@/components/ui/card";
import { Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

export const Route = createFileRoute("/analytics")({ component: AnalyticsPage });

const COLORS = ["var(--primary)", "var(--accent)", "var(--success)", "var(--warning)", "var(--chart-3)"];

function AnalyticsPage() {
  const session = getSession();
  const scoped = session?.role === "dean" ? students.filter(s => s.programId === session.programId) : students;

  const byStatus = ["placed","in_process","not_placed"].map(s => ({
    name: s.replace("_", " "),
    value: scoped.filter(x => x.placementStatus === s).length,
  }));

  const byDept = departments
    .filter(d => session?.role === "dean" ? d.programId === session.programId : true)
    .map(d => ({
      dept: d.name.replace(/.*-\s*/, ""),
      placed: scoped.filter(s => s.departmentId === d.id && s.placementStatus === "placed").length,
      total: scoped.filter(s => s.departmentId === d.id).length,
    }))
    .filter(d => d.total > 0);

  return (
    <DashboardShell title="Analytics" subtitle="Placement performance across departments and time.">
      <div className="grid lg:grid-cols-3 gap-4">
        <Card className="p-5 lg:col-span-2">
          <h3 className="font-semibold mb-3">Placement by department</h3>
          <div className="h-72">
            <ResponsiveContainer>
              <BarChart data={byDept}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="dept" stroke="var(--muted-foreground)" fontSize={11} interval={0} angle={-20} textAnchor="end" height={70} />
                <YAxis stroke="var(--muted-foreground)" fontSize={12} />
                <Tooltip contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 8 }} />
                <Legend />
                <Bar dataKey="placed" fill="var(--accent)" radius={[6,6,0,0]} />
                <Bar dataKey="total" fill="var(--primary)" radius={[6,6,0,0]} fillOpacity={0.3} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
        <Card className="p-5">
          <h3 className="font-semibold mb-3">Placement status</h3>
          <div className="h-72">
            <ResponsiveContainer>
              <PieChart>
                <Pie data={byStatus} dataKey="value" nameKey="name" innerRadius={55} outerRadius={90} paddingAngle={2}>
                  {byStatus.map((_, i) => <Cell key={i} fill={COLORS[i]} />)}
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
