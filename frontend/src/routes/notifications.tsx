import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { DashboardShell } from "@/components/DashboardShell";
import { getNotifications } from "@/lib/api";
import { Card } from "@/components/ui/card";
import { Bell, Briefcase, CheckCircle2, Calendar, AlertTriangle, Award } from "lucide-react";

export const Route = createFileRoute("/notifications")({ component: NotificationsPage });

const iconMap = {
  drive: Briefcase,
  shortlist: CheckCircle2,
  interview: Calendar,
  deadline: AlertTriangle,
  result: Award,
} as const;

function NotificationsPage() {
  const [notifications, setNotifications] = useState<any[]>([]);

  useEffect(() => {
    const load = async () => {
      const data = await getNotifications();
      setNotifications(data ?? []);
    };
    load();
  }, []);

  return (
    <DashboardShell title="Notifications" subtitle="Drive updates, shortlists, interviews and reminders.">
      <Card className="divide-y divide-border">
        {notifications.map(n => {
          const Icon = iconMap[n.type] ?? Bell;
          return (
            <div key={n.id} className={`flex items-start gap-4 p-4 ${n.unread ? "bg-accent/5" : ""}`}>
              <div className="h-10 w-10 rounded-md bg-secondary text-primary grid place-items-center shrink-0">
                <Icon className="h-4 w-4" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <div className="font-medium">{n.title}</div>
                  {n.unread && <span className="h-2 w-2 rounded-full bg-accent" />}
                </div>
                <div className="text-sm text-muted-foreground mt-0.5">{n.message}</div>
              </div>
              <div className="text-xs text-muted-foreground shrink-0">{n.date}</div>
            </div>
          );
        })}
      </Card>
    </DashboardShell>
  );
}
