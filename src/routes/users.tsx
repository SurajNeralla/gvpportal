import { createFileRoute } from "@tanstack/react-router";
import { DashboardShell } from "@/components/DashboardShell";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Plus } from "lucide-react";
import { departments, getSession } from "@/lib/mock";

export const Route = createFileRoute("/users")({ component: UsersPage });

const mockUsers = [
  { id: "1", name: "Mrs. K. Lakshmi", email: "lakshmi@gvpcdpgc.edu.in", role: "TPO",     dept: "ug-bca",    active: true },
  { id: "2", name: "Mr. P. Anand",    email: "anand@gvpcdpgc.edu.in",   role: "Faculty", dept: "ug-bca",    active: true },
  { id: "3", name: "Mr. S. Ramesh",   email: "ramesh@gvpcdpgc.edu.in",  role: "TPO",     dept: "ug-bsc-cs", active: true },
  { id: "4", name: "Ms. T. Priya",    email: "priya@gvpcdpgc.edu.in",   role: "Faculty", dept: "ug-bcom",   active: false },
  { id: "5", name: "Dr. M. Krishna",  email: "krishna@gvpcdpgc.edu.in", role: "Faculty", dept: "ug-bba",    active: true },
];

function UsersPage() {
  const session = getSession();
  const scopedDepts = session?.role === "dean" ? departments.filter(d => d.programId === session.programId).map(d => d.id) : departments.map(d => d.id);
  const rows = mockUsers.filter(u => scopedDepts.includes(u.dept));

  return (
    <DashboardShell
      title="Users"
      subtitle="Manage TPOs and faculty under your program."
      actions={<Button><Plus className="h-4 w-4 mr-2" /> Invite user</Button>}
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
            {rows.map(u => {
              const initials = u.name.split(" ").map(p => p[0]).slice(0,2).join("");
              return (
                <TableRow key={u.id}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <Avatar className="h-8 w-8"><AvatarFallback className="bg-secondary text-primary text-[11px]">{initials}</AvatarFallback></Avatar>
                      <div>
                        <div className="font-medium">{u.name}</div>
                        <div className="text-[11px] text-muted-foreground">{u.email}</div>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell><Badge variant="secondary">{u.role}</Badge></TableCell>
                  <TableCell className="text-sm">{departments.find(d => d.id === u.dept)?.name}</TableCell>
                  <TableCell>
                    {u.active ? <Badge className="bg-success text-success-foreground">Active</Badge> : <Badge variant="outline">Disabled</Badge>}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button size="sm" variant="ghost">Permissions</Button>
                    <Button size="sm" variant="ghost">{u.active ? "Disable" : "Enable"}</Button>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </Card>
    </DashboardShell>
  );
}
