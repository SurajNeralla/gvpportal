import { ReactNode, useEffect, useState } from "react";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import {
  LayoutDashboard,
  Users,
  Briefcase,
  FileSpreadsheet,
  Bell,
  BarChart3,
  GraduationCap,
  Building2,
  FileText,
  UploadCloud,
  LogOut,
  ChevronDown,
  MessageSquare,
  Library,
} from "lucide-react";
import { clearSession, getSession, type Role, type SessionUser, deptName, progName } from "@/lib/mock";
import { getApplications, getDrives, getMyApplications, getNotifications, getStudentProfile } from "@/lib/api";
import { AnnouncementTicker } from "@/components/AnnouncementTicker";
import { Footer } from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface NavItem {
  to: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const navByRole: Record<Role, NavItem[]> = {
  dean: [
    { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { to: "/analytics", label: "Analytics", icon: BarChart3 },
    { to: "/departments", label: "Departments", icon: Building2 },
    { to: "/users", label: "Users", icon: Users },
    { to: "/drives", label: "Recruitment Drives", icon: Briefcase },
    { to: "/reports", label: "Reports", icon: FileText },
    { to: "/chat", label: "Messages", icon: MessageSquare },
  ],
  tpo: [
    { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { to: "/students", label: "Students", icon: GraduationCap },
    { to: "/bulk-upload", label: "Bulk Upload", icon: UploadCloud },
    { to: "/drives", label: "Recruitment Drives", icon: Briefcase },
    { to: "/applications", label: "Applications", icon: FileSpreadsheet },
    { to: "/analytics", label: "Analytics", icon: BarChart3 },
    { to: "/chat", label: "Messages", icon: MessageSquare },
    { to: "/alumni", label: "Alumni Network", icon: Library },
  ],
  faculty: [
    { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { to: "/students", label: "Students", icon: GraduationCap },
    { to: "/drives", label: "Placement Drives", icon: Briefcase },
    { to: "/reports", label: "Reports", icon: FileText },
    { to: "/chat", label: "Messages", icon: MessageSquare },
  ],
  student: [
    { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { to: "/profile", label: "My Profile", icon: Users },
    { to: "/resume", label: "Resume", icon: FileText },
    { to: "/drives", label: "Drives", icon: Briefcase },
    { to: "/applications", label: "Applications", icon: FileSpreadsheet },
    { to: "/notifications", label: "Notifications", icon: Bell },
    { to: "/chat", label: "Messages", icon: MessageSquare },
    { to: "/alumni", label: "Alumni Network", icon: Library },
  ],
};

export function DashboardShell({
  children,
  title,
  subtitle,
  actions,
}: {
  children: ReactNode;
  title: string;
  subtitle?: string;
  actions?: ReactNode;
}) {
  const navigate = useNavigate();
  const [user, setUser] = useState<SessionUser | null>(null);
  const [announcementData, setAnnouncementData] = useState<{
    drives: any[];
    applications: any[];
    notifications: any[];
    profile: any | null;
  }>({
    drives: [],
    applications: [],
    notifications: [],
    profile: null,
  });
  const path = useRouterState({ select: (s) => s.location.pathname });

  useEffect(() => {
    const updateUser = () => {
      const s = getSession();
      if (!s) {
        navigate({ to: "/login" });
        return;
      }
      setUser(s);
    };

    updateUser();
    window.addEventListener("gvp_session_changed", updateUser);
    return () => window.removeEventListener("gvp_session_changed", updateUser);
  }, [navigate]);

  useEffect(() => {
    if (!user) return;
    let mounted = true;

    const loadAnnouncementData = async () => {
      const requests =
        user.role === "student"
          ? [getDrives(), getMyApplications(), getNotifications(), getStudentProfile()]
          : [getDrives(), getApplications(), getNotifications(), Promise.resolve(null)];

      const [drivesResult, applicationsResult, notificationsResult, profileResult] = await Promise.allSettled(requests);
      if (!mounted) return;

      setAnnouncementData({
        drives: drivesResult.status === "fulfilled" ? (drivesResult.value ?? []) : [],
        applications: applicationsResult.status === "fulfilled" ? (applicationsResult.value ?? []) : [],
        notifications: notificationsResult.status === "fulfilled" ? (notificationsResult.value ?? []) : [],
        profile: profileResult.status === "fulfilled" ? profileResult.value : null,
      });
    };

    loadAnnouncementData();
    return () => {
      mounted = false;
    };
  }, [user]);

  if (!user) return null;
  let items = navByRole[user.role];
  const showProfileMenuItem = user.role === "student";
  if (user.role === "student" && user.is_alumni) {
    items = [
      { to: "/alumni", label: "Alumni Network", icon: Library },
      { to: "/chat", label: "Messages", icon: MessageSquare },
      { to: "/profile", label: "My Profile", icon: Users },
    ];
  }
  const initials = user.name
    .split(" ")
    .map((s) => s[0])
    .slice(0, 2)
    .join("");

  return (
    <div className="flex min-h-screen w-full bg-background">
      <aside className="hidden w-64 flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground md:flex">
        <div className="border-b border-sidebar-border px-5 py-5">
          <Link to="/dashboard" className="flex flex-col items-start gap-3">
            <img
              src="/images/gvp-logo.png"
              alt="GVPCDPGC Logo"
              className="h-14 w-14 rounded-full object-contain"
            />
            <div className="leading-tight">
              <div className="text-sm font-semibold tracking-wide">GVPCDPGC</div>
              <div className="text-[11px] text-sidebar-foreground/70">Placement Portal</div>
            </div>
          </Link>
        </div>
        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          <div className="px-2 pb-2 text-[10px] font-semibold uppercase tracking-widest text-sidebar-foreground/50">
            Workspace
          </div>
          {items.map((it) => {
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
        <div className="border-t border-sidebar-border p-3">
          <div className="rounded-md bg-sidebar-accent/40 p-3 text-xs text-sidebar-foreground/80">
            <div className="font-medium text-sidebar-foreground">Signed in as</div>
            <div className="mt-0.5 capitalize">{user.role}</div>
            <div className="truncate text-sidebar-foreground/60">{deptName(user.departmentId ?? "")}</div>
          </div>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-10 flex h-16 items-center gap-4 border-b border-border bg-white px-4 md:px-6">
          <div className="font-semibold text-[#163D8F] md:hidden">GVPCDPGC</div>
          <div className="min-w-0 flex-1">
            <AnnouncementTicker
              role={user.role}
              drives={announcementData.drives}
              applications={announcementData.applications}
              notifications={announcementData.notifications}
              profile={announcementData.profile}
            />
          </div>
          <div className="ml-auto flex items-center gap-2">
            {user.role === "student" && (
              <Link to="/notifications">
                <Button variant="ghost" size="icon" className="relative">
                  <Bell className="h-5 w-5" />
                  <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-destructive" />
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
                      <AvatarFallback className="bg-primary text-xs text-primary-foreground">{initials}</AvatarFallback>
                    )}
                  </Avatar>
                  <div className="hidden text-left sm:block">
                    <div className="text-sm font-medium leading-tight">{user.name}</div>
                    <div className="text-[11px] capitalize text-muted-foreground">
                      {user.role} · {progName(user.programId ?? "")}
                    </div>
                  </div>
                  <ChevronDown className="h-4 w-4 text-muted-foreground" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel>{user.email}</DropdownMenuLabel>
                {showProfileMenuItem ? (
                  <>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onSelect={() => navigate({ to: "/profile" })}>My Profile</DropdownMenuItem>
                  </>
                ) : null}
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onSelect={() => {
                    clearSession();
                    navigate({ to: "/login" });
                  }}
                >
                  <LogOut className="mr-2 h-4 w-4" /> Sign out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1400px] flex-1 p-4 md:p-8">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
                <Badge variant="secondary" className="capitalize">
                  {user.role}
                </Badge>
              </div>
              {subtitle && <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>}
            </div>
            {actions}
          </div>
          {children}
        </main>
        <Footer />
      </div>
    </div>
  );
}
