import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { DashboardShell } from "@/components/DashboardShell";
import { getSession } from "@/lib/mock";
import { getUsers, getDepartments } from "@/lib/api";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Plus } from "lucide-react";

export const Route = createFileRoute("/users")({ component: UsersPage });

function UsersPage() {
  const session = getSession();
  const [users, setUsers] = useState<any[]>([]);
  const [departments, setDepartments] = useState<any[]>([]);

  useEffect(() => {
    const load = async () => {
      const [userData, departmentData] = await Promise.all([getUsers(), getDepartments()]);
      setUsers(userData ?? []);
      setDepartments(departmentData ?? []);
    };
    load();
  }, []);

  const deptName = (id: number) => departments.find(d => d.id === id)?.name ?? String(id);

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
            {users.map(u => {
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
                  <TableCell className="text-sm">{u.department_id ? deptName(u.department_id) : "—"}</TableCell>
                  <TableCell>
                    <Badge className="bg-success text-success-foreground">Active</Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <Button size="sm" variant="ghost">Permissions</Button>
                    <Button size="sm" variant="ghost">Disable</Button>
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
