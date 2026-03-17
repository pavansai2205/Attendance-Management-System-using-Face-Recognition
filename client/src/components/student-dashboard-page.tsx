'use client';

import { useMemo, useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Progress } from '@/components/ui/progress';
import { Camera, CheckCircle, Clock, CalendarDays } from 'lucide-react';
import Link from 'next/link';
import { Loader2 } from 'lucide-react';
// import type { AttendanceRecord } from '@/lib/types'; // Types might need update or redefine
import FaceRegistration from './face-registration';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/lib/api';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { QrScanner } from '@/components/qr-scanner';

// Define expected type if not imported
interface AttendanceRecord {
  _id: string; // MongoDB ID
  student: string;
  classSession: {
    _id: string;
    startTime: string;
    endTime: string;
    topic: string;
  };
  timestamp: string;
  status: string;
}

interface CourseAttendanceItem {
  id: string;
  courseName: string;
  courseCode: string;
  instructorName: string;
  instructorId: string;
  totalClasses: number;
  classesAttended: number;
  attendancePercentage: number;
}

interface DashboardData {
  overallAttendancePercentage: number;
  courses: CourseAttendanceItem[];
}

export default function StudentDashboardPage() {
  const { user } = useAuth();
  const [attendanceHistory, setAttendanceHistory] = useState<AttendanceRecord[]>([]);
  const [dashboardData, setDashboardData] = useState<DashboardData | null>(null);
  const [isAttendanceLoading, setIsAttendanceLoading] = useState(true);

  useEffect(() => {
    async function fetchAttendance() {
      if (user && user._id) { // Use _id for backend calls
        try {
          // Fallback manual fetch for the new endpoint since it might not be in api.ts yet
          const [historyRes, dashboardRes] = await Promise.all([
            api.getAttendanceRecords(user._id).catch(() => []),
            fetch(`http://localhost:5000/api/attendance/student-dashboard/${user._id}`).then(res => res.json())
          ]);
          setAttendanceHistory(historyRes);
          setDashboardData(dashboardRes);
        } catch (error) {
          console.error("Failed to fetch dashboard data:", error);
        } finally {
          setIsAttendanceLoading(false);
        }
      } else {
        setIsAttendanceLoading(false);
      }
    }

    fetchAttendance();
  }, [user]);

  const sortedHistory = useMemo(() => {
    if (!attendanceHistory) return [];
    // Sort client-side (already sorted by backend, but good to ensure)
    return [...attendanceHistory].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  }, [attendanceHistory]);

  const latestFiveRecords = useMemo(() => sortedHistory.slice(0, 5), [sortedHistory]);

  const latestRecord = useMemo(() => {
    if (!sortedHistory || sortedHistory.length === 0) return null;
    return sortedHistory[0];
  }, [sortedHistory]);

  const getStatusInfo = (status: string) => {
    switch (status) {
      case 'Present':
        return {
          icon: <CheckCircle className="h-6 w-6 text-green-500" />,
          text: 'You were marked Present.',
          badge: 'default',
        };
      case 'Late':
        return {
          icon: <Clock className="h-6 w-6 text-yellow-500" />,
          text: 'You were marked Late.',
          badge: 'secondary',
        };
      case 'Absent':
        return {
          icon: <Clock className="h-6 w-6 text-red-500" />,
          text: 'You were marked Absent.',
          badge: 'destructive',
        };
      default:
        return {
          icon: <Clock className="h-6 w-6 text-gray-500" />,
          text: 'No recent attendance.',
          badge: 'outline',
        };
    }
  };

  const isLoading = isAttendanceLoading; // User loading is handled by header/layout mostly
  const statusInfo = getStatusInfo(latestRecord?.status || 'None');
  const displayName = user ? `Welcome, ${user.firstName}!` : 'Welcome!';

  // Helper to format date
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString();
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>{displayName}</CardTitle>
          <CardDescription>Here's a summary of your attendance.</CardDescription>
        </CardHeader>
        <CardContent>
          {/* Stats section */}
          <div className="grid md:grid-cols-2 gap-4 mb-6">
            <Card className="bg-primary/5 border-none shadow-sm">
              <CardHeader className="pb-2">
                <CardTitle className="text-lg">Overall Attendance</CardTitle>
                <CardDescription>Your aggregate performance</CardDescription>
              </CardHeader>
              <CardContent>
                {isLoading ? (
                  <Loader2 className="h-6 w-6 animate-spin" />
                ) : (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-2xl font-bold">
                      <span>{dashboardData?.overallAttendancePercentage || 0}%</span>
                    </div>
                    <Progress value={dashboardData?.overallAttendancePercentage || 0} className="h-2" />
                  </div>
                )}
              </CardContent>
            </Card>

            <Card className="shadow-sm">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <div className="space-y-1">
                  <CardTitle className="text-lg">Latest Activity</CardTitle>
                  <CardDescription>Your most recent check-in</CardDescription>
                </div>
                {latestRecord && (
                  <Badge variant={statusInfo.badge as any}>{latestRecord.status}</Badge>
                )}
              </CardHeader>
              <CardContent className="flex items-center gap-4">
                {isLoading ? (
                  <Loader2 className="h-6 w-6 animate-spin" />
                ) : latestRecord ? (
                  <>
                    {statusInfo.icon}
                    <div>
                      <p className="font-semibold text-sm">{statusInfo.text}</p>
                      <p className="text-xs text-muted-foreground">
                        On {formatDate(latestRecord.timestamp)}
                      </p>
                    </div>
                  </>
                ) : (
                  <p className="text-sm text-muted-foreground">No recent activity.</p>
                )}
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Attendance Actions</CardTitle>
            </CardHeader>
            <CardFooter className='grid grid-cols-2 gap-2 pt-6'>
              <Button asChild className="w-full text-white bg-green-600 hover:bg-green-700">
                <Link href="/attendance">
                  <Camera className="mr-2 h-4 w-4" />
                  Face Scan
                </Link>
              </Button>
              <Dialog>
                  <DialogTrigger asChild>
                    <Button className="w-full gap-2 text-white bg-blue-600 hover:bg-blue-700">
                      <Camera className="w-4 h-4" /> QR Scan
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                      <DialogTitle>Scan Instructor's QR Code</DialogTitle>
                      <DialogDescription>
                        Point your camera at the QR code displayed by the instructor.
                      </DialogDescription>
                    </DialogHeader>
                    <QrScanner onComplete={() => window.location.reload()} />
                  </DialogContent>
              </Dialog>
              <Button asChild className="w-full col-span-2" variant="outline">
                <Link href="/timetable">
                  <CalendarDays className="mr-2 h-4 w-4" />
                  View Timetable
                </Link>
              </Button>
            </CardFooter>
          </Card>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Course-wise Attendance</CardTitle>
          <CardDescription>Your attendance details for every enrolled course.</CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex justify-center p-8">
               <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          ) : !dashboardData || dashboardData.courses.length === 0 ? (
             <p className="text-muted-foreground text-center py-4">No course data available.</p>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Course</TableHead>
                    <TableHead>Instructor</TableHead>
                    <TableHead className="text-center">Classes</TableHead>
                    <TableHead className="text-center">Attended</TableHead>
                    <TableHead className="text-right">Percentage</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {dashboardData.courses.map((course) => (
                    <TableRow key={course.id}>
                      <TableCell className="font-medium">
                        <div>{course.courseName}</div>
                        <div className="text-xs text-muted-foreground">{course.courseCode}</div>
                      </TableCell>
                      <TableCell>
                        <div>{course.instructorName}</div>
                        <div className="text-xs text-muted-foreground">{course.instructorId}</div>
                      </TableCell>
                      <TableCell className="text-center">{course.totalClasses}</TableCell>
                      <TableCell className="text-center">{course.classesAttended}</TableCell>
                      <TableCell className="text-right">
                        <Badge 
                           variant={course.attendancePercentage >= 75 ? "default" : course.attendancePercentage >= 60 ? "secondary" : "destructive"}
                        >
                          {course.attendancePercentage}%
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      <div className="grid md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Recent Activity</CardTitle>
            <CardDescription>Your last 5 attendance records.</CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex justify-center">
                <Loader2 className="h-8 w-8 animate-spin" />
              </div>
            ) : (
              <ul className="space-y-2">
                {latestFiveRecords && latestFiveRecords.length > 0 ? (
                  latestFiveRecords.map((record) => (
                    <li
                      key={record._id}
                      className="flex justify-between items-center p-2 rounded-md even:bg-secondary"
                    >
                      <div>
                        <span>{formatDate(record.timestamp)}</span>
                        <span className="text-xs text-muted-foreground ml-2">
                          {typeof record.classSession === 'object' ? record.classSession.topic : 'Session'}
                        </span>
                      </div>
                      <Badge variant={getStatusInfo(record.status).badge as any}>
                        {record.status}
                      </Badge>
                    </li>
                  ))
                ) : (
                  <p className="text-muted-foreground text-sm">No records to display.</p>
                )}
              </ul>
            )}
          </CardContent>
        </Card>
        {/* <FaceRegistration /> FaceRegistration probably needs refactor too but skipping for now */}
        <Card>
          <CardHeader>
            <CardTitle>Face Registration</CardTitle>
            <CardDescription>Settings available in Profile page</CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild variant="outline">
              <Link href="/settings">
                Manage Face ID
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
