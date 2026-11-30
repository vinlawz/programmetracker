export type Role = "ADMIN" | "STUDENT";

export interface AuthUser {
  id: string;
  email: string;
  role: Role;
}

export interface Programme {
  id: string;
  name: string;
  description: string | null;
  createdAt: string;
  _count?: { cohorts: number; modules: number };
  cohorts?: Cohort[];
  modules?: ModuleItem[];
}

export interface Cohort {
  id: string;
  name: string;
  programmeId: string;
  startDate: string | null;
  endDate: string | null;
  programme?: Programme;
  _count?: { students: number };
  students?: Student[];
  sessions?: SessionItem[];
}

export interface ModuleItem {
  id: string;
  title: string;
  description: string | null;
  order: number;
  programmeId: string;
}

export interface Student {
  id: string;
  firstName: string;
  lastName: string;
  email: string | null;
  phone: string | null;
  cohortId: string;
  cohort?: Cohort;
  user?: { email: string } | null;
}

export interface SessionItem {
  id: string;
  cohortId: string;
  date: string;
  topic: string | null;
}

export type AttendanceStatus = "PRESENT" | "ABSENT" | "LATE" | "EXCUSED";
export type ProgressStatus = "NOT_STARTED" | "IN_PROGRESS" | "COMPLETED";

export interface CohortStats {
  studentCount: number;
  moduleCount: number;
  completionRate: number;
  attendanceRate: number | null;
}

export interface StudentDashboard {
  student: { id: string; firstName: string; lastName: string; email: string | null };
  programme: { id: string; name: string };
  cohort: { id: string; name: string };
  completionRate: number;
  attendanceRate: number | null;
  moduleProgress: Array<{
    module: { id: string; title: string; description: string | null; order: number };
    status: ProgressStatus;
    score: number | null;
    completedAt: string | null;
  }>;
  attendance: Array<{ id: string; date: string; topic: string | null; status: AttendanceStatus }>;
}
