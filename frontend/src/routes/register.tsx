import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { getPrograms, register as registerDean } from "@/lib/api";
import { COLLEGE_DOMAIN } from "@/lib/mock";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";

export const Route = createFileRoute("/register")({
  head: () => ({
    meta: [
      { title: "Dean Registration — GVPCDPGC Placement Portal" },
      { name: "description", content: "Register a new Dean account for your program." },
    ],
  }),
  component: RegisterPage,
});

function RegisterPage() {
  const navigate = useNavigate();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [programId, setProgramId] = useState<string>("");
  const [programs, setPrograms] = useState<Array<{ id: number; name: string }>>([]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const loadPrograms = async () => {
      try {
        const data = await getPrograms();
        setPrograms(data ?? []);
      } catch (error) {
        toast.error(String(error));
      }
    };
    loadPrograms();
  }, []);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!fullName.trim()) {
      toast.error("Full name is required.");
      return;
    }
    if (!email.trim().endsWith(COLLEGE_DOMAIN)) {
      toast.error(`Please use a ${COLLEGE_DOMAIN} email address.`);
      return;
    }
    if (password.length < 6) {
      toast.error("Password must be at least 6 characters.");
      return;
    }
    if (!programId) {
      toast.error("Please select your program.");
      return;
    }

    setBusy(true);
    try {
      await registerDean({
        email,
        password,
        full_name: fullName,
        role: "Dean",
        program_id: Number(programId),
      });
      toast.success("Dean account created. Please log in.");
      navigate({ to: "/login" });
    } catch (error) {
      toast.error(String(error));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-4 py-10">
      <div className="w-full max-w-xl">
        <Card className="p-8 shadow-lg">
          <div className="mb-8 space-y-2">
            <h1 className="text-3xl font-semibold">Dean Registration</h1>
            <p className="text-sm text-muted-foreground">
              Create your Dean account for the program. Once registered, you can invite TPOs and faculty members.
            </p>
          </div>

          <form className="space-y-6" onSubmit={handleSubmit}>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="full_name">Full Name</Label>
                <Input id="full_name" value={fullName} onChange={e => setFullName(e.target.value)} placeholder="Your full name" required />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="email">College Email</Label>
                <Input id="email" type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder={`name${COLLEGE_DOMAIN}`} required />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="password">Password</Label>
              <Input id="password" type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="Choose a secure password" required />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="program">Program</Label>
              <Select value={programId} onValueChange={setProgramId}>
                <SelectTrigger id="program" className="w-full">
                  <SelectValue placeholder="Select a program" />
                </SelectTrigger>
                <SelectContent>
                  {programs.map(program => (
                    <SelectItem key={program.id} value={String(program.id)}>
                      {program.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <Button type="submit" className="w-full sm:w-auto" disabled={busy}>
                {busy ? "Registering…" : "Register as Dean"}
              </Button>
              <button type="button" className="text-sm text-accent hover:underline" onClick={() => navigate({ to: "/login" })}>
                Already have an account? Sign in
              </button>
            </div>
          </form>
        </Card>
      </div>
    </div>
  );
}
