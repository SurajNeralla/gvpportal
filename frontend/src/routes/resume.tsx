import { createFileRoute } from "@tanstack/react-router";
import { DashboardShell } from "@/components/DashboardShell";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { FileText, Upload, Trash2, Eye, Download } from "lucide-react";
import { ChangeEvent, DragEvent, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { deleteResume, getStudentProfile, uploadResume } from "@/lib/api";

interface StudentProfile {
  id: number;
  full_name?: string | null;
  cgpa?: number | null;
  phone?: string | null;
  resume_path?: string | null;
  resume_url?: string | null;
}

export const Route = createFileRoute("/resume")({ component: ResumePage });

function ResumePage() {
  const apiBase = import.meta.env.VITE_API_URL ?? "";
  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const resolveRemoteUrl = (path: string | null) => {
    if (!path) return null;
    return path.startsWith("http") ? path : `${apiBase}${path}`;
  };

  useEffect(() => {
    let mounted = true;
    getStudentProfile()
      .then((data) => {
        if (mounted) setProfile(data as StudentProfile);
      })
      .catch(() => toast.error("Unable to load resume details."))
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const resumeScore = useMemo(() => {
    if (!profile) return 0;
    let score = profile.resume_url ? 60 : 20;
    if (profile.cgpa != null) {
      score += Math.min(30, Math.round(profile.cgpa * 10));
    }
    if (profile.full_name) score += 5;
    if (profile.phone) score += 5;
    return Math.min(100, score);
  }, [profile]);

  const resumeUrl = resolveRemoteUrl(profile?.resume_url ?? null);
  const resumeFileName = resumeUrl?.split("/").pop() ?? "resume.pdf";

  const handleUpload = async (file: File) => {
    if (file.type !== "application/pdf") {
      toast.error("Please upload a PDF file.");
      return;
    }
    if (!profile) {
      toast.error("Student profile not loaded yet.");
      return;
    }

    setUploading(true);
    try {
      const result = await uploadResume(profile.id, file);
      setProfile((current) => current ? { ...current, resume_path: result.resume_path, resume_url: result.resume_url } : current);
      toast.success("Resume uploaded successfully.");
    } catch (error: any) {
      toast.error(error?.message ?? "Upload failed.");
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async () => {
    if (!profile) return;
    setDeleting(true);
    try {
      await deleteResume(profile.id);
      setProfile((current) => current ? { ...current, resume_path: null, resume_url: null } : current);
      toast.success("Resume deleted.");
    } catch (error: any) {
      toast.error(error?.message ?? "Delete failed.");
    } finally {
      setDeleting(false);
    }
  };

  const handleDownload = async () => {
    if (!resumeUrl) return;
    setDownloading(true);
    try {
      const response = await fetch(resumeUrl);
      if (!response.ok) {
        throw new Error("Unable to download resume.");
      }
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = resumeFileName;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch (error: any) {
      toast.error(error?.message ?? "Download failed.");
    } finally {
      setDownloading(false);
    }
  };

  const openFilePicker = () => {
    fileInputRef.current?.click();
  };

  const handleFileInputChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) await handleUpload(file);
    event.target.value = "";
  };

  const handleDrop = async (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    const file = event.dataTransfer.files?.[0];
    if (file) await handleUpload(file);
  };

  const handleDragOver = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
  };

  return (
    <DashboardShell title="Resume" subtitle="Upload a single PDF (max 5 MB). Replaces your previous resume.">
      <div className="grid lg:grid-cols-3 gap-6">
        <Card className="p-6 lg:col-span-2">
          <div
            className="border-2 border-dashed border-border rounded-lg p-10 text-center hover:border-accent hover:bg-accent/5 transition cursor-pointer"
            onClick={openFilePicker}
            onDrop={handleDrop}
            onDragOver={handleDragOver}
          >
            <input
              type="file"
              accept="application/pdf"
              className="hidden"
              ref={fileInputRef}
              onChange={handleFileInputChange}
            />
            <Upload className="h-8 w-8 mx-auto text-muted-foreground" />
            <div className="mt-3 font-medium">Drop your resume here, or click to browse</div>
            <div className="text-xs text-muted-foreground mt-1">PDF only · Max 5 MB</div>
            {uploading && <div className="text-xs text-muted-foreground mt-3">Uploading resume...</div>}
          </div>

          {resumeUrl ? (
            <div className="mt-5 flex flex-col gap-4 border border-border rounded-md p-4 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex items-center gap-3">
                <div className="h-11 w-11 rounded-md bg-secondary text-primary grid place-items-center"><FileText className="h-5 w-5" /></div>
                <div>
                  <div className="font-medium">{resumeFileName}</div>
                  <div className="text-xs text-muted-foreground">PDF uploaded and available for preview / download.</div>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Button variant="ghost" size="sm" asChild>
                  <a href={resumeUrl} target="_blank" rel="noreferrer">
                    <Eye className="h-4 w-4 mr-1.5" /> Preview
                  </a>
                </Button>
                <Button variant="ghost" size="sm" onClick={handleDownload} disabled={downloading}>
                  <Download className="h-4 w-4 mr-1.5" /> {downloading ? "Downloading..." : "Download"}
                </Button>
                <Button variant="ghost" size="sm" onClick={handleDelete} disabled={deleting}>
                  <Trash2 className="h-4 w-4 mr-1.5" /> Delete
                </Button>
              </div>
            </div>
          ) : (
            !loading && (
              <div className="mt-5 rounded-md border border-border bg-muted/50 p-4 text-sm text-muted-foreground">
                No resume uploaded yet. Use the upload area above to add your resume.
              </div>
            )
          )}
        </Card>

        <Card className="p-6">
          <h3 className="font-semibold mb-3">Resume tips</h3>
          <ul className="text-sm text-muted-foreground space-y-2.5">
            <li>• Keep it to a single page.</li>
            <li>• Lead with your strongest projects and internships.</li>
            <li>• Quantify impact using numbers.</li>
            <li>• Use consistent formatting and action verbs.</li>
            <li>• Keep headings clear and easy to scan.</li>
          </ul>
          <div className="mt-4">
            <Badge variant="outline" className="border-success text-success bg-success/10">
              Resume score: {resumeScore}/100
            </Badge>
          </div>
        </Card>
      </div>
    </DashboardShell>
  );
}
