

export type Role = 'student' | 'instructor' | 'admin';

export interface User {
  _id: string;

  email: string;
  firstName: string;
  lastName: string;
  role: Role; // was roleId
  studentId?: string;
  faceTemplate?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface Student extends User {
  role: 'student';
  attendanceHistory?: AttendanceRecord[];
  attendanceStatus?: AttendanceStatus;
}

export interface Instructor extends User {
  role: 'instructor';
}

export interface Course {
  _id: string;
  name: string;
  code: string;
  description?: string;
  instructor: string | User; // ID or populated
  schedule?: ClassSession[];
}

export interface ClassSession {
  _id: string;
  course: string | Course;
  startTime: string; // ISO date string
  endTime: string; // ISO date string
  topic?: string;
}

export type AttendanceStatus = 'Present' | 'Absent' | 'Late';

export interface AttendanceRecord {
  _id: string;
  student: string | Student; // ID or populated
  classSession: string | ClassSession;
  status: AttendanceStatus;
  timestamp: string; // ISO date string
  confidence?: number;
}

export interface ReportData {
  studentName: string;
  date: string;
  status: AttendanceStatus;
}
