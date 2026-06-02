import { getSession, setSession, normalizeRole, SessionUser } from "./mock";

export const API_BASE = import.meta.env.VITE_API_URL ?? "";

function authHeaders(): Record<string, string> {
  const session = getSession();
  if (!session?.token) return {};
  return { Authorization: `Bearer ${session.token}` };
}

async function handleResponse(response: Response) {
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    const message = typeof data === "object" && data?.detail ? data.detail : response.statusText;
    throw new Error(message || "API request failed");
  }
  return data;
}

export async function apiFetch(path: string, options: RequestInit = {}) {
  const headers = { ...options.headers, ...authHeaders() };
  const url = API_BASE ? `${API_BASE}${path}` : path;
  const response = await fetch(url, { ...options, headers });
  return handleResponse(response);
}

export async function login(email: string, password: string) {
  const body = new URLSearchParams();
  body.set("username", email);
  body.set("password", password);

  const response = await fetch(`${API_BASE}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: body.toString(),
  });

  const data = await handleResponse(response);
  if (!data.access_token) throw new Error("Login failed");

  const profile = await getCurrentUser(data.access_token);
  const normalizedRole = normalizeRole(profile.role);
  const session: SessionUser = {
    id: String(profile.id),
    name: profile.full_name ?? profile.email,
    email: profile.email,
    role: normalizedRole,
    programId: profile.program_id != null ? String(profile.program_id) : null,
    departmentId: profile.department_id != null ? String(profile.department_id) : null,
    token: data.access_token,
  };
  if (normalizedRole === "student") {
    const studentResponse = await fetch(`${API_BASE}/students/me`, {
      headers: { Authorization: `Bearer ${data.access_token}` },
    });
    const studentData = await handleResponse(studentResponse).catch(() => null);
    if (studentData) {
      if (studentData.photo_url) {
        session.photoUrl = `${API_BASE}${studentData.photo_url}`;
      }
      session.is_alumni = studentData.is_alumni;
    }
  }
  setSession(session);
  return session;
}

export async function getCurrentUser(token?: string) {
  const headers = token ? { Authorization: `Bearer ${token}` } : authHeaders();
  const response = await fetch(`${API_BASE}/auth/me`, { headers });
  return handleResponse(response);
}

export async function register(payload: {
  email: string;
  password: string;
  full_name: string;
  role: string;
  program_id: number;
}) {
  return apiFetch("/auth/register", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
}

export async function createUser(payload: {
  email: string;
  password: string;
  full_name: string;
  role: string;
  department_id: number;
  program_id: number;
}) {
  return apiFetch("/admin/create-user", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
}

export async function getPrograms() {
  return apiFetch("/students/programs");
}

export async function getDepartments() {
  return apiFetch("/students/departments");
}

export async function uploadStudentBulk(file: File) {
  const form = new FormData();
  form.append("csv_file", file);
  return apiFetch("/students/bulk", {
    method: "POST",
    body: form,
  });
}

export async function getDrives() {
  return apiFetch("/drives");
}

export async function createDrive(payload: any) {
  return apiFetch("/drives/", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
}

export async function getStudents(departmentId?: number) {
  const query = departmentId ? `?department_id=${departmentId}` : "";
  return apiFetch(`/students/${query}`);
}

export async function getStudentProfile() {
  return apiFetch("/students/me");
}

export async function updateStudentProfile(payload: {
  full_name?: string | null;
  phone?: string | null;
  cgpa?: number | null;
  date_of_birth?: string | null;
  tenth_percentage?: number | null;
  twelfth_percentage?: number | null;
  semester?: number | null;
  backlogs?: number | null;
  skills?: string | null;
  projects?: string | null;
}) {
  return apiFetch("/students/me", {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
}

export async function getMyApplications() {
  return apiFetch("/applications/mine");
}

export async function getApplications() {
  return apiFetch("/applications/");
}

export async function getNotifications() {
  return apiFetch("/notifications/");
}

export async function getUsers() {
  return apiFetch("/admin/users");
}

export async function updateApplicationStatus(appId: number, status: string) {
  return apiFetch(`/applications/${appId}/status?status=${status}`, { method: 'PUT' });
}

export async function promoteToAlumni(studentId: number) {
  return apiFetch(`/alumni/promote/${studentId}`, { method: 'POST' });
}

export async function getAlumniExperiences() {
  return apiFetch(`/alumni/experiences`);
}

export async function getAlumniDirectory() {
  return apiFetch(`/alumni/directory`);
}

export async function postAlumniExperience(data: any) {
  return apiFetch(`/alumni/experiences`, {
    method: 'POST',
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
}

export async function applyToDrive(driveId: number) {
  return apiFetch("/applications/apply", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ drive_id: driveId }),
  });
}

export async function uploadResume(studentId: number, file: File) {
  const form = new FormData();
  form.append("file", file);
  const response = await fetch(`${API_BASE}/students/${studentId}/resume`, {
    method: "POST",
    body: form,
    headers: authHeaders(),
  });
  return handleResponse(response);
}

export async function deleteResume(studentId: number) {
  return apiFetch(`/students/${studentId}/resume`, {
    method: "DELETE",
  });
}

export async function uploadStudentPhoto(studentId: number, file: File) {
  const form = new FormData();
  form.append("file", file);
  const response = await fetch(`${API_BASE}/students/${studentId}/photo`, {
    method: "POST",
    body: form,
    headers: authHeaders(),
  });
  return handleResponse(response);
}

export async function refreshSession() {
  const session = getSession();
  if (!session?.token) return null;
  const profile = await getCurrentUser(session.token);
  const normalizedRole = normalizeRole(profile.role);
  const refreshed: SessionUser = {
    id: String(profile.id),
    name: profile.full_name ?? profile.email,
    email: profile.email,
    role: normalizedRole,
    programId: profile.program_id != null ? String(profile.program_id) : null,
    departmentId: profile.department_id != null ? String(profile.department_id) : null,
    token: session.token,
  };
  if (normalizedRole === "student") {
    try {
      const studentProfile = await getStudentProfile();
      if (studentProfile) {
        if (studentProfile.photo_url) {
          refreshed.photoUrl = `${API_BASE}${studentProfile.photo_url}`;
        }
        refreshed.is_alumni = studentProfile.is_alumni;
      }
    } catch {
      // ignore if student profile fails
    }
  }
  setSession(refreshed);
  return refreshed;
}
