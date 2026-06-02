// Mock data + lightweight role/session store for the prototype.
// No backend — everything lives in localStorage.

export type Role = "dean" | "tpo" | "faculty" | "student";

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  programId: string | null;
  departmentId: string | null;
  photoUrl?: string | null;
  token?: string | null;
  is_alumni?: boolean;
}

const SESSION_KEY = "gvpcdpgc_session";

export function getSession(): SessionUser | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? (JSON.parse(raw) as SessionUser) : null;
  } catch {
    return null;
  }
}

function dispatchSessionEvent() {
  window.dispatchEvent(new Event("gvp_session_changed"));
}

export function setSession(user: SessionUser) {
  localStorage.setItem(SESSION_KEY, JSON.stringify(user));
  dispatchSessionEvent();
}

export function clearSession() {
  localStorage.removeItem(SESSION_KEY);
  dispatchSessionEvent();
}

export function normalizeRole(role: string): Role {
  const normalized = role.toLowerCase();
  if (normalized === "tpo") return "tpo";
  if (normalized === "faculty") return "faculty";
  if (normalized === "dean") return "dean";
  return "student";
}

export const COLLEGE_DOMAIN = "@gvpcdpgc.edu.in";

// Programs and departments (placeholder names matching the 5/19 structure)
export const programs = [
  { id: "egt", name: "EGT" },
  { id: "mba", name: "MBA" },
  { id: "pg", name: "PG" },
  { id: "ug", name: "UG" },
  { id: "diploma", name: "Diploma" },
];

export const departments = [
  // EGT — 5
  { id: "egt-cse", name: "EGT - Computer Science", programId: "egt" },
  { id: "egt-ece", name: "EGT - Electronics", programId: "egt" },
  { id: "egt-mech", name: "EGT - Mechanical", programId: "egt" },
  { id: "egt-civil", name: "EGT - Civil", programId: "egt" },
  { id: "egt-eee", name: "EGT - Electrical", programId: "egt" },
  // MBA — 1
  { id: "mba-gen", name: "MBA - General", programId: "mba" },
  // PG — 3
  { id: "pg-mca", name: "MCA", programId: "pg" },
  { id: "pg-msc-cs", name: "M.Sc Computer Science", programId: "pg" },
  { id: "pg-mcom", name: "M.Com", programId: "pg" },
  // UG — 10
  { id: "ug-bca", name: "BCA", programId: "ug" },
  { id: "ug-bba", name: "BBA", programId: "ug" },
  { id: "ug-bcom", name: "B.Com General", programId: "ug" },
  { id: "ug-bcom-ca", name: "B.Com Computer Apps", programId: "ug" },
  { id: "ug-bsc-cs", name: "B.Sc Computer Science", programId: "ug" },
  { id: "ug-bsc-mpc", name: "B.Sc MPC", programId: "ug" },
  { id: "ug-bsc-mecs", name: "B.Sc MECS", programId: "ug" },
  { id: "ug-ba-eng", name: "BA English", programId: "ug" },
  { id: "ug-ba-eco", name: "BA Economics", programId: "ug" },
  { id: "ug-bsc-bio", name: "B.Sc Biotech", programId: "ug" },
  // Diploma placeholder (extra)
];

export interface Student {
  id: string;
  name: string;
  rollNo: string;
  email: string;
  departmentId: string;
  programId: string;
  cgpa: number;
  backlogs: number;
  semester: number;
  placementStatus: "placed" | "not_placed" | "in_process";
  package?: number;
  company?: string;
  resumeUrl?: string;
}

const firstNames = ["Aarav","Diya","Ishaan","Ananya","Kabir","Saanvi","Vivaan","Aadhya","Reyansh","Myra","Arjun","Kiara","Vihaan","Anika","Aditya","Pari","Krishna","Navya","Sai","Riya"];
const lastNames = ["Sharma","Reddy","Kumar","Rao","Patel","Gupta","Naidu","Iyer","Das","Sastry"];

