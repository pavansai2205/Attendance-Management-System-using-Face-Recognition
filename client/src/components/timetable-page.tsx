'use client';

import { useMemo, useState, useTransition, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  CardFooter,
} from '@/components/ui/card';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/context/AuthContext';
import { useCollection } from '@/hooks/use-data';
import { Loader2, CalendarPlus, CalendarDays, QrCode } from 'lucide-react';
import { api } from '@/lib/api';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { QrGenerator } from '@/components/qr-generator';

const formSchema = z.object({
  courseId: z.string().min(1, 'Please select a course.'),
  startTime: z.string().min(1, 'Please select a start time.'),
  endTime: z.string().min(1, 'Please select an end time.'),
});

interface Course {
  _id: string; // MongoDB uses _id
  name: string;
  description: string;
  instructor: { _id: string, firstName: string, lastName: string } | string; // Populated or ID
}

interface ClassSession {
  _id: string;
  course: string;
  startTime: string; // Dates over API are strings
  endTime: string;
}

interface TimetablePageProps {
  role: 'student' | 'instructor' | string;
}

export default function TimetablePage({ role }: TimetablePageProps) {
  const [isPending, startTransition] = useTransition();
  const { user } = useAuth();
  const { toast } = useToast();

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      courseId: '',
      startTime: '',
      endTime: '',
    },
  });

  // Fetch courses based on role
  const coursesEndpoint = useMemo(() => {
    if (!user) return null;
    if (role === 'instructor') {
      return `/courses?instructorId=${user._id}`; // Mongo uses _id
    }
    return '/courses';
  }, [user, role]);

  const { data: courses, isLoading: isLoadingCourses } = useCollection<Course>(coursesEndpoint);

  const courseIds = useMemo(() => courses?.map(c => c._id) || [], [courses]);

  const [classSessions, setClassSessions] = useState<ClassSession[]>([]);
  const [isLoadingSessions, setIsLoadingSessions] = useState(false);
  const [refreshCounter, setRefreshCounter] = useState(0);

  // Fetch sessions for all relevant courses
  useEffect(() => {
    if (!coursesEndpoint || courseIds.length === 0) {
      setClassSessions([]);
      return;
    }
    setIsLoadingSessions(true);

    const fetchSessions = async () => {
      try {
        const allSessions: ClassSession[] = [];

        // Loop through each course and fetch detailed sessions
        // Optimization: If we had a bulk fetch endpoint, we'd use that.
        const sessionPromises = courseIds.map(id =>
          api.getClassSessions(id)
        );

        const sessionResponses = await Promise.all(sessionPromises);

        for (const response of sessionResponses) {
          // Optimization: If we had a bulk fetch endpoint, we'd use that.
          // Note: api.getClassSessions returns the array directly, not an object with a data property.
          const upcoming = (response as unknown as ClassSession[]).filter(s => new Date(s.startTime) >= new Date());
          allSessions.push(...upcoming);
        }

        allSessions.sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());
        setClassSessions(allSessions);
      } catch (error) {
        console.error("Error fetching class sessions:", error);
        toast({ variant: "destructive", title: "Error", description: "Could not fetch class sessions." });
      } finally {
        setIsLoadingSessions(false);
      }
    };

    fetchSessions();
  }, [coursesEndpoint, courseIds, toast, refreshCounter]);


  async function onSubmit(values: z.infer<typeof formSchema>) {
    startTransition(async () => {
      const startTime = new Date(values.startTime);
      const endTime = new Date(values.endTime);

      // We should update handleCreateClassSession to use API or do it here directly.
      // Assuming handleCreateClassSession was a Server Action.
      // If it was a Server Action, it might still work if it doesn't depend on Firebase.
      // But let's check it. If it used Firebase Admin, it's broken.
      // For now, let's try using the API directly here to be safe and consistent.

      try {
        await api.createClassSession(values.courseId, {
          startTime,
          endTime,
        });

        toast({
          title: 'Class Session Created!',
          description: 'The new session has been added to the timetable.',
        });
        form.reset();
        setRefreshCounter(prev => prev + 1);
      } catch (error: any) {
        toast({
          variant: 'destructive',
          title: 'Error',
          description: error.message || 'Failed to create class session.',
        });
      }
    });
  }

  const isLoading = isLoadingCourses || isLoadingSessions;

  return (
    <div className={`grid gap-6 ${role === 'instructor' ? 'md:grid-cols-2' : 'md:grid-cols-1'}`}>
      {role === 'instructor' && (
        <Card>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)}>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <CalendarPlus />
                  <span>Add Class Session</span>
                </CardTitle>
                <CardDescription>
                  Schedule a new class session for one of your courses.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <FormField
                  control={form.control}
                  name="courseId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Course</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value} disabled={isLoadingCourses}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select a course to schedule a session for" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {isLoadingCourses ? (
                            <SelectItem value="loading" disabled>Loading courses...</SelectItem>
                          ) : (
                            courses?.map(course => (
                              <SelectItem key={course._id} value={course._id}>{course.name}</SelectItem>
                            ))
                          )}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="startTime"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Start Time</FormLabel>
                      <FormControl>
                        <Input type="datetime-local" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="endTime"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>End Time</FormLabel>
                      <FormControl>
                        <Input type="datetime-local" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </CardContent>
              <CardFooter>
                <Button type="submit" className="w-full" disabled={isPending}>
                  {isPending ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <CalendarPlus className="mr-2" />
                  )}
                  {isPending ? 'Scheduling...' : 'Add Session'}
                </Button>
              </CardFooter>
            </form>
          </Form>
        </Card>
      )}

      <Card className={role === 'student' ? 'md:col-span-1' : ''}>
        <CardHeader>
          <CardTitle className='flex items-center gap-2'>
            <CalendarDays />
            <span>Upcoming Sessions</span>
          </CardTitle>
          <CardDescription>
            {role === 'instructor' ? 'Here are all the upcoming sessions for your courses.' : 'Here are all the upcoming class sessions.'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? <div className='flex justify-center items-center h-40'><Loader2 className="h-8 w-8 animate-spin" /></div> : (
            <ul className="space-y-2">
              {classSessions.length > 0 ? classSessions.map((session) => (
                <li key={session._id} className="flex justify-between items-center p-2 rounded-md even:bg-secondary">
                  <div>
                    <span className='font-semibold'>{courses?.find(c => c._id === session.course)?.name || 'Unknown Course'}</span>
                    <p className="text-sm text-muted-foreground">
                      {new Date(session.startTime).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })} - {new Date(session.endTime).toLocaleString([], { timeStyle: 'short' })}
                    </p>
                  </div>
                </li>
              )) : <p className='text-muted-foreground text-sm text-center py-8'>No upcoming sessions scheduled.</p>}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
