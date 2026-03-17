
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

export const api = {
    // Helpers
    async get(endpoint: string) {
        const res = await fetch(`${API_BASE_URL}${endpoint}`);
        if (!res.ok) throw new Error(`API Error: ${res.statusText}`);
        return res.json();
    },

    async post(endpoint: string, data: any) {
        const res = await fetch(`${API_BASE_URL}${endpoint}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data),
        });
        if (!res.ok) {
            const errorData = await res.json();
            throw new Error(errorData.message || `API Error: ${res.statusText}`);
        }
        return res.json();
    },

    async put(endpoint: string, data: any) {
        const res = await fetch(`${API_BASE_URL}${endpoint}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data),
        });
        if (!res.ok) throw new Error(`API Error: ${res.statusText}`);
        return res.json();
    },

    async delete(endpoint: string) {
        const res = await fetch(`${API_BASE_URL}${endpoint}`, {
            method: 'DELETE',
        });
        if (!res.ok) throw new Error(`API Error: ${res.statusText}`);
        return res.json();
    },

    // Specific API methods
    async getAttendanceRecords(studentId: string) {
        return this.get(`/attendance/${studentId}`);
    },

    async markAttendance(data: any) {
        return this.post('/attendance', data);
    },

    async getUserById(id: string) {
        return this.get(`/users/${id}`);
    },

    async getUsers() {
        return this.get('/users');
    },

    async updateFaceTemplate(userId: string, faceTemplate: string) {
        return this.put(`/users/${userId}/face-template`, { faceTemplate });
    },

    async updateUser(userId: string, userData: any) {
        return this.put(`/users/${userId}`, userData);
    },

    async createClassSession(courseId: string, sessionData: any) {
        return this.post(`/courses/${courseId}/sessions`, sessionData);
    },

    async getAttendanceReport(courseId: string, startDate: Date, endDate: Date) {
        const startStr = startDate.toISOString();
        const endStr = endDate.toISOString();
        return this.get(`/attendance/report?courseId=${courseId}&startDate=${startStr}&endDate=${endStr}`);
    },

    async login(credentials: any) {
        return this.post('/users/login', credentials);
    },

    async register(userData: any) {
        return this.post('/users', userData);
    },

    async getCourses(instructorId?: string) {
        let url = '/courses';
        if (instructorId) {
            url += `?instructorId=${instructorId}`;
        }
        return this.get(url);
    },

    async getClassSessions(courseId: string) {
        return this.get(`/courses/${courseId}/sessions`);
    },

    async createCourse(courseData: any) {
        return this.post('/courses', courseData);
    },

    async addMark(data: any) {
        return this.post('/marks', data);
    },

    async getMarks() {
        return this.get('/marks');
    },

    async generateQrToken(sessionId: string) {
        return this.get(`/attendance/session/${sessionId}/qr`);
    },

    async markQrAttendance(token: string, studentId: string) {
        return this.post('/attendance/qr', { token, studentId });
    }
};
