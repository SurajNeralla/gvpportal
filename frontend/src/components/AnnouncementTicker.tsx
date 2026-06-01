import { useMemo } from "react";
import { Megaphone } from "lucide-react";
import type { Role } from "@/lib/mock";

type GenericRecord = Record<string, any>;

export interface AnnouncementApiItem {
  id: string | number;
  type: string;
  title: string;
  deadline?: string | null;
  priority?: number;
  isActive?: boolean;
}

interface AnnouncementTickerProps {
  role: Role;
  drives: GenericRecord[];
  applications: GenericRecord[];
  notifications: GenericRecord[];
  profile?: GenericRecord | null;
}

interface BuiltAnnouncement {
  id: string;
  label: string;
  detail?: string;
  deadline?: Date | null;
  priority: number;
  urgent: boolean;
  isActive: boolean;
}

const DAY_MS = 24 * 60 * 60 * 1000;

function asDate(value: unknown): Date | null {
  if (!value) return null;
  const d = new Date(value as string);
  return Number.isNaN(d.getTime()) ? null : d;
}

function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function deadlineMeta(deadline: Date | null, now: Date) {
  if (!deadline) return { isExpired: false, isUrgent: false, remaining: "" };
  const diffDays = Math.round((startOfDay(deadline).getTime() - startOfDay(now).getTime()) / DAY_MS);
  if (diffDays < 0) return { isExpired: true, isUrgent: false, remaining: "" };
  if (diffDays === 0) return { isExpired: false, isUrgent: true, remaining: "Deadline today" };
  if (diffDays === 1) return { isExpired: false, isUrgent: true, remaining: "Deadline tomorrow" };
  if (diffDays <= 7) return { isExpired: false, isUrgent: false, remaining: `${diffDays} days left` };
  return { isExpired: false, isUrgent: false, remaining: `Due ${deadline.toLocaleDateString()}` };
}

function companyName(drive: GenericRecord): string {
  return drive.company_name ?? drive.company ?? "Company";
}

function roleName(drive: GenericRecord): string {
  return drive.job_role ?? drive.role ?? "Role";
}

