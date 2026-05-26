import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { DashboardShell } from "@/components/DashboardShell";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { UploadCloud, FileSpreadsheet } from "lucide-react";
import { toast } from "sonner";
import { uploadStudentBulk } from "@/lib/api";

export const Route = createFileRoute("/bulk-upload")({ component: BulkUploadPage });

function BulkUploadPage() {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadResult, setUploadResult] = useState<{ created: number; errors: { row: number; error: string }[]; created_students?: any[] } | null>(null);
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);

  const openFilePicker = () => fileInputRef.current?.click();

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null;
    setSelectedFile(file);
    setUploadResult(null);
    if (file) {
      toast.success(`${file.name} selected. Ready to upload.`);
    }
  };

  const handleUpload = async () => {
    if (!selectedFile) {
      toast.error("Please select a CSV file first.");
      return;
    }
    setBusy(true);
    try {
      const result = await uploadStudentBulk(selectedFile);
      setUploadResult(result);
      toast.success(`Uploaded ${result.created} students.`);
      if (result.created && result.created > 0) {
        // go to Students page so the new records are fetched and visible
        navigate({ to: "/students" });
      }
    } catch (error) {
      toast.error(String(error));
    } finally {
      setBusy(false);
    }
  };

  const downloadTemplate = () => {
    const csv = "email,password,full_name,roll_number,department_id,program_id,cgpa";
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "student_bulk_template.csv";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <DashboardShell title="Bulk Student Upload" subtitle="Upload a CSV file from your directory. The backend validates and imports real data, no mock preview." >
      <div className="grid lg:grid-cols-3 gap-6">
        <Card className="p-10 text-center border-2 border-dashed lg:col-span-2 cursor-pointer hover:border-accent hover:bg-accent/5 transition" onClick={openFilePicker}>
          <UploadCloud className="h-10 w-10 mx-auto text-muted-foreground" />
          <div className="mt-3 font-medium">Select a CSV file from your folder</div>
          <div className="text-xs text-muted-foreground mt-1">Max 5 MB · .csv</div>
          <Button variant="outline" className="mt-4" size="sm">Browse files</Button>
          <input ref={fileInputRef} type="file" accept=".csv" className="hidden" onChange={handleFileChange} />
        </Card>
        <Card className="p-5">
          <h3 className="font-semibold mb-2">Required columns</h3>
          <ul className="text-sm text-muted-foreground space-y-1.5">
            <li>• email</li>
            <li>• password (optional)</li>
            <li>• full_name</li>
            <li>• roll_number</li>
            <li>• department_id or department name</li>
            <li>• program_id or program name</li>
            <li>• cgpa (optional)</li>
          </ul>
          <Button variant="link" size="sm" className="px-0 mt-2" onClick={downloadTemplate}>
            <FileSpreadsheet className="h-4 w-4 mr-1.5" /> Download template
          </Button>
        </Card>
      </div>

      <Card className="mt-6 p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="text-sm font-semibold">Selected file</div>
            <div className="text-xs text-muted-foreground">{selectedFile?.name ?? "No file selected."}</div>
          </div>
          <div className="flex gap-2 flex-wrap">
            <Button variant="outline" onClick={openFilePicker}>Choose file</Button>
            <Button onClick={handleUpload} disabled={!selectedFile || busy}>{busy ? "Uploading…" : "Upload CSV"}</Button>
          </div>
        </div>

        {uploadResult && (
          <div className="mt-4 space-y-2 text-sm">
            <div className="font-medium">Upload result</div>
            <div>{uploadResult.created} students imported successfully.</div>
            {uploadResult.errors.length > 0 && (
              <div>
                <div className="font-medium">Errors</div>
                <ul className="list-disc list-inside text-xs text-destructive">
                  {uploadResult.errors.slice(0, 5).map((error, index) => (
                    <li key={index}>Row {error.row}: {error.error}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </Card>
    </DashboardShell>
  );
}
