import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { COLLEGE_DOMAIN, type Role } from "@/lib/mock";
import { login } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { GraduationCap, ShieldCheck, Building2, BookOpen } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [
      { title: "Sign in — GVPCDPGC Placement Portal" },
      { name: "description", content: "Secure sign-in for students, faculty, TPO, and Dean of GVPCDPGC, Visakhapatnam." },
    ],
  }),
  component: LoginPage,
});

const roleCards: { role: Role; icon: React.ComponentType<{ className?: string }>; title: string; desc: string }[] = [
  { role: "student", icon: GraduationCap, title: "Student", desc: "Apply for drives, manage profile & resume." },
  { role: "faculty", icon: BookOpen,      title: "Faculty", desc: "Monitor department students & progress." },
  { role: "tpo",     icon: Building2,     title: "TPO",     desc: "Create drives, manage applications." },
  { role: "dean",    icon: ShieldCheck,   title: "Dean",    desc: "Program-level analytics & administration." },
];

function LoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  async function quickLogin(role: Role) {
    const credentials = {
      dean: { email: "dean@gvpcdpgc.edu.in", password: "Dean1234!" },
      tpo: { email: "tpo@gvpcdpgc.edu.in", password: "Tpo1234!" },
      faculty: { email: "faculty@gvpcdpgc.edu.in", password: "Faculty123!" },
      student: { email: "student1@gvpcdpgc.edu.in", password: "Student123!" },
    };
    try {
      setBusy(true);
      await login(credentials[role].email, credentials[role].password);
      toast.success(`Signed in as ${role}`);
      navigate({ to: "/dashboard" });
    } catch (error) {
      toast.error(String(error));
    } finally {
      setBusy(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email.endsWith(COLLEGE_DOMAIN)) {
      toast.error(`Only ${COLLEGE_DOMAIN} emails are allowed.`);
      return;
    }
    if (password.length < 6) { toast.error("Password must be at least 6 characters."); return; }
    setBusy(true);
    try {
      await login(email, password);
      toast.success("Signed in successfully");
      navigate({ to: "/dashboard" });
    } catch (error) {
      toast.error(String(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen grid lg:grid-cols-2">
      {/* Brand panel */}
      <div className="hidden lg:flex relative bg-primary text-primary-foreground p-10 flex-col justify-between overflow-hidden">
        <div className="absolute inset-0 opacity-30 [background-image:radial-gradient(circle_at_20%_20%,oklch(0.58_0.12_250)_0,transparent_40%),radial-gradient(circle_at_80%_70%,oklch(0.7_0.1_220)_0,transparent_45%)]" />
        <div className="relative">
          <div className="flex items-center gap-3">
            <div className="h-11 w-11 rounded-lg bg-primary-foreground/10 grid place-items-center font-bold text-lg backdrop-blur">G</div>
            <div>
              <div className="font-semibold">GVPCDPGC</div>
              <div className="text-xs opacity-80">Visakhapatnam</div>
            </div>
          </div>
        </div>
        <div className="relative space-y-6">
          <h1 className="text-4xl font-semibold leading-tight tracking-tight">
            The placement command center for our college.
          </h1>
          <p className="text-primary-foreground/80 max-w-md">
            One platform for students, faculty, TPOs and the Dean — drives, eligibility,
            applications, resumes and analytics, all in one place.
          </p>
          <div className="grid grid-cols-3 gap-4 max-w-md">
            {[["19","Departments"],["5","Programs"],["1.2k+","Students"]].map(([n,l]) => (
              <div key={l} className="rounded-lg bg-primary-foreground/10 backdrop-blur p-4">
                <div className="text-2xl font-semibold">{n}</div>
                <div className="text-xs opacity-80">{l}</div>
              </div>
            ))}
          </div>
        </div>
        <div className="relative text-xs opacity-70">© Gayatri Vidya Parishad College for Degree & PG Courses</div>
      </div>

      {/* Form panel */}
      <div className="flex items-center justify-center p-6 sm:p-10 bg-background">
        <div className="w-full max-w-md">
          <div className="lg:hidden flex items-center gap-2 mb-6">
            <div className="h-9 w-9 rounded-md bg-primary text-primary-foreground grid place-items-center font-bold">G</div>
            <div className="font-semibold">GVPCDPGC Placement Portal</div>
          </div>
          <h2 className="text-2xl font-semibold tracking-tight">Welcome back</h2>
          <p className="text-sm text-muted-foreground mt-1">
            Sign in with your <span className="font-medium text-foreground">{COLLEGE_DOMAIN}</span> email.
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="email">College email</Label>
              <Input id="email" type="email" placeholder={`name${COLLEGE_DOMAIN}`} value={email} onChange={e => setEmail(e.target.value)} required />
            </div>
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="password">Password</Label>
                <button type="button" className="text-xs text-accent hover:underline" onClick={() => toast("Password reset link sent (demo).")}>
                  Forgot password?
                </button>
              </div>
              <Input id="password" type="password" value={password} onChange={e => setPassword(e.target.value)} required />
            </div>
            <Button type="submit" className="w-full" disabled={busy}>
              {busy ? "Signing in…" : "Sign in"}
            </Button>
            <Button type="button" variant="outline" className="w-full" onClick={() => toast("Google sign-in (demo) — restricted to college domain.")}>
              <svg className="h-4 w-4 mr-2" viewBox="0 0 24 24"><path fill="currentColor" d="M21.35 11.1H12v2.9h5.35c-.23 1.5-1.7 4.4-5.35 4.4-3.22 0-5.85-2.66-5.85-5.95s2.63-5.95 5.85-5.95c1.83 0 3.06.78 3.76 1.45l2.56-2.47C16.84 3.92 14.62 3 12 3 6.98 3 3 6.98 3 12s3.98 9 9 9c5.2 0 8.65-3.65 8.65-8.78 0-.59-.07-1.05-.3-1.12z"/></svg>
              Continue with Google
            </Button>
          </form>

          <div className="my-6 flex items-center gap-3 text-xs text-muted-foreground">
            <div className="h-px flex-1 bg-border" /> Quick demo access <div className="h-px flex-1 bg-border" />
          </div>

          <div className="mb-4 text-sm text-center text-muted-foreground">
            Need a Dean account? <button type="button" className="font-medium text-accent hover:underline" onClick={() => navigate({ to: "/register" })}>Register here</button>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            {roleCards.map(rc => {
              const Icon = rc.icon;
              return (
                <Card key={rc.role} onClick={() => quickLogin(rc.role)} className="p-3 cursor-pointer hover:border-accent hover:shadow-sm transition group">
                  <div className="flex items-center gap-2 mb-1">
                    <div className="h-8 w-8 rounded-md bg-secondary text-primary grid place-items-center group-hover:bg-accent group-hover:text-accent-foreground transition">
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="font-medium text-sm">{rc.title}</div>
                  </div>
                  <p className="text-[11px] text-muted-foreground leading-snug">{rc.desc}</p>
                </Card>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
