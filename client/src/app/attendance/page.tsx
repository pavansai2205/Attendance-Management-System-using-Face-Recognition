'use client';

import { AppSidebar } from "@/components/layout/sidebar";
import { AppHeader } from "@/components/layout/header";
import { SidebarProvider, Sidebar, SidebarInset } from "@/components/ui/sidebar";
import InstructorAttendanceTaker from "@/components/instructor-attendance-taker";
import StudentAttendanceCheckin from "@/components/student-attendance-checkin";
import { AuthGuard } from "@/components/auth-guard";
import { useAuth } from '@/context/AuthContext';
import { Loader2 } from 'lucide-react';

function AttendanceContent() {
  const { user, isLoading } = useAuth();

  if (isLoading || !user) {
    return (
      <div className="flex h-screen w-full items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  const role = user.role;

  return (
    <SidebarProvider>
      <Sidebar>
        <AppSidebar />
      </Sidebar>
      <SidebarInset>
        <AppHeader />
        <main className="p-4 lg:p-6">
          {role === 'instructor' ? <InstructorAttendanceTaker /> : <StudentAttendanceCheckin />}
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}

export default function AttendancePage() {
  return (
    <AuthGuard>
      <AttendanceContent />
    </AuthGuard>
  );
}
