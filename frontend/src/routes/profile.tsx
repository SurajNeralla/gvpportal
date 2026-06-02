import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { DashboardShell } from "@/components/DashboardShell";
import { getSession, setSession } from "@/lib/mock";
import { getStudentProfile, uploadStudentPhoto, updateStudentProfile } from "@/lib/api";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Progress } from "@/components/ui/progress";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";

export const Route = createFileRoute("/profile")({ component: ProfilePage });

function ProfilePage() {
  const session = getSession();
  const apiBase = import.meta.env.VITE_API_URL ?? "";
  const [profile, setProfile] = useState<any>(null);
  const [formState, setFormState] = useState({
    full_name: "",
    phone: "",
    cgpa: "",
    date_of_birth: "",
    tenth_percentage: "",
    twelfth_percentage: "",
    semester: "",
    backlogs: "",
    skills: "",
    projects: "",
  });
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [previewPhoto, setPreviewPhoto] = useState<string | null>(null);
  const [selectedPhoto, setSelectedPhoto] = useState<File | null>(null);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const resolveRemoteUrl = (path: string | null) => {
    if (!path) return null;
    return path.startsWith("http") ? path : `${apiBase}${path}`;
  };

  useEffect(() => {
    const load = async () => {
      try {
        const data = await getStudentProfile();
        setProfile(data);
        setFormState({
          full_name: data.full_name ?? "",
          phone: data.phone ?? "",
          cgpa: data.cgpa != null ? String(data.cgpa) : "",
          date_of_birth: data.date_of_birth ?? "",
          tenth_percentage: data.tenth_percentage != null ? String(data.tenth_percentage) : "",
          twelfth_percentage: data.twelfth_percentage != null ? String(data.twelfth_percentage) : "",
          semester: data.semester != null ? String(data.semester) : "",
          backlogs: data.backlogs != null ? String(data.backlogs) : "",
          skills: data.skills ?? "",
          projects: data.projects ?? "",
        });
        setPhotoUrl(resolveRemoteUrl(data.photo_url ?? null));
      } catch (error) {
        console.error(error);
      }
    };
    load();
  }, []);

  useEffect(() => {
    if (profile?.photo_url) {
      setPhotoUrl(resolveRemoteUrl(profile.photo_url));
    }
  }, [profile]);

  const handlePhotoFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Please choose a valid image file.");
      return;
    }
    if (previewPhoto) {
      URL.revokeObjectURL(previewPhoto);
    }
    setSelectedPhoto(file);
    setPreviewPhoto(URL.createObjectURL(file));
  };

  const handleUploadPhoto = async () => {
    if (!selectedPhoto) return;
    setUploadingPhoto(true);
    try {
      const result = await uploadStudentPhoto(profile.id, selectedPhoto);
      const remoteUrl = resolveRemoteUrl(result.photo_url ?? null);
      setPhotoUrl(remoteUrl);
      setSelectedPhoto(null);
      setPreviewPhoto(null);
      const session = getSession();
      if (session) {
        setSession({ ...session, photoUrl: remoteUrl });
      }
      toast.success("Profile photo uploaded.");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Upload failed.";
      toast.error(message);
    } finally {
      setUploadingPhoto(false);
    }
  };

  const completion = useMemo(() => {
    const fields = [
      formState.full_name.trim() !== "",
      formState.phone.trim() !== "",
      formState.cgpa.trim() !== "",
      formState.date_of_birth.trim() !== "",
      formState.tenth_percentage.trim() !== "",
      formState.twelfth_percentage.trim() !== "",
      formState.semester.trim() !== "",
      formState.backlogs.trim() !== "",
      formState.skills.trim() !== "",
      formState.projects.trim() !== "",
      Boolean(photoUrl),
      Boolean(profile?.resume_path),
    ];
    return Math.round((fields.filter(Boolean).length / fields.length) * 100);
  }, [formState, photoUrl, profile?.resume_path]);

  const handleSaveChanges = async () => {
    setSavingProfile(true);
    try {
      const cgpaValue = formState.cgpa.trim() ? Number(formState.cgpa) : null;
      const tenthValue = formState.tenth_percentage.trim() ? Number(formState.tenth_percentage) : null;
      const twelfthValue = formState.twelfth_percentage.trim() ? Number(formState.twelfth_percentage) : null;
      const semesterValue = formState.semester.trim() ? Number(formState.semester) : null;
      const backlogsValue = formState.backlogs.trim() ? Number(formState.backlogs) : null;
      if (formState.cgpa.trim() && Number.isNaN(cgpaValue)) {
        toast.error("CGPA must be a valid number.");
        setSavingProfile(false);
        return;
      }
      if (formState.tenth_percentage.trim() && Number.isNaN(tenthValue)) {
        toast.error("10th % must be a valid number.");
        setSavingProfile(false);
        return;
      }
      if (formState.twelfth_percentage.trim() && Number.isNaN(twelfthValue)) {
        toast.error("12th % must be a valid number.");
        setSavingProfile(false);
        return;
      }
      if (formState.semester.trim() && Number.isNaN(semesterValue)) {
        toast.error("Semester must be a valid whole number.");
        setSavingProfile(false);
        return;
      }
      if (formState.backlogs.trim() && Number.isNaN(backlogsValue)) {
        toast.error("Backlogs must be a valid whole number.");
        setSavingProfile(false);
        return;
      }

      const result = await updateStudentProfile({
        full_name: formState.full_name.trim() || null,
        phone: formState.phone.trim() || null,
        cgpa: cgpaValue,
        date_of_birth: formState.date_of_birth.trim() || null,
        tenth_percentage: tenthValue,
        twelfth_percentage: twelfthValue,
        semester: semesterValue,
        backlogs: backlogsValue,
        skills: formState.skills.trim() || null,
        projects: formState.projects.trim() || null,
      });

      setProfile(result);
      setFormState({
        full_name: result.full_name ?? "",
        phone: result.phone ?? "",
        cgpa: result.cgpa != null ? String(result.cgpa) : "",
        date_of_birth: result.date_of_birth ?? "",
        tenth_percentage: result.tenth_percentage != null ? String(result.tenth_percentage) : "",
        twelfth_percentage: result.twelfth_percentage != null ? String(result.twelfth_percentage) : "",
        semester: result.semester != null ? String(result.semester) : "",
        backlogs: result.backlogs != null ? String(result.backlogs) : "",
        skills: result.skills ?? "",
        projects: result.projects ?? "",
      });

      const session = getSession();
      if (session) {
        setSession({ ...session, name: result.full_name ?? session.name });
      }

      toast.success("Profile saved.");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Save failed.";
      toast.error(message);
    } finally {
      setSavingProfile(false);
    }
  };

  if (!profile) return null;

  const initials = `${profile.full_name ?? profile.email}`.split(" ").map((p: string) => p[0]).slice(0,2).join("");

  return (
    <DashboardShell title="My Profile" subtitle="Keep your academic and contact information up to date.">
      <div className="grid lg:grid-cols-3 gap-6">
        <Card className="p-6 lg:col-span-1 flex flex-col items-center text-center">
          <Avatar className="h-24 w-24">
            {previewPhoto || photoUrl ? (
              <AvatarImage src={previewPhoto ?? photoUrl ?? undefined} alt="Profile photo" />
            ) : (
              <AvatarFallback className="bg-primary text-primary-foreground text-xl">{initials}</AvatarFallback>
            )}
          </Avatar>
          <div className="mt-3 font-semibold text-lg">{profile.full_name ?? profile.email}</div>
          <div className="text-sm text-muted-foreground">{profile.email}</div>
          <div className="mt-4 flex flex-col items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="hidden"
              onChange={handlePhotoFileSelect}
            />
            <div className="flex flex-wrap items-center justify-center gap-2">
              <Button variant="outline" onClick={() => fileInputRef.current?.click()}>
                {selectedPhoto ? "Choose another photo" : "Choose photo"}
              </Button>
              {selectedPhoto ? (
                <Button onClick={handleUploadPhoto} disabled={uploadingPhoto}>
                  {uploadingPhoto ? "Uploading..." : "Upload photo"}
                </Button>
              ) : null}
            </div>
            <p className="text-xs text-muted-foreground">PNG, JPG or WEBP. Max 2MB.</p>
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
              <Field
                label="Full name"
                value={formState.full_name}
                onChange={(e) => setFormState({ ...formState, full_name: e.target.value })}
              />
              <Field label="Roll number" defaultValue={profile.roll_number ?? ""} disabled />
              <Field
                label="Phone"
                value={formState.phone}
                onChange={(e) => setFormState({ ...formState, phone: e.target.value })}
              />
              <Field
                label="Date of birth"
                type="date"
                value={formState.date_of_birth}
                onChange={(e) => setFormState({ ...formState, date_of_birth: e.target.value })}
              />
            </div>
          </section>
          <section>
            <h3 className="font-semibold mb-3">Academic</h3>
            <div className="grid sm:grid-cols-3 gap-4">
              <Field
                label="CGPA"
                value={formState.cgpa}
                onChange={(e) => setFormState({ ...formState, cgpa: e.target.value })}
              />
              <Field
                label="10th %"
                value={formState.tenth_percentage}
                onChange={(e) => setFormState({ ...formState, tenth_percentage: e.target.value })}
              />
              <Field
                label="12th %"
                value={formState.twelfth_percentage}
                onChange={(e) => setFormState({ ...formState, twelfth_percentage: e.target.value })}
              />
              <Field
                label="Semester"
                value={formState.semester}
                onChange={(e) => setFormState({ ...formState, semester: e.target.value })}
              />
              <Field
                label="Backlogs"
                value={formState.backlogs}
                onChange={(e) => setFormState({ ...formState, backlogs: e.target.value })}
              />
            </div>
          </section>
          <section>
            <h3 className="font-semibold mb-3">Skills & projects</h3>
            <div className="space-y-3">
              <div>
                <Label>Skills (comma separated)</Label>
                <Input
                  value={formState.skills}
                  onChange={(e) => setFormState({ ...formState, skills: e.target.value })}
                  className="mt-1.5"
                />
              </div>
              <div>
                <Label>Projects</Label>
                <Textarea
                  rows={4}
                  value={formState.projects}
                  onChange={(e) => setFormState({ ...formState, projects: e.target.value })}
                  className="mt-1.5"
                />
              </div>
            </div>
          </section>
          <div className="flex justify-end gap-2">
            <Button variant="outline">Cancel</Button>
            <Button onClick={handleSaveChanges} disabled={savingProfile}>
              {savingProfile ? "Saving..." : "Save changes"}
            </Button>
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
