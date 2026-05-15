import { createFileRoute } from "@tanstack/react-router";
import { DashboardShell } from "@/components/DashboardShell";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { UploadCloud, FileSpreadsheet, CheckCircle2, AlertCircle } from "lucide-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useState } from "react";
import { toast } from "sonner";

export const Route = createFileRoute("/bulk-upload")({ component: BulkUploadPage });

const preview = [
  { roll: "22BCA001", name: "Aarav Sharma", email: "22bca001@gvpcdpgc.edu.in", cgpa: 8.4, status: "ok" },
  { roll: "22BCA002", name: "Diya Reddy",   email: "22bca002@gvpcdpgc.edu.in", cgpa: 7.9, status: "ok" },
  { roll: "22BCA003", name: "Ishaan Kumar", email: "22bca003@gvpcdpgc.edu.in", cgpa: 0,   status: "error" },
  { roll: "22BCA004", name: "Ananya Rao",   email: "22bca004@gvpcdpgc.edu.in", cgpa: 9.1, status: "ok" },
  { roll: "22BCA002", name: "Diya Reddy",   email: "22bca002@gvpcdpgc.edu.in", cgpa: 7.9, status: "duplicate" },
];

function BulkUploadPage() {
  const [previewing, setPreviewing] = useState(false);

  return (
    <DashboardShell title="Bulk Student Upload" subtitle="Upload a CSV/Excel file. We'll validate and show you a preview before importing.">
      <div className="grid lg:grid-cols-3 gap-6">
        <Card
          className="p-10 text-center border-2 border-dashed lg:col-span-2 cursor-pointer hover:border-accent hover:bg-accent/5 transition"
          onClick={() => { setPreviewing(true); toast.success("File parsed — review preview below"); }}
        >
          <UploadCloud className="h-10 w-10 mx-auto text-muted-foreground" />
          <div className="mt-3 font-medium">Drag & drop CSV or Excel here</div>
          <div className="text-xs text-muted-foreground mt-1">Max 5 MB · .csv, .xlsx</div>
          <Button variant="outline" className="mt-4" size="sm">Browse files</Button>
        </Card>
        <Card className="p-5">
          <h3 className="font-semibold mb-2">Required columns</h3>
          <ul className="text-sm text-muted-foreground space-y-1.5">
            <li>• roll_number</li>
            <li>• name</li>
            <li>• email</li>
            <li>• cgpa</li>
            <li>• semester</li>
            <li>• backlogs</li>
          </ul>
          <Button variant="link" size="sm" className="px-0 mt-2"><FileSpreadsheet className="h-4 w-4 mr-1.5" /> Download template</Button>
        </Card>
      </div>

      {previewing && (
        <Card className="mt-6">
          <div className="p-4 flex items-center justify-between border-b border-border">
            <div>
              <div className="font-semibold">Preview · 5 rows</div>
              <div className="text-xs text-muted-foreground">3 ready · 1 error · 1 duplicate</div>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setPreviewing(false)}>Cancel</Button>
              <Button onClick={() => { toast.success("3 students imported"); setPreviewing(false); }}>Import valid rows</Button>
            </div>
          </div>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Roll</TableHead>
                <TableHead>Name</TableHead>
                <TableHead>Email</TableHead>
                <TableHead className="text-right">CGPA</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {preview.map((r, i) => (
                <TableRow key={i}>
                  <TableCell className="font-mono text-xs">{r.roll}</TableCell>
                  <TableCell>{r.name}</TableCell>
                  <TableCell className="text-xs">{r.email}</TableCell>
                  <TableCell className="text-right">{r.cgpa || "—"}</TableCell>
                  <TableCell>
                    {r.status === "ok" ? (
                      <Badge className="bg-success text-success-foreground"><CheckCircle2 className="h-3 w-3 mr-1" /> Ready</Badge>
                    ) : r.status === "duplicate" ? (
                      <Badge variant="outline" className="border-warning text-warning-foreground bg-warning/15">Duplicate</Badge>
                    ) : (
                      <Badge variant="destructive"><AlertCircle className="h-3 w-3 mr-1" /> Invalid CGPA</Badge>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}
    </DashboardShell>
  );
}
