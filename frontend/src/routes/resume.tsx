import { createFileRoute } from "@tanstack/react-router";
import { DashboardShell } from "@/components/DashboardShell";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { FileText, Upload, Trash2, Eye } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

export const Route = createFileRoute("/resume")({ component: ResumePage });

function ResumePage() {
  const [hasResume, setHasResume] = useState(true);

  return (
    <DashboardShell title="Resume" subtitle="Upload a single PDF (max 5 MB). Replaces your previous resume.">
      <div className="grid lg:grid-cols-3 gap-6">
        <Card className="p-6 lg:col-span-2">
          <div
            className="border-2 border-dashed border-border rounded-lg p-10 text-center hover:border-accent hover:bg-accent/5 transition cursor-pointer"
            onClick={() => { setHasResume(true); toast.success("Resume uploaded (demo)"); }}
          >
            <Upload className="h-8 w-8 mx-auto text-muted-foreground" />
            <div className="mt-3 font-medium">Drop your resume here, or click to browse</div>
            <div className="text-xs text-muted-foreground mt-1">PDF only · Max 5 MB</div>
          </div>

          {hasResume && (
            <div className="mt-5 flex items-center justify-between border border-border rounded-md p-4">
              <div className="flex items-center gap-3">
                <div className="h-11 w-11 rounded-md bg-secondary text-primary grid place-items-center"><FileText className="h-5 w-5" /></div>
                <div>
                  <div className="font-medium">Resume_v3.pdf</div>
                  <div className="text-xs text-muted-foreground">214 KB · uploaded 2 days ago</div>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <Button variant="ghost" size="sm"><Eye className="h-4 w-4 mr-1.5" /> Preview</Button>
                <Button variant="ghost" size="sm" onClick={() => { setHasResume(false); toast("Resume deleted (demo)"); }}>
                  <Trash2 className="h-4 w-4 mr-1.5" /> Delete
                </Button>
              </div>
            </div>
          )}
        </Card>

        <Card className="p-6">
          <h3 className="font-semibold mb-3">Resume tips</h3>
          <ul className="text-sm text-muted-foreground space-y-2.5">
            <li>• Keep it to a single page.</li>
            <li>• Lead with your strongest projects.</li>
            <li>• Quantify impact — numbers beat adjectives.</li>
            <li>• Use action verbs: built, shipped, improved.</li>
            <li>• Match keywords to the job description.</li>
          </ul>
          <div className="mt-4">
            <Badge variant="outline" className="border-success text-success bg-success/10">Resume score: 82/100</Badge>
          </div>
        </Card>
      </div>
    </DashboardShell>
  );
}
