import { createFileRoute } from "@tanstack/react-router";
import { DashboardShell } from "@/components/DashboardShell";
import { getSession, students, drives, applications, type Role } from "@/lib/mock";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Briefcase, GraduationCap, TrendingUp, Award, ArrowRight, Calendar, Users, IndianRupee } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { Bar, BarChart, ResponsiveContainer, XAxis, YAxis, Tooltip, Line, LineChart, CartesianGrid } from "recharts";

export const Route = createFileRoute("/dashboard")({ component: DashboardPage });

function Kpi({ label, value, hint, icon: Icon, tone = "default" }: { label: string; value: string; hint?: string; icon: any; tone?: "default" | "success" | "warning" }) {
  const toneClass = tone === "success" ? "bg-success/10 text-success" : tone === "warning" ? "bg-warning/15 text-warning-foreground" : "bg-accent/10 text-accent";
  return (
    <Card className="p-5">
      <div className="flex items-center justify-between">
        <div className="text-xs uppercase tracking-wider text-muted-foreground">{label}</div>
        <div className={`h-9 w-9 grid place-items-center rounded-md ${toneClass}`}><Icon className="h-4 w-4" /></div>
      </div>
      <div className="mt-2 text-3xl font-semibold tracking-tight">{value}</div>
      {hint && <div className="mt-1 text-xs text-muted-foreground">{hint}</div>}
    </Card>
  );
}

