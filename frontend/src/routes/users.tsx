import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { DashboardShell } from "@/components/DashboardShell";
import { COLLEGE_DOMAIN, getSession } from "@/lib/mock";
import { createUser, getUsers, getDepartments } from "@/lib/api";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Plus, UserPlus, Users } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/users")({ component: UsersPage });

function UsersPage() {
  const session = getSession();
  const [users, setUsers] = useState<any[]>([]);
  const [departments, setDepartments] = useState<any[]>([]);
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [inviteRole, setInviteRole] = useState("TPO");
  const [inviteName, setInviteName] = useState("");
  const [inviteEmail, setInviteEmail] = useState("");
  const [invitePassword, setInvitePassword] = useState("");
  const [invitePasswordConfirm, setInvitePasswordConfirm] = useState("");
  const [inviteDeptId, setInviteDeptId] = useState<string>("");

  const programId = session?.programId ?? null;

  const filteredDepartments = useMemo(() => {
    if (!departments || !programId) return [];
    return departments.filter(d => String(d.program_id) === String(programId));
  }, [departments, programId]);

  useEffect(() => {
    const load = async () => {
      try {
        const [userData, departmentData] = await Promise.all([getUsers(), getDepartments()]);
        setUsers(userData ?? []);
        setDepartments(departmentData ?? []);
      } catch (error) {
        toast.error(String(error));
      }
    };
    load();
  }, []);

  const staffUsers = users.filter(u => u.role === "TPO" || u.role === "Faculty");
  const deptName = (id: number) => departments.find(d => d.id === id)?.name ?? String(id);

  const resetInviteForm = () => {
    setInviteRole("TPO");
    setInviteName("");
    setInviteEmail("");
    setInvitePassword("");
    setInvitePasswordConfirm("");
    setInviteDeptId("");
  };

  const handleCreateUser = async () => {
    if (!inviteName.trim()) {
      toast.error("Please enter a name.");
      return;
    }
    if (!inviteEmail.trim().endsWith(COLLEGE_DOMAIN)) {
      toast.error(`Email must end with ${COLLEGE_DOMAIN}`);
      return;
    }
    if (!invitePassword) {
      toast.error("Please enter a password.");
      return;
    }
    if (invitePassword.length < 6) {
      toast.error("Password must be at least 6 characters.");
      return;
    }
    if (invitePassword !== invitePasswordConfirm) {
      toast.error("Passwords do not match.");
      return;
    }
    if (!inviteDeptId) {
      toast.error("Please select a department.");
      return;
    }

    setSubmitting(true);
    try {
      await createUser({
        email: inviteEmail,
        password: invitePassword,
        full_name: inviteName,
        role: inviteRole,
        department_id: Number(inviteDeptId),
        program_id: Number(programId),
      });
      toast.success(`${inviteRole} created successfully.`);
      setOpen(false);
      resetInviteForm();
      const updatedUsers = await getUsers();
      setUsers(updatedUsers ?? []);
    } catch (error) {
      toast.error(String(error));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DashboardShell
      title="Users"
      subtitle="Manage TPOs and faculty under your program."
      actions={
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button><Plus className="h-4 w-4 mr-2" /> Invite user</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Invite TPO / Faculty</DialogTitle>
              <DialogDescription>
                Create a new department-level TPO or faculty account for your program.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-2">
              <div className="space-y-1.5">
                <Label htmlFor="invite_name">Full Name</Label>
                <Input id="invite_name" value={inviteName} onChange={e => setInviteName(e.target.value)} placeholder="Full name" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="invite_email">Email</Label>
                <Input id="invite_email" type="email" value={inviteEmail} onChange={e => setInviteEmail(e.target.value)} placeholder={`name${COLLEGE_DOMAIN}`} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="invite_password">Password</Label>
                <Input id="invite_password" type="password" value={invitePassword} onChange={e => setInvitePassword(e.target.value)} placeholder="Set a password for the user" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="invite_password_confirm">Confirm Password</Label>
                <Input id="invite_password_confirm" type="password" value={invitePasswordConfirm} onChange={e => setInvitePasswordConfirm(e.target.value)} placeholder="Confirm password" />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="invite_role">Role</Label>
                  <Select value={inviteRole} onValueChange={setInviteRole}>
                    <SelectTrigger id="invite_role" className="w-full">
                      <SelectValue placeholder="Select role" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="TPO">TPO</SelectItem>
                      <SelectItem value="Faculty">Faculty</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="invite_dept">Department</Label>
                  <Select value={inviteDeptId} onValueChange={setInviteDeptId}>
                    <SelectTrigger id="invite_dept" className="w-full">
                      <SelectValue placeholder="Select department" />
                    </SelectTrigger>
                    <SelectContent>
                      {filteredDepartments.map(dept => (
                        <SelectItem key={dept.id} value={String(dept.id)}>
                          {dept.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>
            <DialogFooter className="space-x-2">
              <Button type="button" variant="secondary" onClick={() => setOpen(false)} disabled={submitting}>
                Cancel
              </Button>
              <Button type="button" onClick={handleCreateUser} disabled={submitting}>
                {submitting ? "Inviting…" : "Invite"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      }
    >
      <Card>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Role</TableHead>
              <TableHead>Department</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {staffUsers.length > 0 ? staffUsers.map(u => {
              const initials = u.full_name?.split(" ").map((p: string) => p[0]).slice(0,2).join("") || u.email?.slice(0,2).toUpperCase();
              return (
                <TableRow key={u.id}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <Avatar className="h-8 w-8"><AvatarFallback className="bg-secondary text-primary text-[11px]">{initials}</AvatarFallback></Avatar>
                      <div>
                        <div className="font-medium">{u.full_name ?? u.email}</div>
                        <div className="text-[11px] text-muted-foreground">{u.email}</div>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell><Badge variant="secondary">{u.role}</Badge></TableCell>
                  <TableCell className="text-sm">{u.department_id ? deptName(u.department_id) : "�"}</TableCell>
                  <TableCell>
                    <Badge className="bg-success text-success-foreground">Active</Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <Button size="sm" variant="ghost">Permissions</Button>
                    <Button size="sm" variant="ghost">Disable</Button>
                  </TableCell>
                </TableRow>
              );
            }) : (
              <TableRow>
                <TableCell colSpan={5} className="text-center text-sm text-muted-foreground py-10">
                  No TPO or Faculty accounts found for your program.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </Card>
    </DashboardShell>
  );
}
