import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { COLLEGE_DOMAIN, type Role } from "@/lib/mock";
import { login } from "@/lib/api";
import { subscribeToPushNotifications } from "@/lib/push";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import {
  BookOpen,
  Building2,
  ChevronRight,
  GraduationCap,
  Landmark,
  Lock,
  Mail,
  MapPin,
  ShieldCheck,
  Users,
} from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [
      { title: "Sign in - GVPCDPGC Placement Portal" },
      { name: "description", content: "Modern glassmorphism placement portal for GVPCDPGC, Visakhapatnam." },
    ],
  }),
  component: LoginPage,
});

const roleCards: { role: Role | "alumni"; icon: React.ComponentType<{ className?: string }>; title: string; desc: string }[] = [
  { role: "student", icon: GraduationCap, title: "Student", desc: "Apply for drives, manage profile & resume." },
  { role: "faculty", icon: BookOpen,      title: "Faculty", desc: "Monitor department students & progress." },
  { role: "tpo",     icon: Building2,     title: "TPO",     desc: "Create drives, manage applications." },
  { role: "dean",    icon: ShieldCheck,   title: "Dean",    desc: "Program-level analytics & administration." },
  { role: "alumni",  icon: Users,         title: "Alumni",  desc: "Share experiences & network with students." },
];

function LoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  async function quickLogin(role: Role | "alumni") {
    const credentials: Record<string, {email: string, password: string}> = {
      dean: { email: "dean@gvpcdpgc.edu.in", password: "Dean1234!" },
      tpo: { email: "tpo@gvpcdpgc.edu.in", password: "Tpo1234!" },
      faculty: { email: "faculty@gvpcdpgc.edu.in", password: "Faculty123!" },
      student: { email: "student1@gvpcdpgc.edu.in", password: "Student123!" },
      alumni: { email: "alumni@gvpcdpgc.edu.in", password: "Alumni123!" },
    };
    try {
      setBusy(true);
      const session = await login(credentials[role].email, credentials[role].password);
      toast.success(`Signed in as ${role}`);
      if (role === "student") {
        subscribeToPushNotifications();
      }
      if (session.is_alumni) {
        navigate({ to: "/alumni" });
      } else {
        navigate({ to: "/dashboard" });
      }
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
    if (password.length < 6) {
      toast.error("Password must be at least 6 characters.");
      return;
    }
    setBusy(true);
    try {
      const session = await login(email, password);
      toast.success("Signed in successfully");
      subscribeToPushNotifications();
      if (session.is_alumni) {
        navigate({ to: "/alumni" });
      } else {
        navigate({ to: "/dashboard" });
      }
    } catch (error) {
      toast.error(String(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className='min-h-screen bg-[#e7edf8] px-4 py-6 sm:px-6 lg:px-8 lg:py-8'>
      <div className="mx-auto grid min-h-[calc(100vh-3rem)] max-w-[1360px] overflow-hidden rounded-[26px] bg-white shadow-[0_20px_60px_-20px_rgba(15,35,80,0.45)] lg:grid-cols-[1.08fr_1fr]">
        <div className="relative h-[420px] overflow-hidden lg:h-auto">
          <div className="absolute inset-0 overflow-hidden">
            <img
              src="/images/campus-bg.jpeg"
              alt=""
              aria-hidden="true"
              className="h-full w-full scale-[1.04] object-cover object-center brightness-[0.9] contrast-105"
            />
          </div>
          <div className="absolute inset-0 bg-gradient-to-b from-[#123e914f] via-[#11367052] to-[#0a255579]" />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_14%,rgba(160,206,255,0.12),transparent_52%)]" />

          <div className="relative z-10 flex h-full flex-col justify-between p-6 text-white sm:p-8 lg:p-10">
            <div className="space-y-8">
              <div className="flex items-center gap-4">
                <img
                  src="/images/gvp-logo.jpeg"
                  alt="GVPCDPGC Logo"
                  className="h-[68px] w-[68px] rounded-full border border-white/45 object-cover shadow-lg"
                />
                <div>
                  <p className="font-['Poppins'] text-[31px] font-semibold leading-none tracking-tight">GVPCDPGC</p>
                  <p className="mt-1 text-sm text-white/90">Visakhapatnam</p>
                </div>
              </div>

              <div className="max-w-[500px] space-y-4">
                <h1 className="font-['Poppins'] text-4xl font-semibold leading-[1.15] tracking-tight lg:text-5xl">
                  The placement command center for our college.
                </h1>
                <p className="max-w-[500px] text-base leading-relaxed text-white/88">
                  One platform for students, faculty, TPOs and the Dean - drives, eligibility, applications, resumes and analytics, all in one place.
                </p>
              </div>
            </div>

            <div className="space-y-5">
              <div className="grid grid-cols-3 gap-3 sm:gap-4">
                {[
                  { icon: Landmark, num: "19", label: "Departments" },
                  { icon: GraduationCap, num: "5", label: "Programs" },
                  { icon: Users, num: "1.2K+", label: "Students" },
                ].map((stat) => {
                  const Icon = stat.icon;
                  return (
                    <Card
                      key={stat.label}
                      className="rounded-2xl border-white/20 bg-white/16 p-3 text-white shadow-none backdrop-blur-md sm:p-4"
                    >
                      <Icon className="h-4 w-4 text-white/80 sm:h-5 sm:w-5" />
                      <p className="mt-2 font-['Poppins'] text-3xl font-semibold leading-none">{stat.num}</p>
                      <p className="mt-2 text-sm text-white/88">{stat.label}</p>
                    </Card>
                  );
                })}
              </div>

              <div className="flex items-center gap-2 text-sm text-white/80">
                <MapPin className="h-4 w-4" />
                <span>Gayatri Vidya Parishad College for Degree and PG Courses</span>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-[#f7f8fb] p-4 sm:p-8 lg:p-10">
          <Card className="mx-auto w-full max-w-[640px] rounded-[24px] border border-[#e8ecf4] bg-white p-6 shadow-none sm:p-8">
            <div className="space-y-6">
              <div>
                <h2 className="font-['Poppins'] text-[46px] font-semibold leading-tight text-[#111c3b] sm:text-[52px]">
                  Welcome back
                </h2>
                <p className="mt-2 text-sm text-[#4a5671] sm:text-base">
                  Sign in with your <span className="font-semibold">{COLLEGE_DOMAIN}</span> email.
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="email" className="text-sm font-semibold text-[#17264c]">
                    College email
                  </Label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8995ad]" />
                    <Input
                      id="email"
                      type="email"
                      placeholder={`name${COLLEGE_DOMAIN}`}
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="h-12 rounded-xl border-[#d9deea] bg-white pl-10 text-[15px] text-[#1a2642] shadow-none placeholder:text-[#98a2b7] focus-visible:ring-[#224d9b]/35"
                      required
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="password" className="text-sm font-semibold text-[#17264c]">
                      Password
                    </Label>
                    <button
                      type="button"
                      className="text-xs font-medium text-[#2d4d87] transition-colors hover:text-[#163D8F]"
                      onClick={() => toast("Password reset link sent (demo).")}
                    >
                      Forgot password?
                    </button>
                  </div>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8995ad]" />
                    <Input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      placeholder="Enter your password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="h-12 rounded-xl border-[#d9deea] bg-white pl-10 pr-10 text-[15px] text-[#1a2642] shadow-none placeholder:text-[#98a2b7] focus-visible:ring-[#224d9b]/35"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-[#6b7690]"
                    >
                      {showPassword ? "Hide" : "Show"}
                    </button>
                  </div>
                </div>

                <Button
                  type="submit"
                  disabled={busy}
                  className="mt-2 h-12 w-full rounded-xl bg-[#0f2e74] text-base font-semibold text-white hover:bg-[#0d2968]"
                >
                  {busy ? "Signing in..." : "Sign in"}
                </Button>
              </form>

              <div className="space-y-1 text-center">
                <p className="text-sm text-[#6f7890]">Quick demo access</p>
                <p className="text-sm text-[#6f7890]">
                  Need a Dean account?{" "}
                  <button
                    type="button"
                    className="font-semibold text-[#26498b] hover:text-[#163D8F]"
                    onClick={() => navigate({ to: "/register" })}
                  >
                    Register here
                  </button>
                </p>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {roleCards.map((rc) => {
                  const Icon = rc.icon;
                  return (
                    <Card
                      key={rc.role}
                      onClick={() => quickLogin(rc.role)}
                      className="group cursor-pointer rounded-2xl border-[#e2e7f1] p-4 transition hover:border-[#c9d7f2] hover:bg-[#f8fbff]"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-3">
                          <div className="mt-0.5 grid h-9 w-9 place-items-center rounded-full bg-[#eef4ff] text-[#355b9f]">
                            <Icon className="h-[17px] w-[17px]" />
                          </div>
                          <div>
                            <p className="font-['Poppins'] text-base font-semibold text-[#1b2b4d]">{rc.title}</p>
                            <p className="mt-1 text-xs leading-relaxed text-[#6c7692]">{rc.desc}</p>
                          </div>
                        </div>
                        <ChevronRight className="h-4 w-4 text-[#9ba7bf] transition group-hover:text-[#3f5f9c]" />
                      </div>
                    </Card>
                  );
                })}
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