function rand(seed: number) { return Math.abs(Math.sin(seed) * 10000) % 1; }

export const students: Student[] = Array.from({ length: 80 }, (_, i) => {
  const dept = departments[i % departments.length];
  const fn = firstNames[Math.floor(rand(i + 1) * firstNames.length)];
  const ln = lastNames[Math.floor(rand(i + 7) * lastNames.length)];
  const cgpa = +(6 + rand(i + 3) * 4).toFixed(2);
  const backlogs = Math.floor(rand(i + 5) * 3);
  const status: Student["placementStatus"] =
    rand(i + 11) > 0.55 ? "placed" : rand(i + 13) > 0.5 ? "in_process" : "not_placed";
  const roll = `2${String(20 + (i % 6))}${dept.id.slice(-3).toUpperCase()}${String(i + 1).padStart(3, "0")}`;
  return {
    id: `stu_${i + 1}`,
    name: `${fn} ${ln}`,
    rollNo: roll,
    email: `${roll.toLowerCase()}${COLLEGE_DOMAIN}`,
    departmentId: dept.id,
    programId: dept.programId,
    cgpa,
    backlogs,
    semester: 4 + (i % 4),
    placementStatus: status,
    package: status === "placed" ? +(3 + rand(i + 17) * 22).toFixed(1) : undefined,
    company: status === "placed" ? ["TCS","Infosys","Wipro","Accenture","Cognizant","HCL","Deloitte","Capgemini"][i % 8] : undefined,
  };
});

export interface Drive {
  id: string;
  company: string;
  role: string;
  packageLpa: number;
  jobType: "Full-time" | "Internship" | "Internship + PPO";
  minCgpa: number;
  backlogsAllowed: number;
  lastDate: string;
  interviewDate: string;
  departments: string[]; // dept ids
  status: "open" | "closed" | "upcoming";
  applicants: number;
}

export const drives: Drive[] = [
  { id: "d1", company: "Infosys", role: "Systems Engineer", packageLpa: 4.5, jobType: "Full-time", minCgpa: 6.5, backlogsAllowed: 1, lastDate: "2026-06-10", interviewDate: "2026-06-20", departments: ["ug-bca","ug-bsc-cs","pg-mca"], status: "open", applicants: 124 },
  { id: "d2", company: "Deloitte", role: "Analyst", packageLpa: 7.2, jobType: "Full-time", minCgpa: 7.5, backlogsAllowed: 0, lastDate: "2026-06-15", interviewDate: "2026-06-25", departments: ["mba-gen","ug-bcom","ug-bba"], status: "open", applicants: 56 },
  { id: "d3", company: "TCS", role: "Digital Specialist", packageLpa: 7, jobType: "Full-time", minCgpa: 7, backlogsAllowed: 0, lastDate: "2026-05-30", interviewDate: "2026-06-08", departments: ["ug-bca","ug-bsc-cs","pg-mca","pg-msc-cs"], status: "closed", applicants: 210 },
  { id: "d4", company: "Accenture", role: "Associate Software Engineer", packageLpa: 4.6, jobType: "Full-time", minCgpa: 6.5, backlogsAllowed: 1, lastDate: "2026-06-22", interviewDate: "2026-07-01", departments: ["ug-bca","ug-bsc-cs"], status: "upcoming", applicants: 0 },
  { id: "d5", company: "Capgemini", role: "Analyst Trainee", packageLpa: 4.2, jobType: "Full-time", minCgpa: 6, backlogsAllowed: 2, lastDate: "2026-06-18", interviewDate: "2026-06-28", departments: ["ug-bca","ug-bsc-cs","pg-mca","ug-bcom-ca"], status: "open", applicants: 88 },
  { id: "d6", company: "Zoho", role: "Software Intern", packageLpa: 6, jobType: "Internship + PPO", minCgpa: 7.5, backlogsAllowed: 0, lastDate: "2026-07-01", interviewDate: "2026-07-10", departments: ["pg-mca","ug-bsc-cs"], status: "upcoming", applicants: 0 },
];

