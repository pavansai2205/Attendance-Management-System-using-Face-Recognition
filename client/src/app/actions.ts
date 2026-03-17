'use server';

export type AbsenceJustificationInput = { 
    studentName: string; 
    professorName?: string; 
    courseName?: string; 
    date?: string; 
    reason?: string; 
    absenceReason?: string;
    additionalDetails?: string; 
};
import { api } from '@/lib/api';

// We no longer need this separate Genkit detectFace flow since the backend handles it.
// However, the frontend attendance taker uses this to quickly "detect" a face before sending for recognition 
// to avoid spamming the backend. We can mock it to always return true, or implement a lightweight browser check later.
// For now, we'll just bypass the Genkit flow and assume a face is detected if an image is provided.
export async function handleDetectFace(photoDataUri: string) {
    try {
        if (!photoDataUri) throw new Error("No photo provided");
        return { success: true, faceDetected: true };
    } catch (error) {
        console.error(error);
        return { success: false, error: 'Failed to process image.' };
    }
}

export async function handleSummarizeTrends(courseName: string, attendanceRecords: string) {
    try {
        const records = JSON.parse(attendanceRecords);
        const present = records.filter((r: any) => r.status === 'Present').length;
        const absent = records.filter((r: any) => r.status === 'Absent').length;
        const total = present + absent || 1;
        const rate = Math.round((present / total) * 100);
        
        const summary = `Based on the recent data for ${courseName}, the attendance rate is ${rate}%. Out of ${present + absent} recorded instances, ${present} were present and ${absent} were absent. Keep tracking to ensure students stay engaged.`;
        
        return { success: true, summary: summary };
    } catch (error) {
        console.error(error);
        return { success: false, error: 'Failed to summarize trends.' };
    }
}

export async function handleGenerateJustification(input: AbsenceJustificationInput) {
    try {
        const emailDraft = `Dear Instructor,\n\nI am writing to inform you that I will be absent on ${input.date} due to: ${input.reason}.\n\nThank you for understanding.\n\nSincerely,\n${input.studentName}`;
        return { success: true, emailDraft };
    } catch (error) {
        console.error(error);
        return { success: false, error: 'Failed to generate justification.' };
    }
}

export async function handleVerifyAndMarkAttendance(photoDataUri: string, studentId: string) {
    try {
        // Find a valid class session ID for the demo
        const courses = await api.getCourses();
        let classSessionId = "";

        if (courses && courses.length > 0) {
            const sessions = await api.getClassSessions(courses[0]._id);
            if (sessions && sessions.length > 0) {
                const now = new Date();
                const currentSession = sessions.find((s: any) => {
                    const start = new Date(s.startTime);
                    const end = new Date(s.endTime);
                    return now >= start && now <= end;
                });

                if (currentSession) {
                    classSessionId = currentSession._id;
                } else {
                    classSessionId = sessions[sessions.length - 1]._id;
                }
            }
        }

        if (!classSessionId) {
            return { success: false, error: 'No active class session found to mark attendance for.' };
        }

        // Call the new backend endpoint directly
        const result = await api.post('/attendance/verify', {
            image: photoDataUri,
            studentId,
            classSessionId
        });

        return { success: true, attendanceRecord: result.attendanceRecord };
    } catch (error: any) {
        console.error("handleVerifyAndMarkAttendance error:", error.message || error);
        return { success: false, error: error.message || 'Failed to verify face or mark attendance.' };
    }
}

export async function handleRecognizeAndMarkAttendance(photoDataUri: string) {
    try {
        // DYNAMIC SESSION FETCHING
        const courses = await api.getCourses();
        let classSessionId = "";

        if (courses && courses.length > 0) {
            const sessions = await api.getClassSessions(courses[0]._id);
            if (sessions && sessions.length > 0) {
                const now = new Date();
                const currentSession = sessions.find((s: any) => {
                    const start = new Date(s.startTime);
                    const end = new Date(s.endTime);
                    return now >= start && now <= end;
                });

                if (currentSession) {
                    classSessionId = currentSession._id;
                } else {
                    classSessionId = sessions[sessions.length - 1]._id;
                }
            }
        }

        if (!classSessionId) {
            return { success: false, error: 'No active class session found. Please schedule a session first.' };
        }

        // Call the backend endpoint
        const result = await api.post('/attendance/recognize', {
            image: photoDataUri,
            classSessionId
        });

        return { success: true, studentName: `${result.student.firstName} ${result.student.lastName}` };
    } catch (error: any) {
        console.error("handleRecognizeAndMarkAttendance Error:", error.message || error);
        return { success: false, error: error.message || 'Failed to recognize student or mark attendance.' };
    }
}

export async function handleUpdateFaceTemplate(photoDataUri: string, userId: string) {
    try {
        // We now directly update the template in the backend, which will call the Python service to extract embeddings.
        await api.updateFaceTemplate(userId, photoDataUri);

        return { success: true };
    } catch (error: any) {
        console.error('Error updating face template:', error);
        return { success: false, error: error.message || 'Failed to update profile picture.' };
    }
}

export async function handleRemoveFaceTemplate(userId: string) {
    try {
        await api.updateFaceTemplate(userId, ''); // Pass empty string or null to clear

        return { success: true };
    } catch (error) {
        console.error('Error removing face template:', error);
        return { success: false, error: 'Failed to remove profile picture.' };
    }
}


export async function handleCreateClassSession(courseId: string, startTime: Date, endTime: Date) {
    try {
        if (!courseId || !startTime || !endTime) {
            return { success: false, error: 'Missing required fields.' };
        }

        if (startTime >= endTime) {
            return { success: false, error: 'Start time must be before end time.' };
        }

        const newSession = {
            startTime: startTime,
            endTime: endTime,
        };

        await api.createClassSession(courseId, newSession);

        return { success: true };
    } catch (error) {
        console.error('Error creating class session:', error);
        return { success: false, error: 'Failed to create class session.' };
    }
}

export async function handleGenerateReport(courseId: string, startDate: Date, endDate: Date) {
    try {
        const report = await api.getAttendanceReport(courseId, startDate, endDate);
        return { success: true, report: report };

    } catch (error) {
        console.error('Error generating report:', error);
        return { success: false, error: 'Failed to generate report.' };
    }
}

export async function handleAddMark(studentId: string, courseId: string, assignmentName: string, score: number, totalScore: number) {
    try {
        await api.addMark({
            studentId,
            courseId,
            assignmentName,
            score,
            totalScore
        });
        return { success: true };
    } catch (error: any) {
        console.error('Error adding mark:', error);
        return { success: false, error: error.message || 'Failed to add mark.' };
    }
}
