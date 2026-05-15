import { createFileRoute } from "@tanstack/react-router";
import { DashboardShell } from "@/components/DashboardShell";
import { getSession, students, deptName, progName } from "@/lib/mock";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Progress } from "@/components/ui/progress";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";

export const Route = createFileRoute("/profile")({ component: ProfilePage });

function ProfilePage() {
  const session = getSession();
  const me = students.find(s => s.id === session?.id) ?? students[0];
  const initials = me.name.split(" ").map(p => p[0]).slice(0,2).join("");
  const completion = 78;

  return (
    <DashboardShell title="My Profile" subtitle="Keep your academic and contact information up to date.">
      <div className="grid lg:grid-cols-3 gap-6">
        <Card className="p-6 lg:col-span-1 flex flex-col items-center text-center">
          <Avatar className="h-24 w-24"><AvatarFallback className="bg-primary text-primary-foreground text-xl">{initials}</AvatarFallback></Avatar>
          <div className="mt-3 font-semibold text-lg">{me.name}</div>
          <div className="text-sm text-muted-foreground">{me.email}</div>
          <div className="mt-2 flex flex-wrap gap-1.5 justify-center">
            <Badge variant="secondary">{progName(me.programId)}</Badge>
            <Badge variant="outline">{deptName(me.departmentId)}</Badge>
          </div>
          <div className="w-full mt-6 text-left">
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="text-muted-foreground">Profile completion</span>
              <span className="font-medium">{completion}%</span>
            </div>
            <Progress value={completion} />
            <div className="text-[11px] text-muted-foreground mt-2">Add resume, projects and certifications to reach 100%.</div>
          </div>
        </Card>

        <Card className="p-6 lg:col-span-2 space-y-6">
          <section>
            <h3 className="font-semibold mb-3">Basic information</h3>
            <div className="grid sm:grid-cols-2 gap-4">
              <Field label="Full name" defaultValue={me.name} />
              <Field label="Roll number" defaultValue={me.rollNo} disabled />
              <Field label="Phone" defaultValue="+91 98765 43210" />
              <Field label="Date of birth" type="date" defaultValue="2003-08-12" />
            </div>
          </section>
          <section>
            <h3 className="font-semibold mb-3">Academic</h3>
            <div className="grid sm:grid-cols-3 gap-4">
              <Field label="CGPA" defaultValue={String(me.cgpa)} />
              <Field label="10th %" defaultValue="92.4" />
              <Field label="12th %" defaultValue="88.6" />
              <Field label="Semester" defaultValue={String(me.semester)} />
              <Field label="Backlogs" defaultValue={String(me.backlogs)} />
            </div>
          </section>
          <section>
            <h3 className="font-semibold mb-3">Skills & projects</h3>
            <div className="space-y-3">
              <div>
                <Label>Skills (comma separated)</Label>
                <Input defaultValue="React, TypeScript, Node.js, SQL, Python" className="mt-1.5" />
              </div>
              <div>
                <Label>Projects</Label>
                <Textarea rows={4} defaultValue="• Placement portal — full-stack platform with RBAC and analytics.&#10;• Inventory tracker — Node.js + Postgres." className="mt-1.5" />
              </div>
            </div>
          </section>
          <div className="flex justify-end gap-2">
            <Button variant="outline">Cancel</Button>
            <Button onClick={() => toast.success("Profile saved (demo)")}>Save changes</Button>
          </div>
        </Card>
      </div>
    </DashboardShell>
  );
}

function Field({ label, ...rest }: React.ComponentProps<typeof Input> & { label: string }) {
  return (
    <div className="space-y-1.5">
      <Label>{label}</Label>
      <Input {...rest} />
    </div>
  );
}
