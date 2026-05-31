import { ReactNode, useEffect, useState } from "react";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import {
  LayoutDashboard, Users, Briefcase, FileSpreadsheet, Bell, BarChart3,
  GraduationCap, Building2, FileText, UploadCloud, LogOut, ChevronDown, Search,
} from "lucide-react";
import { clearSession, getSession, type Role, type SessionUser, deptName, progName } from "@/lib/mock";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { useSearch } from "@/lib/searchContext";
import { Badge } from "@/components/ui/badge";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

interface NavItem { to: string; label: string; icon: React.ComponentType<{ className?: string }>; }

const navByRole: Record<Role, NavItem[]> = {
  dean: [
    { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { to: "/analytics", label: "Analytics", icon: BarChart3 },
    { to: "/departments", label: "Departments", icon: Building2 },
    { to: "/users", label: "Users", icon: Users },
    { to: "/drives", label: "Recruitment Drives", icon: Briefcase },
    { to: "/reports", label: "Reports", icon: FileText },
  ],
  tpo: [
    { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { to: "/students", label: "Students", icon: GraduationCap },
    { to: "/bulk-upload", label: "Bulk Upload", icon: UploadCloud },
    { to: "/drives", label: "Recruitment Drives", icon: Briefcase },
    { to: "/applications", label: "Applications", icon: FileSpreadsheet },
    { to: "/analytics", label: "Analytics", icon: BarChart3 },
  ],
  faculty: [
    { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { to: "/students", label: "Students", icon: GraduationCap },
    { to: "/drives", label: "Placement Drives", icon: Briefcase },
    { to: "/reports", label: "Reports", icon: FileText },
  ],
  student: [
    { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { to: "/profile", label: "My Profile", icon: Users },
    { to: "/resume", label: "Resume", icon: FileText },
    { to: "/drives", label: "Drives", icon: Briefcase },
    { to: "/applications", label: "Applications", icon: FileSpreadsheet },
    { to: "/notifications", label: "Notifications", icon: Bell },
  ],
};

export function DashboardShell({ children, title, subtitle, actions }: { children: ReactNode; title: string; subtitle?: string; actions?: ReactNode }) {
  const navigate = useNavigate();
  const [user, setUser] = useState<SessionUser | null>(null);
  const path = useRouterState({ select: s => s.location.pathname });

  useEffect(() => {
    const updateUser = () => {
      const s = getSession();
      if (!s) { navigate({ to: "/login" }); return; }
      setUser(s);
    };

    updateUser();
    window.addEventListener("gvp_session_changed", updateUser);
    return () => window.removeEventListener("gvp_session_changed", updateUser);
  }, [navigate]);

  if (!user) return null;
  const items = navByRole[user.role];

  const initials = user.name.split(" ").map(s => s[0]).slice(0,2).join("");

  return (
    <div className="flex min-h-screen w-full bg-background">
      {/* Sidebar */}
      <aside className="hidden md:flex w-64 flex-col bg-sidebar text-sidebar-foreground border-r border-sidebar-border">
        <div className="px-5 py-5 border-b border-sidebar-border">
          <Link to="/dashboard" className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-md bg-sidebar-primary text-sidebar-primary-foreground grid place-items-center font-bold">G</div>
            <div className="leading-tight">
              <div className="text-sm font-semibold tracking-wide">GVPCDPGC</div>
              <div className="text-[11px] text-sidebar-foreground/70">Placement Portal</div>
            </div>
          </Link>
        </div>
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          <div className="px-2 pb-2 text-[10px] font-semibold tracking-widest text-sidebar-foreground/50 uppercase">Workspace</div>
          {items.map(it => {
            const active = path === it.to;
            const Icon = it.icon;
            return (
              <Link
                key={it.to}
                to={it.to}
                className={`flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors ${
                  active
                    ? "bg-sidebar-primary text-sidebar-primary-foreground shadow-sm"
                    : "text-sidebar-foreground/85 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{it.label}</span>
              </Link>
            );
          })}
        </nav>
        <div className="p-3 border-t border-sidebar-border">
          <div className="rounded-md bg-sidebar-accent/40 p-3 text-xs text-sidebar-foreground/80">
            <div className="font-medium text-sidebar-foreground">Signed in as</div>
            <div className="mt-0.5 capitalize">{user.role}</div>
            <div className="text-sidebar-foreground/60 truncate">{deptName(user.departmentId ?? "")}</div>
          </div>
        </div>
      </aside>

      {/* Main */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 border-b border-border bg-card flex items-center gap-4 px-4 md:px-6 sticky top-0 z-10">
          <div className="md:hidden font-semibold">GVPCDPGC</div>
          <div className="flex-1 max-w-md hidden sm:block">
            <div className="relative">
              <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <HeaderSearch />
            </div>
          </div>
          <div className="ml-auto flex items-center gap-2">
            {user?.role === 'student' && (
              <Link to="/notifications">
                <Button variant="ghost" size="icon" className="relative">
                  <Bell className="h-5 w-5" />
                  <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-destructive" />
                </Button>
              </Link>
            )}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="flex items-center gap-2 rounded-md px-2 py-1.5 hover:bg-muted">
                  <Avatar className="h-8 w-8">
              {user.photoUrl ? (
                <AvatarImage src={user.photoUrl} alt={user.name} />
              ) : (
                <AvatarFallback className="bg-primary text-primary-foreground text-xs">{initials}</AvatarFallback>
              )}
            </Avatar>
                  <div className="hidden sm:block text-left">
                    <div className="text-sm font-medium leading-tight">{user.name}</div>
                    <div className="text-[11px] text-muted-foreground capitalize">{user.role} · {progName(user.programId ?? "")}</div>
                  </div>
                  <ChevronDown className="h-4 w-4 text-muted-foreground" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel>{user.email}</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={() => navigate({ to: "/profile" })}>Profile</DropdownMenuItem>
                <DropdownMenuItem onSelect={() => navigate({ to: "/login" })}>Switch role</DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={() => { clearSession(); navigate({ to: "/login" }); }}>
                  <LogOut className="h-4 w-4 mr-2" /> Sign out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        <main className="flex-1 p-4 md:p-8 max-w-[1400px] w-full mx-auto">
          <div className="flex flex-wrap items-end justify-between gap-3 mb-6">
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
                <Badge variant="secondary" className="capitalize">{user.role}</Badge>
              </div>
              {subtitle && <p className="text-sm text-muted-foreground mt-1">{subtitle}</p>}
            </div>
            {actions}
          </div>
          {children}
        </main>
      </div>
    </div>
  );
}

function HeaderSearch() {
  const { query, setQuery } = useSearch();
  return (
    <Input
      className="pl-9 h-9 bg-muted/40"
      placeholder="Search students, drives, companies…"
      value={query}
      onChange={(e) => setQuery(e.target.value)}
    />
  );
}
