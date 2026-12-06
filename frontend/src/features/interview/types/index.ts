export interface InterviewSession {
  id: string;
  targetRole: string;
  sessionData: string; // JSON string
  evaluationData?: string | null; // Persisted evaluation JSON string
  createdAt: string;
  updatedAt: string;
}

export interface InterviewSessionData {
  questions: InterviewQuestion[];
  isTemplateFallback?: boolean;
  source?: string;
  mode?: 'ROLE' | 'DSA' | string;
  roundFocus?: string;
  difficultyFilter?: string;
  practiceSet?: number;
}

export interface InterviewQuestion {
  id?: string;
  title?: string;
  question: string;
  expectedAnswer: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  round?: string;
  hint?: string;
  starterJava?: string;
  starterPython?: string;
  starterJs?: string;
}

export interface InterviewRequest {
  mode?: 'ROLE' | 'DSA';
  targetRole: string;
  questionCount?: number;
  roundFocus?: string;
  difficultyFilter?: string;
  practiceSet?: number | null;
}

export interface AnswerItem {
  question: string;
  expectedAnswer: string;
  userAnswer: string;
}

export interface InterviewEvaluationRequest {
  sessionId?: string;
  answers: AnswerItem[];
}

export interface FeedbackItem {
  question: string;
  score: number;
  feedback: string;
}

export interface InterviewEvaluationResponse {
  overallScore: number;
  isFallbackEvaluation?: boolean;
  feedback: FeedbackItem[];
}
