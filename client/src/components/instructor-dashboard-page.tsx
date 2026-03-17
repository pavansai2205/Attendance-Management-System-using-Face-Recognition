'use client';

import { useState, useTransition, useMemo } from 'react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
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
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import { Button } from '@/components/ui/button';
import { Wand2, Loader2, ArrowRight } from 'lucide-react';
import type { AttendanceStatus } from '@/lib/types';
import Image from 'next/image';
import Link from 'next/link';
import { handleSummarizeTrends } from '@/app/actions';
import { useCollection } from '@/hooks/use-data';
import type { Student, AttendanceRecord } from '@/lib/types';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/lib/api';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Plus, BookOpen } from 'lucide-react';
import { useToast } from "@/hooks/use-toast";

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

export default function InstructorDashboardPage() {
  const [isPending, startTransition] = useTransition();
  const [summary, setSummary] = useState('');
  const [error, setError] = useState('');
  const { user } = useAuth();
  const { toast } = useToast();
  const [isCreateCourseOpen, setIsCreateCourseOpen] = useState(false);
  const [isCreatingCourse, setIsCreatingCourse] = useState(false);

  // Form State
  const [newCourseName, setNewCourseName] = useState('');
  const [newCourseCode, setNewCourseCode] = useState('');
  const [newCourseDescription, setNewCourseDescription] = useState('');

  const handleCreateCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    setIsCreatingCourse(true);
    try {
      await api.createCourse({
        name: newCourseName,
        code: newCourseCode,
        description: newCourseDescription,
        instructorId: user._id
      });

      toast({
        title: "Course Created",
        description: `Successfully created ${newCourseName}.`,
      });

      setIsCreateCourseOpen(false);
      setNewCourseName('');
      setNewCourseCode('');
      setNewCourseDescription('');
      // Ideally trigger a refresh of course list if it was visible here, but it's okay for now.
    } catch (err: any) {
      toast({
        variant: "destructive",
        title: "Error",
        description: err.message || "Failed to create course.",
      });
    } finally {
      setIsCreatingCourse(false);
    }
  };

  // 1. Fetch all students
  const { data: studentsData, isLoading: isLoadingStudents } = useCollection<Omit<Student, 'attendanceHistory' | 'attendanceStatus'>>('/users?role=student');

  // 2. Fetch today's attendance records
  const { data: attendanceRecords, isLoading: isLoadingAttendance } = useCollection<AttendanceRecord>('/attendance');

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
      // MongoDB use _id
      const record = todayRecords?.find(r => (typeof r.student === 'string' ? r.student : r.student._id) === student._id);
      const status: AttendanceStatus = record ? (record.status as AttendanceStatus) : 'Absent';
      // faceTemplate is a 128-d number array (not a URL) — always use pravatar placeholder
      const avatarUrl = `https://i.pravatar.cc/150?u=${student._id}`;
      return {
        ...student,
        id: student._id, // Map _id to id
        name: `${student.firstName} ${student.lastName}`,
        avatar: avatarUrl,
        attendanceStatus: status,
      };
    });
  }, [studentsData, todayRecords]);


  const presentStudents = useMemo(() => studentsWithAttendance.filter(s => s.attendanceStatus === 'Present').length, [studentsWithAttendance]);
  const totalStudents = useMemo(() => studentsWithAttendance.length, [studentsWithAttendance]);
  const attendancePercentage = useMemo(() => totalStudents > 0 ? Math.round((presentStudents / totalStudents) * 100) : 0, [presentStudents, totalStudents]);

  const onSummarize = () => {
    startTransition(async () => {
      setError('');
      setSummary('');
      if (!attendanceRecords || attendanceRecords.length === 0) {
        setError('No attendance data available to summarize.');
        return;
      }
      // Re-map for the AI action if needed, or update the action to handle raw data
      const result = await handleSummarizeTrends("CS101", JSON.stringify(attendanceRecords));
      if (result.success) {
        setSummary(result.summary || '');
      } else {
        setError(result.error || 'An unknown error occurred.');
      }
    });
  };

  // This is mock data for now. A real implementation would query historical data.
  const chartData = useMemo(() => {
    const last7Days = Array.from({ length: 7 }).map((_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - i);
      return d;
    }).reverse();

    return last7Days.map(date => {
      const present = Math.floor(Math.random() * (totalStudents > 0 ? totalStudents : 10 - 2)) + 2;
      const absent = (totalStudents > 0 ? totalStudents : 10) - present;
      return {
        date: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        Present: present,
        Absent: absent,
      };
    });
  }, [totalStudents]);


  const isLoading = isLoadingStudents || isLoadingAttendance;


  return (
    <div className="grid gap-4 md:gap-6">
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
        <Card className="bg-primary/5 border-primary/20">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Quick Actions
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Dialog open={isCreateCourseOpen} onOpenChange={setIsCreateCourseOpen}>
              <DialogTrigger asChild>
                <Button className="w-full">
                  <Plus className="mr-2 h-4 w-4" />
                  Create Course
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Create New Course</DialogTitle>
                  <DialogDescription>
                    Add a new course to your teaching schedule.
                  </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleCreateCourse} className="space-y-4 py-4">
                  <div className="space-y-2">
                    <Label htmlFor="name">Course Name</Label>
                    <Input
                      id="name"
                      placeholder="e.g. Introduction to Computer Science"
                      value={newCourseName}
                      onChange={(e) => setNewCourseName(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="code">Course Code</Label>
                    <Input
                      id="code"
                      placeholder="e.g. CS101"
                      value={newCourseCode}
                      onChange={(e) => setNewCourseCode(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="description">Description</Label>
                    <Textarea
                      id="description"
                      placeholder="Brief description of the course..."
                      value={newCourseDescription}
                      onChange={(e) => setNewCourseDescription(e.target.value)}
                    />
                  </div>
                  <DialogFooter>
                    <Button type="submit" disabled={isCreatingCourse}>
                      {isCreatingCourse ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : "Create Course"}
                    </Button>
                  </DialogFooter>
                </form>
              </DialogContent>
            </Dialog>
            <Button variant="outline" className="w-full mt-2" asChild>
              <Link href="/timetable">
                <BookOpen className="mr-2 h-4 w-4" />
                Schedule Class
              </Link>
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Overall Attendance</CardTitle>
            <CardDescription>Today's attendance rate</CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? <Loader2 className="h-6 w-6 animate-spin" /> : (
              <>
                <div className="flex items-end justify-between">
                  <span className="text-3xl font-bold">{attendancePercentage}%</span>
                </div>
                <Progress value={attendancePercentage} className="mt-2" />
              </>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Students Present</CardTitle>
            <CardDescription>Total students marked present</CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? <Loader2 className="h-6 w-6 animate-spin" /> : <div className="text-3xl font-bold">{presentStudents}</div>}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Students Absent</CardTitle>
            <CardDescription>Total students marked absent</CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? <Loader2 className="h-6 w-6 animate-spin" /> : <div className="text-3xl font-bold">{totalStudents - presentStudents}</div>}
          </CardContent>
        </Card>
        <Card className="bg-primary/10 border-primary/40">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Wand2 className="text-primary" />
              <span>AI-Powered Insights</span>
            </CardTitle>
            <CardDescription>Get a summary of attendance trends.</CardDescription>
          </CardHeader>
          <CardContent>
            {summary && <p className="text-sm text-foreground/80 mb-4">{summary}</p>}
            {error && <p className="text-sm text-destructive mb-4">{error}</p>}
            <Button onClick={onSummarize} disabled={isPending || isLoading} className="w-full">
              {isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Wand2 className="mr-2 h-4 w-4" />}
              {isPending ? 'Analyzing...' : 'Summarize Trends'}
            </Button>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Weekly Attendance Trend</CardTitle>
            <CardDescription>Mock attendance data</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="date" tickLine={false} axisLine={false} />
                <YAxis tickLine={false} axisLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'hsl(var(--background))',
                    borderColor: 'hsl(var(--border))',
                  }}
                />
                <Legend iconType="circle" />
                <Bar dataKey="Present" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Absent" fill="hsl(var(--destructive))" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Today's Roll</CardTitle>
            <CardDescription>Live attendance status for all students.</CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? <div className='flex justify-center items-center h-40'><Loader2 className="h-8 w-8 animate-spin" /></div> : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Student</TableHead>
                    <TableHead>ID</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {studentsWithAttendance.map((student) => (
                    <TableRow key={student.id}>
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
                      <TableCell className="text-muted-foreground">{student.id}</TableCell>
                      <TableCell>
                        <Badge variant={statusVariant[student.attendanceStatus]}>{student.attendanceStatus}</Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <Button asChild variant="ghost" size="icon">
                          <Link href={`/students/${student.id}`}>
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
    </div>
  );
}
