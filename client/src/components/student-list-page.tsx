'use client';

import { useMemo } from 'react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Loader2, ArrowRight } from 'lucide-react';
import type { AttendanceStatus, Student } from '@/lib/types';
import Image from 'next/image';
import Link from 'next/link';
import { useCollection } from '@/hooks/use-data';
import type { AttendanceRecord } from '@/lib/types';
import { Button } from './ui/button';
import { AuthGuard } from './auth-guard';

const statusVariant: { [key in AttendanceStatus]: "default" | "destructive" | "secondary" } = {
  Present: 'default',
  Absent: 'destructive',
  Late: 'secondary',
};

// Helper to get start and end of day
const getDayRange = (date: Date) => {
  const start = new Date(date);
  start.setHours(0, 0, 0, 0);
  const end = new Date(date);
  end.setHours(23, 59, 59, 999);
  return { start, end };
};

function StudentList() {
  // 1. Fetch all students
  // API should support ?role=student
  const { data: studentsData, isLoading: isLoadingStudents } = useCollection<Student>('/users?role=student');

  // 2. Fetch today's attendance records
  // Ideally API should support /attendance?date=today or range
  // For now, let's fetch all and filter client side or assume API returns today's. 
  // Let's assume we need to implement GET /api/attendance with query params on server.
  // For this step, I'll fetch /attendance and filter client side to avoid blocking on server changes, 
  // but heavily suggest server side filtering.
  // Actually, let's just fetch all for now and standardise later.
  const { data: attendanceRecords, isLoading: isLoadingAttendance } = useCollection<AttendanceRecord>('/attendance');

  // Filter for today client-side for now
  const todayRecords = useMemo(() => {
    if (!attendanceRecords) return [];
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    return attendanceRecords.filter(r => {
      const d = new Date(r.timestamp);
      return d >= today && d < tomorrow;
    });
  }, [attendanceRecords]);

  // 3. Combine students and their attendance status
  const studentsWithAttendance = useMemo(() => {
    if (!studentsData) return [];

    return studentsData.map(student => {
      // MongoDB uses _id. We cast student to string because in the record it is likely just the ID.
      const record = todayRecords?.find(r => (typeof r.student === 'string' ? r.student : r.student._id) === student._id);
      const status: AttendanceStatus = record ? (record.status as AttendanceStatus) : 'Absent';
      // faceTemplate is a 128-d number array (not a URL) — always use pravatar placeholder
      const avatarUrl = `https://i.pravatar.cc/150?u=${student._id}`;
      return {
        ...student,
        id: student._id, // Map _id to id for UI stability
        name: `${student.firstName} ${student.lastName}`,
        avatar: avatarUrl,
        attendanceStatus: status,
      };
    });
  }, [studentsData, todayRecords]);

  const isLoading = isLoadingStudents || isLoadingAttendance;


  return (
    <div className="grid gap-4 md:gap-6">
      <Card>
        <CardHeader>
          <CardTitle>Students</CardTitle>
          <CardDescription>A list of all registered students in the system.</CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? <div className='flex justify-center items-center h-40'><Loader2 className="h-8 w-8 animate-spin" /></div> : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Student</TableHead>
                  <TableHead>ID</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Today's Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {studentsWithAttendance.map((student) => (
                  <TableRow key={student._id}>
                    <TableCell className="font-medium">
                      <div className="flex items-center gap-3">
                        <Avatar>
                          <AvatarImage asChild src={student.avatar}>
                            <Image src={student.avatar} alt={student.name} width={40} height={40} data-ai-hint="person portrait" />
                          </AvatarImage>
                          <AvatarFallback>{student.name.charAt(0)}</AvatarFallback>
                        </Avatar>
                        {student.name}
                      </div>
                    </TableCell>
                    <TableCell className="text-muted-foreground">{student.studentId || 'N/A'}</TableCell>
                    <TableCell className="text-muted-foreground">{student.email}</TableCell>
                    <TableCell>
                      <Badge variant={statusVariant[student.attendanceStatus || 'Absent']}>{student.attendanceStatus}</Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button asChild variant="ghost" size="icon">
                        <Link href={`/students/${student._id}`}>
                          <ArrowRight className="h-4 w-4" />
                        </Link>
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}


export default function StudentListPageContent() {
  return (
    <AuthGuard requiredRole="instructor">
      <StudentList />
    </AuthGuard>
  );
}
