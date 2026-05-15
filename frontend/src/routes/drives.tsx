import { createFileRoute } from "@tanstack/react-router";
import { DashboardShell } from "@/components/DashboardShell";
import { drives, getSession, students, checkEligibility, deptName } from "@/lib/mock";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Plus, Calendar, Building2, IndianRupee, GraduationCap, CheckCircle2, XCircle } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useState } from "react";
import { toast } from "sonner";

export const Route = createFileRoute("/drives")({ component: DrivesPage });

function DrivesPage() {
  const session = getSession();
  const role = session?.role ?? "student";
  const me = students.find(s => s.id === session?.id);

  return (
    <DashboardShell
      title="Recruitment Drives"
      subtitle={role === "student" ? "Apply to companies you're eligible for." : "All active and upcoming drives."}
      actions={role === "tpo" ? (
        <Dialog>
          <DialogTrigger asChild><Button><Plus className="h-4 w-4 mr-2" /> New drive</Button></DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create recruitment drive</DialogTitle>
              <DialogDescription>Drives are visible to eligible students automatically.</DialogDescription>
            </DialogHeader>
            <div className="grid grid-cols-2 gap-3 py-2">
              <div className="space-y-1.5 col-span-2"><Label>Company</Label><Input placeholder="Acme Corp" /></div>
              <div className="space-y-1.5"><Label>Role</Label><Input placeholder="Software Engineer" /></div>
              <div className="space-y-1.5"><Label>Package (LPA)</Label><Input type="number" placeholder="6.5" /></div>
              <div className="space-y-1.5"><Label>Min CGPA</Label><Input type="number" placeholder="7" /></div>
              <div className="space-y-1.5"><Label>Backlogs allowed</Label><Input type="number" placeholder="0" /></div>
              <div className="space-y-1.5"><Label>Last date</Label><Input type="date" /></div>
              <div className="space-y-1.5"><Label>Interview date</Label><Input type="date" /></div>
            </div>
            <DialogFooter><Button onClick={() => toast.success("Drive created (demo)")}>Create</Button></DialogFooter>
          </DialogContent>
        </Dialog>
      ) : undefined}
    >
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {drives.map(d => {
          const elig = me ? checkEligibility(me, d) : { ok: true };
          return (
            <Card key={d.id} className="p-5 flex flex-col gap-3 hover:shadow-md hover:border-accent/40 transition">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="h-11 w-11 rounded-md bg-primary text-primary-foreground grid place-items-center font-bold">
                    {d.company.slice(0,2).toUpperCase()}
                  </div>
                  <div>
                    <div className="font-semibold leading-tight">{d.company}</div>
                    <div className="text-xs text-muted-foreground">{d.role}</div>
                  </div>
                </div>
                <Badge
                  variant="outline"
                  className={
                    d.status === "open" ? "border-success text-success bg-success/10" :
                    d.status === "upcoming" ? "border-accent text-accent bg-accent/10" :
                    "text-muted-foreground"
                  }
                >
                  {d.status}
                </Badge>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground">
                <div className="flex items-center gap-1.5"><IndianRupee className="h-3.5 w-3.5" /> {d.packageLpa} LPA</div>
                <div className="flex items-center gap-1.5"><GraduationCap className="h-3.5 w-3.5" /> CGPA ≥ {d.minCgpa}</div>
                <div className="flex items-center gap-1.5"><Building2 className="h-3.5 w-3.5" /> {d.jobType}</div>
                <div className="flex items-center gap-1.5"><Calendar className="h-3.5 w-3.5" /> {d.lastDate}</div>
              </div>

              <div className="flex flex-wrap gap-1">
                {d.departments.slice(0,3).map(id => <Badge key={id} variant="secondary" className="text-[10px]">{deptName(id)}</Badge>)}
                {d.departments.length > 3 && <Badge variant="secondary" className="text-[10px]">+{d.departments.length - 3} more</Badge>}
              </div>

              {role === "student" ? (
                <div className="mt-auto pt-2 border-t border-border flex items-center justify-between">
                  {elig.ok ? (
                    <span className="text-xs text-success flex items-center gap-1"><CheckCircle2 className="h-3.5 w-3.5" /> Eligible</span>
                  ) : (
                    <span className="text-xs text-destructive flex items-center gap-1" title={elig.reason}>
                      <XCircle className="h-3.5 w-3.5" /> Not eligible
                    </span>
                  )}
                  <Button
                    size="sm"
                    disabled={!elig.ok || d.status !== "open"}
                    onClick={() => elig.ok ? toast.success(`Applied to ${d.company}`) : toast.error(elig.reason ?? "Not eligible")}
                  >
                    {d.status === "open" ? "Apply" : d.status === "upcoming" ? "Opens soon" : "Closed"}
                  </Button>
                </div>
              ) : (
                <div className="mt-auto pt-2 border-t border-border flex items-center justify-between text-xs text-muted-foreground">
                  <span>{d.applicants} applicants</span>
                  <Button size="sm" variant="outline">Manage</Button>
                </div>
              )}
            </Card>
          );
        })}
      </div>
    </DashboardShell>
  );
}
