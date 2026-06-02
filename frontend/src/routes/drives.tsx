import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { DashboardShell } from "@/components/DashboardShell";
import { getSession } from "@/lib/mock";
import { getDrives, getStudentProfile, applyToDrive, createDrive } from "@/lib/api";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Plus, Calendar, Building2, IndianRupee, GraduationCap, CheckCircle2, XCircle } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";

export const Route = createFileRoute("/drives")({ component: DrivesPage });

function DrivesPage() {
  const session = getSession();
  const role = session?.role ?? "student";
  const [drives, setDrives] = useState<any[]>([]);
  const [profile, setProfile] = useState<any>(null);
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({ company_name: "", job_role: "", salary_package: "", min_cgpa: "", last_date: "", application_link: "" });

  useEffect(() => {
    const load = async () => {
      try {
        const driveData = await getDrives();
        setDrives(driveData ?? []);
        if (role === "student") {
          const profileData = await getStudentProfile();
          setProfile(profileData);
        }
      } catch (error) {
        toast.error(String(error));
      }
    };
    load();
  }, [role]);

  const eligibleInfo = useMemo(() => {
    if (!profile) return {};
    return { departmentId: profile.department_id, cgpa: profile.cgpa ?? 0 };
  }, [profile]);

  const canApply = (drive: any) => {
    if (drive.min_cgpa != null && eligibleInfo.cgpa < drive.min_cgpa) return { ok: false, reason: `Need CGPA = ${drive.min_cgpa}` };
    if (drive.eligible_department_ids?.length && !drive.eligible_department_ids.includes(eligibleInfo.departmentId)) return { ok: false, reason: "Your department is not eligible" };
    if (drive.status !== "open") return { ok: false, reason: "Drive is not open" };
    return { ok: true };
  };

  const onApply = async (driveId: number, applicationLink?: string) => {
    setSubmitting(true);
    try {
      await applyToDrive(driveId);
      if (applicationLink) {
        toast.success("Redirecting to application...");
        window.open(applicationLink.startsWith('http') ? applicationLink : 'https://' + applicationLink, '_blank');
      } else {
        toast.success("Application submitted");
      }
    } catch (error) {
      toast.error(String(error));
    } finally {
      setSubmitting(false);
    }
  };

  const onCreateDrive = async () => {
    setSubmitting(true);
    try {
      await createDrive({
        company_name: form.company_name,
        job_role: form.job_role,
        salary_package: form.salary_package,
        min_cgpa: Number(form.min_cgpa) || 0,
        eligible_department_ids: [],
        program_ids: [],
        last_date: form.last_date || undefined,
        application_link: form.application_link || undefined,
      });
      setOpen(false);
      setForm({ company_name: "", job_role: "", salary_package: "", min_cgpa: "", last_date: "", application_link: "" });
      toast.success("Drive created");
    } catch (error) {
      toast.error(String(error));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DashboardShell
      title="Recruitment Drives"
      subtitle={role === "student" ? "Apply to companies you are eligible for." : "All active and upcoming drives."}
      actions={role === "tpo" ? (
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild><Button><Plus className="h-4 w-4 mr-2" /> New drive</Button></DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create recruitment drive</DialogTitle>
              <DialogDescription>Use this form to publish a new recruitment drive.</DialogDescription>
            </DialogHeader>
            <div className="grid grid-cols-1 gap-3 py-2">
              <div className="space-y-1.5"><Label>Company</Label><Input value={form.company_name} onChange={e => setForm(prev => ({ ...prev, company_name: e.target.value }))} placeholder="Acme Corp" /></div>
              <div className="space-y-1.5"><Label>Role</Label><Input value={form.job_role} onChange={e => setForm(prev => ({ ...prev, job_role: e.target.value }))} placeholder="Software Engineer" /></div>
              <div className="space-y-1.5"><Label>Package (LPA)</Label><Input value={form.salary_package} onChange={e => setForm(prev => ({ ...prev, salary_package: e.target.value }))} placeholder="6.5" /></div>
              <div className="space-y-1.5"><Label>Min CGPA</Label><Input value={form.min_cgpa} onChange={e => setForm(prev => ({ ...prev, min_cgpa: e.target.value }))} placeholder="7" /></div>
              <div className="space-y-1.5"><Label>Application deadline</Label><Input type="date" value={form.last_date} onChange={e => setForm(prev => ({ ...prev, last_date: e.target.value }))} /></div>
              <div className="space-y-1.5"><Label>External Application Link (Optional)</Label><Input value={form.application_link} onChange={e => setForm(prev => ({ ...prev, application_link: e.target.value }))} placeholder="https://..." /></div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
              <Button onClick={onCreateDrive} disabled={submitting}>Create</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      ) : undefined}
    >
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {drives.map(d => {
          const eligibility = role === "student" ? canApply(d) : { ok: true };
          return (
            <Card key={d.id} className="p-5 flex flex-col gap-3 hover:shadow-md hover:border-accent/40 transition">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="h-11 w-11 rounded-md bg-primary text-primary-foreground grid place-items-center font-bold text-lg">{d.company_name.slice(0,2).toUpperCase()}</div>
                  <div>
                    <div className="font-semibold leading-tight">{d.company_name}</div>
                    <div className="text-xs text-muted-foreground">{d.job_role}</div>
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
                <div className="flex items-center gap-1.5"><IndianRupee className="h-3.5 w-3.5" /> {d.salary_package ?? "N/A"} LPA</div>
                <div className="flex items-center gap-1.5"><GraduationCap className="h-3.5 w-3.5" /> CGPA = {d.min_cgpa ?? 0}</div>
                <div className="flex items-center gap-1.5"><Building2 className="h-3.5 w-3.5" /> Departments {d.eligible_department_ids?.length ?? 0}</div>
                <div className="flex items-center gap-1.5"><Calendar className="h-3.5 w-3.5" /> {d.last_date ? new Date(d.last_date).toLocaleDateString() : "No deadline"}</div>
              </div>

              {role === "student" ? (
                <div className="mt-auto pt-2 border-t border-border flex items-center justify-between">
                  {eligibility.ok ? (
                    <span className="text-xs text-success flex items-center gap-1"><CheckCircle2 className="h-3.5 w-3.5" /> Eligible</span>
                  ) : (
                    <span className="text-xs text-destructive flex items-center gap-1" title={eligibility.reason}><XCircle className="h-3.5 w-3.5" /> Not eligible</span>
                  )}
                  <Button
                    size="sm"
                    disabled={!eligibility.ok || d.status !== "open" || submitting}
                    onClick={() => onApply(d.id, d.application_link)}
                  >
                    {d.status === "open" ? "Apply" : d.status === "upcoming" ? "Opens soon" : "Closed"}
                  </Button>
                </div>
              ) : (
                <div className="mt-auto pt-2 border-t border-border flex items-center justify-between text-xs text-muted-foreground">
                  <span>{d.eligible_department_ids?.length ?? 0} eligible dept(s)</span>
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