function DashboardPage() {
  const session = getSession();
  const role: Role = session?.role ?? "student";

  const placed = students.filter(s => s.placementStatus === "placed");
  const avgPkg = placed.length ? (placed.reduce((a, s) => a + (s.package ?? 0), 0) / placed.length).toFixed(2) : "0";
  const highest = placed.reduce((a, s) => Math.max(a, s.package ?? 0), 0);

  const monthly = [
    { m: "Jan", placements: 12 }, { m: "Feb", placements: 18 }, { m: "Mar", placements: 22 },
    { m: "Apr", placements: 30 }, { m: "May", placements: 41 }, { m: "Jun", placements: 28 },
  ];
  const byCompany = ["TCS","Infosys","Wipro","Accenture","Cognizant","HCL"].map(c => ({
    company: c, hires: placed.filter(p => p.company === c).length,
  }));

  if (role === "student") {
    const myApps = applications.filter(a => a.studentId === (session?.id ?? "stu_1"));
    const eligible = drives.filter(d => d.status === "open" && d.minCgpa <= 7.5).slice(0, 3);
    return (
      <DashboardShell title="Welcome back" subtitle="Your placement activity at a glance.">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <Kpi label="Open drives" value={String(drives.filter(d => d.status === "open").length)} icon={Briefcase} />
          <Kpi label="My applications" value={String(myApps.length)} icon={GraduationCap} tone="success" />
          <Kpi label="Profile completion" value="78%" hint="Add resume & projects" icon={TrendingUp} tone="warning" />
          <Kpi label="Status" value="In process" icon={Award} />
        </div>
        <div className="grid lg:grid-cols-3 gap-4 mt-6">
          <Card className="p-5 lg:col-span-2">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-semibold">Eligible drives for you</h3>
              <Link to="/drives"><Button variant="ghost" size="sm">View all <ArrowRight className="h-4 w-4 ml-1" /></Button></Link>
            </div>
            <div className="space-y-3">
              {eligible.map(d => (
                <div key={d.id} className="flex items-center justify-between border border-border rounded-md p-3 hover:bg-muted/40">
                  <div>
                    <div className="font-medium">{d.company} <span className="text-muted-foreground font-normal">· {d.role}</span></div>
                    <div className="text-xs text-muted-foreground mt-0.5">CGPA ≥ {d.minCgpa} · ₹{d.packageLpa} LPA · Last date {d.lastDate}</div>
                  </div>
                  <Badge>Open</Badge>
                </div>
              ))}
            </div>
          </Card>
          <Card className="p-5">
            <h3 className="font-semibold mb-3">Recent activity</h3>
            <ol className="space-y-3 text-sm">
              <li className="flex gap-3"><div className="h-2 w-2 mt-1.5 rounded-full bg-success" /> Shortlisted for Infosys</li>
              <li className="flex gap-3"><div className="h-2 w-2 mt-1.5 rounded-full bg-accent" /> Applied to Deloitte</li>
              <li className="flex gap-3"><div className="h-2 w-2 mt-1.5 rounded-full bg-warning" /> Resume incomplete</li>
              <li className="flex gap-3"><div className="h-2 w-2 mt-1.5 rounded-full bg-muted-foreground" /> Profile updated</li>
            </ol>
          </Card>
        </div>
      </DashboardShell>
    );
  }

  return (
    <DashboardShell
      title={role === "dean" ? "Program Overview" : role === "tpo" ? "Department Overview" : "Department Snapshot"}
      subtitle="Live placement KPIs and trends."
      actions={
        role === "tpo" ? <Link to="/drives"><Button><Briefcase className="h-4 w-4 mr-2" /> New drive</Button></Link> : undefined
      }
    >
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Kpi label="Total students" value={String(students.length)} icon={Users} />
        <Kpi label="Placed" value={String(placed.length)} hint={`${Math.round((placed.length / students.length) * 100)}% placement rate`} icon={Award} tone="success" />
        <Kpi label="Avg package" value={`₹${avgPkg} LPA`} icon={IndianRupee} />
        <Kpi label="Highest package" value={`₹${highest} LPA`} icon={TrendingUp} tone="warning" />
      </div>

      <div className="grid lg:grid-cols-3 gap-4 mt-6">
        <Card className="p-5 lg:col-span-2">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-semibold">Monthly placement trend</h3>
            <Badge variant="outline">2026</Badge>
          </div>
          <div className="h-64">
            <ResponsiveContainer>
              <LineChart data={monthly} margin={{ left: -10, right: 10, top: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="m" stroke="var(--muted-foreground)" fontSize={12} />
                <YAxis stroke="var(--muted-foreground)" fontSize={12} />
                <Tooltip contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 8 }} />
                <Line type="monotone" dataKey="placements" stroke="var(--accent)" strokeWidth={2.5} dot={{ r: 4, fill: "var(--accent)" }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>
        <Card className="p-5">
          <h3 className="font-semibold mb-3">Top hiring companies</h3>
          <div className="h-64">
            <ResponsiveContainer>
              <BarChart data={byCompany} margin={{ left: -10, right: 10, top: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="company" stroke="var(--muted-foreground)" fontSize={11} />
                <YAxis stroke="var(--muted-foreground)" fontSize={12} />
                <Tooltip contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 8 }} />
                <Bar dataKey="hires" fill="var(--primary)" radius={[6,6,0,0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      <div className="grid lg:grid-cols-2 gap-4 mt-6">
        <Card className="p-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-semibold">Active drives</h3>
            <Link to="/drives"><Button variant="ghost" size="sm">All drives <ArrowRight className="h-4 w-4 ml-1" /></Button></Link>
          </div>
          <div className="space-y-2">
            {drives.filter(d => d.status === "open").slice(0,4).map(d => (
              <div key={d.id} className="flex items-center justify-between border border-border rounded-md p-3">
                <div>
                  <div className="font-medium text-sm">{d.company}</div>
                  <div className="text-xs text-muted-foreground">{d.role} · ₹{d.packageLpa} LPA</div>
                </div>
                <div className="text-right">
                  <div className="text-sm font-medium">{d.applicants}</div>
                  <div className="text-[11px] text-muted-foreground">applicants</div>
                </div>
              </div>
            ))}
          </div>
        </Card>
        <Card className="p-5">
          <h3 className="font-semibold mb-3 flex items-center gap-2"><Calendar className="h-4 w-4" /> Upcoming interviews</h3>
          <ul className="space-y-3 text-sm">
            {drives.slice(0,4).map(d => (
              <li key={d.id} className="flex items-center justify-between">
                <div>
                  <div className="font-medium">{d.company}</div>
                  <div className="text-xs text-muted-foreground">{d.interviewDate}</div>
                </div>
                <Badge variant="outline" className="capitalize">{d.status}</Badge>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </DashboardShell>
  );
}
