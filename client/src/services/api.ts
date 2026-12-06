import { 
  User, 
  UserPreferences, 
  UserSettings, 
  Roadmap, 
  Lesson, 
  Question, 
  EvaluationResult, 
  DashboardStats 
} from '../types';

const API_BASE = '/api';

class ApiService {
  private getToken(): string | null {
    return localStorage.getItem('c3_auth_token');
  }

  public setToken(token: string) {
    localStorage.setItem('c3_auth_token', token);
  }

  public removeToken() {
    localStorage.removeItem('c3_auth_token');
  }

  private async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const token = this.getToken();
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(options.headers as Record<string, string> || {}),
    };

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const response = await fetch(`${API_BASE}${endpoint}`, {
      ...options,
      headers,
    });

    if (response.status === 401) {
      this.removeToken();
      // If unauthorized on protected route, let caller handle or redirect
    }

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error || 'An unexpected error occurred');
    }

    return data as T;
  }

  // --- Auth ---
  public async signup(email: string, password: string, name: string) {
    return this.request<{ token: string; user: User }>('/auth/signup', {
      method: 'POST',
      body: JSON.stringify({ email, password, name }),
    });
  }

  public async login(email: string, password: string) {
    return this.request<{ token: string; user: User }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
  }

  public async demoLogin() {
    return this.request<{ token: string; user: User }>('/auth/demo-login', {
      method: 'POST',
    });
  }

  public async getProfile() {
    return this.request<{
      user: User;
      preferences: UserPreferences;
      settings: UserSettings;
      achievements: any[];
    }>('/auth/me');
  }

  public async updatePreferences(preferences: Partial<UserPreferences>) {
    return this.request<{ message: string; preferences: UserPreferences }>('/auth/preferences', {
      method: 'PUT',
      body: JSON.stringify(preferences),
    });
  }

  public async updateSettings(settings: { gemini_api_key?: string; preferred_model?: string; dark_mode?: boolean }) {
    return this.request<{ message: string; settings: UserSettings }>('/auth/settings', {
      method: 'PUT',
      body: JSON.stringify(settings),
    });
  }

  // --- Roadmaps ---
  public async getRoadmaps() {
    return this.request<Roadmap[]>('/roadmaps');
  }

  public async getRoadmap(id: string) {
    return this.request<Roadmap>(`/roadmaps/${id}`);
  }

  public async createRoadmap(params: {
    subject: string;
    deadline_date: string;
    daily_study_minutes: number;
    source_material_id?: string;
  }) {
    return this.request<{ message: string; roadmapId: string; roadmap: Roadmap }>('/roadmaps', {
      method: 'POST',
      body: JSON.stringify(params),
    });
  }

  public async updateRoadmap(id: string, params: {
    deadline_date?: string;
    daily_study_minutes?: number;
    status?: 'active' | 'paused' | 'completed';
    title?: string;
  }) {
    return this.request<{ message: string; paceResult: any }>(`/roadmaps/${id}`, {
      method: 'PUT',
      body: JSON.stringify(params),
    });
  }

  public async deleteRoadmap(id: string) {
    return this.request<{ message: string }>(`/roadmaps/${id}`, {
      method: 'DELETE',
    });
  }

  // --- Learning Workspace & Mastery Loop ---
  public async getTopicLessonAndQuestions(topicId: string) {
    return this.request<{
      topic: any;
      lesson: Lesson;
      questions: Question[];
      pastAttempts: any[];
    }>(`/learning/topic/${topicId}`);
  }

  public async evaluateSubmission(topicId: string, answers: { questionId: string; userAnswer: any }[], customThreshold?: number) {
    return this.request<EvaluationResult>('/learning/evaluate', {
      method: 'POST',
      body: JSON.stringify({ topicId, answers, customThreshold }),
    });
  }

  public async askDoubt(topicId: string, question: string) {
    return this.request<{
      answer: string;
      xpEarned: number;
      totalXp: number;
      levelInfo: any;
    }>('/learning/doubt', {
      method: 'POST',
      body: JSON.stringify({ topicId, question }),
    });
  }

  public async completeLesson(topicId: string) {
    return this.request<{
      xpEarned: number;
      totalXp: number;
      levelInfo: any;
    }>('/learning/complete-lesson', {
      method: 'POST',
      body: JSON.stringify({ topicId }),
    });
  }

  public async markRevision(topicId: string) {
    return this.request<{ message: string }>('/learning/mark-revision', {
      method: 'POST',
      body: JSON.stringify({ topicId }),
    });
  }

  // --- Material Upload ---
  public async uploadMaterial(file: File) {
    const token = this.getToken();
    const formData = new FormData();
    formData.append('file', file);

    const headers: Record<string, string> = {};
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const response = await fetch(`${API_BASE}/upload`, {
      method: 'POST',
      headers,
      body: formData,
    });

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error || 'Failed to upload material');
    }

    return data as {
      materialId: string;
      filename: string;
      fileSize: number;
      wordCount: number;
      detectedSubject: string;
      summary: string;
      previewText: string;
    };
  }

  // --- Analytics ---
  public async getDashboardAnalytics() {
    return this.request<DashboardStats>('/analytics/dashboard');
  }
}

export const api = new ApiService();
