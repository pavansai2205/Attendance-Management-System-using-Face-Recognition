'use client';

import { useState, useEffect, useMemo } from 'react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { QrCode, Loader2 } from 'lucide-react';
import { api } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { useCollection } from '@/hooks/use-data';
import { QrGenerator } from '@/components/qr-generator';

interface Course {
  _id: string;
  name: string;
}

interface ClassSession {
  _id: string;
  course: string;
  startTime: string;
  endTime: string;
  topic?: string;
}

export function InstructorQrSection() {
  const { user } = useAuth();
  
  const coursesEndpoint = user ? `/courses?instructorId=${user._id}` : null;
  const { data: courses, isLoading: isLoadingCourses } = useCollection<Course>(coursesEndpoint);
  
  const [selectedCourse, setSelectedCourse] = useState<string>('');
  const [sessions, setSessions] = useState<ClassSession[]>([]);
  const [selectedSession, setSelectedSession] = useState<string>('');
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [isLoadingSessions, setIsLoadingSessions] = useState(false);

  useEffect(() => {
    if (!selectedCourse) {
      setSessions([]);
      setSelectedSession('');
      setIsGenerating(false);
      return;
    }

    const fetchSessions = async () => {
      setIsLoadingSessions(true);
      try {
        const response = await api.getClassSessions(selectedCourse);
        // Find upcoming or today's sessions. Let's just show all for simplicity, mostly future ones.
        const upcoming = (response as any as ClassSession[])
          .filter(s => new Date(s.endTime) >= new Date()) // Session hasn't ended completely
          .sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());
        setSessions(upcoming);
      } catch (err) {
        console.error("Failed to fetch sessions", err);
      } finally {
        setIsLoadingSessions(false);
      }
    };
    
    fetchSessions();
  }, [selectedCourse]);

  const handleGenerate = () => {
    if (selectedSession) {
      setIsGenerating(true);
    }
  };

  const handleReset = () => {
    setIsGenerating(false);
    setSelectedSession('');
  };

  return (
    <Card className="bg-primary/5 border-primary/20">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <QrCode className="text-primary" />
          <span>Generate QR Attendance</span>
        </CardTitle>
        <CardDescription>Select an active session to generate a secure attendance code.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {!isGenerating ? (
          <>
            <div className="space-y-2">
              <Select value={selectedCourse} onValueChange={setSelectedCourse} disabled={isLoadingCourses}>
                <SelectTrigger>
                  <SelectValue placeholder="Select Course" />
                </SelectTrigger>
                <SelectContent>
                  {isLoadingCourses ? (
                    <SelectItem value="loading" disabled>Loading...</SelectItem>
                  ) : courses && courses.length > 0 ? (
                    courses.map(course => (
                      <SelectItem key={course._id} value={course._id}>{course.name}</SelectItem>
                    ))
                  ) : (
                    <SelectItem value="none" disabled>No courses found</SelectItem>
                  )}
                </SelectContent>
              </Select>
            </div>
            
            {selectedCourse && (
              <div className="space-y-2">
                <Select value={selectedSession} onValueChange={setSelectedSession} disabled={isLoadingSessions}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select Session" />
                  </SelectTrigger>
                  <SelectContent>
                    {isLoadingSessions ? (
                      <SelectItem value="loading" disabled>Loading...</SelectItem>
                    ) : sessions.length > 0 ? (
                      sessions.map(session => (
                        <SelectItem key={session._id} value={session._id}>
                          {new Date(session.startTime).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}
                        </SelectItem>
                      ))
                    ) : (
                      <SelectItem value="none" disabled>No active sessions</SelectItem>
                    )}
                  </SelectContent>
                </Select>
              </div>
            )}
            
            <Button 
                onClick={handleGenerate} 
                disabled={!selectedSession} 
                className="w-full gap-2"
            >
              <QrCode className="w-4 h-4" />
              Generate QR Code
            </Button>
          </>
        ) : (
          <div className="flex flex-col items-center">
            <QrGenerator sessionId={selectedSession} />
            <Button variant="ghost" size="sm" onClick={handleReset} className="mt-4">
               Dismiss
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
