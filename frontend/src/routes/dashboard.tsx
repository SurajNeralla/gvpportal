import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState, useMemo } from "react";
import { DashboardShell } from "@/components/DashboardShell";
import { getSession, type Role } from "@/lib/mock";
import { getDrives, getStudents, getApplications, getMyApplications } from "@/lib/api";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Briefcase, GraduationCap, TrendingUp, Award, ArrowRight, Calendar, Users, IndianRupee, FileText } from "lucide-react";
import { Bar, BarChart, ResponsiveContainer, XAxis, YAxis, Tooltip, Line, LineChart, CartesianGrid } from "recharts";
import { toast } from "sonner";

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
  const [session, setSessionState] = useState<ReturnType<typeof getSession> | null>(null);
  const role: Role = session?.role ?? "student";
  const [drives, setDrives] = useState<any[]>([]);
  const [students, setStudents] = useState<any[]>([]);
  const [applications, setApplications] = useState<any[]>([]);
  const [myApplications, setMyApplications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setSessionState(getSession());
  }, []);

  useEffect(() => {
    if (!session) return;
    setLoading(true);

    const fetchAll = async () => {
      try {
        const drivesData = await getDrives();
        setDrives(drivesData ?? []);

        if (role === "student") {
          const myAppsData = await getMyApplications();
          setMyApplications(myAppsData ?? []);
          setApplications(myAppsData ?? []);
        } else {
          const [studentData, appData] = await Promise.all([getStudents(), getApplications()]);
          setStudents(studentData ?? []);
          setApplications(appData ?? []);
        }
      } catch (error) {
        toast.error(String(error));
      } finally {
        setLoading(false);
      }
    };

    fetchAll();
  }, [role, session?.id]);

  if (!session) return null;

  const deptNum = session.departmentId ? Number(session.departmentId) : undefined;
  const progNum = session.programId ? Number(session.programId) : undefined;

  const scopedStudents = (() => {
    if (role === "tpo" || role === "faculty") {
      return students.filter(s => s.department_id === deptNum);
    }
    if (role === "dean") {
      return students.filter(s => s.program_id === progNum);
    }
    return students;
  })();

  const scopedApplications = (() => {
    if (role === "tpo" || role === "faculty") {
      return applications.filter(a =>
        students.some(s => s.id === a.student_id && s.department_id === deptNum)
      );
    }
    if (role === "dean") {
      return applications.filter(a =>
        students.some(s => s.id === a.student_id && s.program_id === progNum)
      );
    }
    return applications;
  })();

  const openDrives = drives.filter(d => d.status === "open");
  const selectedApplications = scopedApplications.filter(a => a.status === "selected");
  const totalStudents = scopedStudents.length;
  const avgPackage = openDrives.length ? (openDrives.reduce((sum, d) => sum + (Number(d.salary_package) || 0), 0) / openDrives.length).toFixed(2) : "0";

  const missingResumeStudents = scopedStudents.filter(s => !s.resume_url);

  const monthly = [
    { m: "Jan", placements: 12 },
    { m: "Feb", placements: 18 },
    { m: "Mar", placements: 22 },
    { m: "Apr", placements: 30 },
    { m: "May", placements: 41 },
    { m: "Jun", placements: 28 },
  ];

  const byCompany = ["TCS", "Infosys", "Wipro", "Accenture", "Cognizant", "HCL"].map((company) => ({
    company,
    hires: selectedApplications.filter(a => a.drive_company === company).length,
  }));

  if (role === "student") {
    return (
      <DashboardShell title="Welcome back" subtitle="Your placement activity at a glance.">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <Kpi label="Open drives" value={String(openDrives.length)} icon={Briefcase} />
          <Kpi label="My applications" value={String(myApplications.length)} icon={GraduationCap} tone="success" />
          <Kpi label="Profile completion" value="78%" hint="Add resume & projects" icon={TrendingUp} tone="warning" />
          <Kpi label="Selected applications" value={String(selectedApplications.length)} icon={Award} />
        </div>

        <div className="grid lg:grid-cols-3 gap-4 mt-6">
          <Card className="p-5 lg:col-span-2">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-semibold">Your open drives</h3>
              <Link to="/drives"><Button variant="ghost" size="sm">View all <ArrowRight className="h-4 w-4 ml-1" /></Button></Link>
            </div>
            <div className="space-y-3">
              {openDrives.map((d) => (
                <div key={d.id} className="flex items-center justify-between border border-border rounded-md p-3 hover:bg-muted/40">
                  <div>
                    <div className="font-medium">{d.company_name} <span className="text-muted-foreground font-normal">· {d.job_role}</span></div>
                    <div className="text-xs text-muted-foreground mt-0.5">CGPA ≥ {d.min_cgpa} · ₹{d.salary_package} LPA · Last date {d.last_date}</div>
                  </div>
                  <Badge>Open</Badge>
                </div>
              ))}
              {!openDrives.length && <div className="text-sm text-muted-foreground">No open drives available.</div>}
            </div>
          </Card>
          <Card className="p-5">
            <h3 className="font-semibold mb-3">Application summary</h3>
            <div className="space-y-3 text-sm text-muted-foreground">
              <div>{myApplications.length} applications submitted</div>
              <div>{selectedApplications.length} selected offers</div>
              <div>{openDrives.length} open drive{openDrives.length === 1 ? "" : "s"}</div>
            </div>
          </Card>
        </div>
      </DashboardShell>
    );
  }

  return (
    <DashboardShell
      title={role === "dean" ? "Program Overview" : role === "tpo" ? "Department Overview" : "Department Snapshot"}
      subtitle="Live placement KPIs and trends."
      actions={role === "tpo" ? <Link to="/drives"><Button><Briefcase className="h-4 w-4 mr-2" /> New drive</Button></Link> : undefined}
    >
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Kpi label="Total students" value={String(totalStudents)} icon={Users} />
        <Kpi label="Placed" value={String(selectedApplications.length)} hint={totalStudents ? `${Math.round((selectedApplications.length / totalStudents) * 100)}% placement rate` : undefined} icon={Award} tone="success" />
        <Kpi label="Avg package" value={`₹${avgPackage} LPA`} icon={IndianRupee} />
        <Kpi label="Open drives" value={String(openDrives.length)} icon={TrendingUp} tone="warning" />
      </div>

      <div className="grid lg:grid-cols-3 gap-4 mt-6">
        <Card className="p-5 lg:col-span-2">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-semibold">Placement trend</h3>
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

      <div className="grid lg:grid-cols-3 gap-4 mt-6">
        <Card className="p-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-semibold">Active drives</h3>
            <Link to="/drives"><Button variant="ghost" size="sm">All drives <ArrowRight className="h-4 w-4 ml-1" /></Button></Link>
          </div>
          <div className="space-y-2">
            {openDrives.length === 0 ? (
              <div className="text-sm text-muted-foreground">No open drives available.</div>
            ) : (
              openDrives.slice(0,4).map((d) => (
                <div key={d.id} className="flex items-center justify-between border border-border rounded-md p-3">
                  <div>
                    <div className="font-medium text-sm">{d.company_name}</div>
                    <div className="text-xs text-muted-foreground">{d.job_role} · ₹{d.salary_package} LPA</div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-medium">{(d.eligible_department_ids?.length ?? 0)} eligible</div>
                    <div className="text-[11px] text-muted-foreground">departments</div>
                  </div>
                </div>
              ))
            )}
          </div>
        </Card>
        <Card className="p-5">
          <h3 className="font-semibold mb-3 flex items-center gap-2"><Calendar className="h-4 w-4" /> Upcoming deadlines</h3>
          <div className="space-y-3 text-sm text-muted-foreground">
            {openDrives.slice(0,4).map((d) => (
              <div key={d.id} className="flex items-center justify-between">
                <span>{d.company_name}</span>
                <Badge variant="outline" className="capitalize">{d.status}</Badge>
              </div>
            ))}
            {!openDrives.length && <div>No upcoming open drives.</div>}
          </div>
        </Card>
        <Card className="p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-semibold flex items-center gap-2">
                <FileText className="h-4 w-4 text-warning" /> Missing Resumes
              </h3>
              {missingResumeStudents.length > 0 && (
                <Badge variant="outline" className="border-warning text-warning bg-warning/5">
                  {missingResumeStudents.length} Pending
                </Badge>
              )}
            </div>
            <div className="space-y-2 mt-2">
              {missingResumeStudents.length === 0 ? (
                <div className="text-sm text-muted-foreground py-4 text-center">
                  🎉 All students have resumes!
                </div>
              ) : (
                missingResumeStudents.slice(0, 4).map((s) => (
                  <div key={s.id} className="flex items-center justify-between border border-border/60 rounded-md p-2 hover:bg-muted/30 transition-colors">
                    <div>
                      <div className="font-medium text-xs text-foreground">{s.full_name ?? s.email}</div>
                      <div className="text-[10px] text-muted-foreground">{s.roll_number || "No Roll No"}</div>
                    </div>
                    <Badge variant="outline" className="text-[9px] border-amber-500/30 text-amber-500 bg-amber-500/5">
                      No Resume
                    </Badge>
                  </div>
                ))
              )}
            </div>
          </div>
          {missingResumeStudents.length > 0 && (
            <div className="mt-4 pt-3 border-t border-border/50">
              <a href="/students?resume=missing" className="text-xs text-accent hover:underline flex items-center justify-center gap-1">
                View all missing resumes <ArrowRight className="h-3 w-3" />
              </a>
            </div>
          )}
        </Card>
      </div>
    </DashboardShell>
  );
}