export interface AppRecord {
  id: string;
  studentId: string;
  driveId: string;
  status: "applied" | "shortlisted" | "selected" | "rejected";
  appliedAt: string;
}

export const applications: AppRecord[] = [
  { id: "a1", studentId: "stu_1", driveId: "d1", status: "shortlisted", appliedAt: "2026-05-09" },
  { id: "a2", studentId: "stu_2", driveId: "d2", status: "applied", appliedAt: "2026-05-10" },
  { id: "a3", studentId: "stu_3", driveId: "d1", status: "selected", appliedAt: "2026-05-08" },
  { id: "a4", studentId: "stu_4", driveId: "d5", status: "rejected", appliedAt: "2026-05-07" },
  { id: "a5", studentId: "stu_5", driveId: "d3", status: "selected", appliedAt: "2026-04-28" },
];

export interface Notification {
  id: string;
  title: string;
  message: string;
  date: string;
  type: "drive" | "shortlist" | "interview" | "deadline" | "result";
  unread?: boolean;
}

export const notifications: Notification[] = [
  { id: "n1", title: "New drive: Accenture", message: "Accenture is hiring ASE — apply by Jun 22.", date: "2026-05-14", type: "drive", unread: true },
  { id: "n2", title: "Shortlisted for Infosys", message: "You have been shortlisted for the Infosys interview round.", date: "2026-05-13", type: "shortlist", unread: true },
  { id: "n3", title: "Interview tomorrow", message: "Deloitte interview is scheduled for tomorrow at 10:00 AM.", date: "2026-05-12", type: "interview" },
  { id: "n4", title: "Resume incomplete", message: "Please upload your resume to apply for upcoming drives.", date: "2026-05-11", type: "deadline" },
  { id: "n5", title: "Drive deadline closing", message: "TCS drive closes in 24 hours.", date: "2026-05-10", type: "deadline" },
];

// Eligibility check (mocked to mirror backend logic)
export function checkEligibility(student: Student, drive: Drive): { ok: boolean; reason?: string } {
  if (!drive.departments.includes(student.departmentId)) return { ok: false, reason: "Your department is not eligible for this drive." };
  if (student.cgpa < drive.minCgpa) return { ok: false, reason: `Minimum CGPA required is ${drive.minCgpa}. Your CGPA is ${student.cgpa}.` };
  if (student.backlogs > drive.backlogsAllowed) return { ok: false, reason: `Maximum ${drive.backlogsAllowed} active backlog(s) allowed.` };
  if (drive.status !== "open") return { ok: false, reason: "This drive is not currently open." };
  return { ok: true };
}

// Demo accounts (mock)
export const demoUsers: Record<Role, SessionUser> = {
  dean: { id: "u_dean", name: "Dr. R. Subrahmanyam", email: "subrahmanyam" + COLLEGE_DOMAIN, role: "dean", programId: "ug", departmentId: "ug-bca" },
  tpo:  { id: "u_tpo",  name: "Mrs. K. Lakshmi",       email: "lakshmi" + COLLEGE_DOMAIN,       role: "tpo",  programId: "ug", departmentId: "ug-bca" },
  faculty: { id: "u_fac", name: "Mr. P. Anand",         email: "anand" + COLLEGE_DOMAIN,          role: "faculty", programId: "ug", departmentId: "ug-bca" },
  student: { id: "stu_1", name: students[0].name,       email: students[0].email,                 role: "student", programId: students[0].programId, departmentId: students[0].departmentId },
};

export function deptName(id: string) { return departments.find(d => d.id === id)?.name ?? id; }
export function progName(id: string) { return programs.find(p => p.id === id)?.name ?? id; }