function buildAnnouncements({
  role,
  drives,
  applications,
  notifications,
  profile,
  now,
}: {
  role: Role;
  drives: GenericRecord[];
  applications: GenericRecord[];
  notifications: GenericRecord[];
  profile?: GenericRecord | null;
  now: Date;
}): BuiltAnnouncement[] {
  const byId = new Map<string, BuiltAnnouncement>();

  const put = (item: BuiltAnnouncement) => {
    if (!item.isActive) return;
    const prev = byId.get(item.id);
    if (!prev || item.priority > prev.priority) {
      byId.set(item.id, item);
    }
  };

  for (const drive of drives) {
    const id = String(drive.id ?? `${companyName(drive)}-${roleName(drive)}`);
    const status = String(drive.status ?? "").toLowerCase();
    const deadline = asDate(drive.last_date ?? drive.lastDate ?? drive.application_deadline);
    const interviewDate = asDate(drive.interview_date ?? drive.interviewDate);
    const assessmentDate = asDate(drive.assessment_date ?? drive.assessmentDate);

    const deadlineState = deadlineMeta(deadline, now);
    const registrationActive = (status === "open" || status === "upcoming") && !deadlineState.isExpired;
    put({
      id: `reg-${id}`,
      label: `${companyName(drive)} ${roleName(drive)} registration`,
      detail: deadlineState.remaining,
      deadline,
      priority: 100 + (deadlineState.isUrgent ? 10 : 0),
      urgent: deadlineState.isUrgent,
      isActive: registrationActive,
    });

    const interviewState = deadlineMeta(interviewDate, now);
    put({
      id: `interview-${id}`,
      label: `Interview scheduled: ${companyName(drive)} ${roleName(drive)}`,
      detail: interviewState.remaining || (interviewDate ? `On ${interviewDate.toLocaleDateString()}` : undefined),
      deadline: interviewDate,
      priority: 80 + (interviewState.isUrgent ? 10 : 0),
      urgent: interviewState.isUrgent,
      isActive: Boolean(interviewDate && !interviewState.isExpired && (status === "open" || status === "upcoming")),
    });

    const assessmentState = deadlineMeta(assessmentDate, now);
    put({
      id: `assessment-${id}`,
      label: `Assessment round: ${companyName(drive)} ${roleName(drive)}`,
      detail: assessmentState.remaining || (assessmentDate ? `On ${assessmentDate.toLocaleDateString()}` : undefined),
      deadline: assessmentDate,
      priority: 75 + (assessmentState.isUrgent ? 10 : 0),
      urgent: assessmentState.isUrgent,
      isActive: Boolean(assessmentDate && !assessmentState.isExpired && (status === "open" || status === "upcoming")),
    });

    put({
      id: `visit-${id}`,
      label: `New company visit: ${companyName(drive)} hiring for ${roleName(drive)}`,
      detail: deadlineState.remaining,
      deadline,
      priority: 65,
      urgent: false,
      isActive: status === "upcoming" && !deadlineState.isExpired,
    });
  }

  for (const app of applications) {
    const appStatus = String(app.status ?? "").toLowerCase();
    if (appStatus !== "applied" && appStatus !== "shortlisted") continue;

    const name = app.drive_company ?? app.company_name ?? "Applied drive";
    const job = app.drive_role ?? app.job_role ?? "";
    const appDeadline = asDate(app.deadline ?? app.last_date);
    const appState = deadlineMeta(appDeadline, now);

    put({
      id: `app-${String(app.id ?? `${name}-${job}`)}`,
      label: `Application in progress: ${name}${job ? ` ${job}` : ""}`,
      detail: appState.remaining || undefined,
      deadline: appDeadline,
      priority: 92 + (appState.isUrgent ? 10 : 0),
      urgent: appState.isUrgent,
      isActive: !appState.isExpired,
    });
  }

  for (const notice of notifications) {
    const normalized: AnnouncementApiItem = {
      id: notice.id,
      type: notice.type ?? "notice",
      title: notice.title ?? "Portal notice",
      deadline: notice.deadline ?? notice.date ?? null,
      priority: notice.priority,
      isActive: notice.is_active ?? notice.isActive ?? true,
    };
    const deadline = asDate(normalized.deadline);
    const noticeState = deadlineMeta(deadline, now);
    const type = String(normalized.type).toLowerCase();
    const basePriority =
      normalized.priority ??
      (type === "deadline"
        ? 90
        : type === "interview"
          ? 82
          : type === "drive"
            ? 72
            : 60);

    put({
      id: `notice-${String(normalized.id)}`,
      label: normalized.title,
      detail: noticeState.remaining || notice.message,
      deadline,
      priority: basePriority + (noticeState.isUrgent ? 10 : 0),
      urgent: noticeState.isUrgent || type === "deadline",
      isActive: Boolean(normalized.isActive) && !noticeState.isExpired,
    });
  }

  if (role === "student") {
    const hasResume = Boolean(profile?.resume_path ?? profile?.resume_url ?? profile?.resumeUrl);
    if (!hasResume) {
      put({
        id: "resume-reminder",
        label: "Resume upload reminder",
        detail: "Upload your resume to stay eligible for current drives",
        deadline: null,
        priority: 88,
        urgent: false,
        isActive: true,
      });
    }

    const required = [
      Boolean(profile?.full_name),
      Boolean(profile?.phone),
      Boolean(profile?.cgpa != null && profile?.cgpa !== ""),
      hasResume,
    ];
    const completion = Math.round((required.filter(Boolean).length / required.length) * 100);
    if (completion < 100) {
      put({
        id: "profile-reminder",
        label: "Profile completion reminder",
        detail: `${completion}% complete - update profile for better placement visibility`,
        deadline: null,
        priority: 70,
        urgent: completion < 60,
        isActive: true,
      });
    }
  }

  return [...byId.values()]
    .filter((item) => item.isActive)
    .sort((a, b) => {
      if (b.priority !== a.priority) return b.priority - a.priority;
      if (a.deadline && b.deadline) return a.deadline.getTime() - b.deadline.getTime();
      if (a.deadline && !b.deadline) return -1;
      if (!a.deadline && b.deadline) return 1;
      return a.label.localeCompare(b.label);
    });
}

export function AnnouncementTicker({ role, drives, applications, notifications, profile }: AnnouncementTickerProps) {
  const announcements = useMemo(
    () => buildAnnouncements({ role, drives, applications, notifications, profile, now: new Date() }),
    [applications, drives, notifications, profile, role],
  );

  const visibleItems =
    announcements.length > 0
      ? announcements.map((item) => (
          <div key={item.id} className="inline-flex items-center gap-2 px-5 text-sm text-[#3c4b66]">
            <span className="font-medium">{item.label}</span>
            {item.detail ? (
              <span className={item.urgent ? "font-semibold text-red-600" : "text-[#52617b]"}>{item.detail}</span>
            ) : null}
          </div>
        ))
      : [
          <div key="no-urgent" className="inline-flex items-center px-5 text-sm text-[#3c4b66]">
            No urgent announcements at the moment.
          </div>,
        ];

  return (
    <div className="flex min-w-0 items-center gap-3">
      <div className="shrink-0 items-center gap-2 text-[#163D8F] sm:flex">
        <Megaphone className="h-4 w-4 text-amber-500" />
        <span className="hidden text-sm font-semibold md:inline">Important Announcements</span>
      </div>
      <div className="announcement-ticker group relative min-w-0 flex-1 overflow-hidden rounded-md border border-[#d8e0ef] bg-white">
        <div className="pointer-events-none absolute inset-y-0 left-0 z-[1] w-6 bg-gradient-to-r from-white to-transparent" />
        <div className="pointer-events-none absolute inset-y-0 right-0 z-[1] w-6 bg-gradient-to-l from-white to-transparent" />
        <div className="announcement-track group-hover:[animation-play-state:paused]">
          {visibleItems}
          {visibleItems.map((node, index) => (
            <div key={`dup-${index}`} className="contents">
              {node}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
