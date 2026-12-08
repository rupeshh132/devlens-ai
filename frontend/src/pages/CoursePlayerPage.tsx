import { useState, useEffect, useCallback, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { api } from '@/lib/api';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { useFocusMode } from '../features/lms/context/FocusModeContext';
import { getApiErrorMessage } from '@/utils/apiError';
import { DetailStudySkeleton } from '@/components/ui/PageSkeletons';
import {
  Play,
  PlayCircle,
  Lock,
  Maximize,
  Minimize,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  ArrowLeft,
  Code,
  ExternalLink,
  FileText,
  File,
  Download,
  Menu,
  X,
  ClipboardCheck,
  RotateCcw,
  Award,
  Sparkles,
  Clock,
  ChevronDown,
  ChevronRight,
  BookOpen,
  Video,
  Loader2,
  Eye,
  Trophy,
} from 'lucide-react';
import { toast } from 'sonner';
import { useQueryClient } from '@tanstack/react-query';
import { CohortLeaderboardModal } from '@/components/lms/CohortLeaderboardModal';

interface SubtopicItem {
  title: string;
  summary?: string;
  videoUrl?: string;
  duration?: string;
  durationMinutes?: number;
  keyTakeaways?: string[];
}

interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex?: number;
  explanation?: string;
}

interface QuizPayload {
  title?: string;
  passingScore?: number;
  questions: QuizQuestion[];
}

interface PracticeSetResult {
  score: number;
  passingScore: number;
  passed: boolean;
  correctCount: number;
  totalQuestions: number;
  xpAwarded: number;
  nextModuleUnlocked: boolean;
  results: Array<{
    id: string;
    question: string;
    selectedIndex: number | null;
    correctIndex: number;
    correct: boolean;
    explanation: string;
  }>;
}

const toEmbedUrl = (url: string): string => {
  if (!url) return '';
  if (url.includes('watch?v=')) {
    return url.replace('watch?v=', 'embed/') + '?rel=0&modestbranding=1';
  }
  if (url.includes('youtu.be/')) {
    const idPart = url.split('youtu.be/')[1]?.split('?')[0] || '';
    return `https://www.youtube.com/embed/${idPart}?rel=0&modestbranding=1`;
  }
  return url.includes('?') ? `${url}&rel=0` : `${url}?rel=0`;
};

const toWatchUrl = (url: string): string => {
  if (!url) return '';
  const m = url.match(/embed\/([a-zA-Z0-9_-]+)/);
  if (m) return `https://www.youtube.com/watch?v=${m[1]}`;
  return url;
};

const safeParseJson = <T,>(raw?: string | null): T | null => {
  if (!raw || typeof raw !== 'string') return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
};

const slugifyFilename = (raw?: string): string => {
  const base = (raw || 'preplens-module-notes')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return `${base || 'preplens-module-notes'}.pdf`;
};

export function CoursePlayerPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { isStrictMode, enterStrictMode, exitStrictMode } = useFocusMode();

  const [loading, setLoading] = useState(true);
  const [courseData, setCourseData] = useState<any>(null);
  const [activeModuleId, setActiveModuleId] = useState<string | null>(null);
  const [activeSubtopicIdx, setActiveSubtopicIdx] = useState(0);
  const [activeLessonTab, setActiveLessonTab] = useState<'video' | 'notes' | 'pdf'>('video');
  const [collapsedTopics, setCollapsedTopics] = useState<Record<string, boolean>>({});
  const [submitting, setSubmitting] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isLeaderboardOpen, setIsLeaderboardOpen] = useState(false);

  // Authenticated Branded Master Notes PDF Reader & Downloader
  const [isPdfModalOpen, setIsPdfModalOpen] = useState(false);
  const [pdfBlobUrl, setPdfBlobUrl] = useState<string | null>(null);
  const [pdfLoading, setPdfLoading] = useState(false);
  const [pdfDownloading, setPdfDownloading] = useState(false);
  const [pdfError, setPdfError] = useState<string | null>(null);

  // Practice set state
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});
  const [quizResult, setQuizResult] = useState<PracticeSetResult | null>(null);
  const [submittingQuiz, setSubmittingQuiz] = useState(false);

  const revokeCurrentBlob = useCallback((url: string | null) => {
    if (url) URL.revokeObjectURL(url);
  }, []);

  const fetchCourse = useCallback(
    async (preferredModuleId?: string | null) => {
      if (!id) return;
      try {
        const res = await api.get(`/courses/${id}/play`);
        const data = res.data;
        setCourseData(data);

        const modules = Array.isArray(data?.modules) ? data.modules : [];
        const progress = Array.isArray(data?.userProgress) ? data.userProgress : [];

        if (preferredModuleId && modules.some((m: any) => m.id === preferredModuleId)) {
          setActiveModuleId(preferredModuleId);
        } else {
          const inProgress = progress.find(
            (p: any) => p.status === 'IN_PROGRESS' || p.status === 'PENDING_REVIEW' || p.status === 'REJECTED'
          );
          if (inProgress?.module?.id) {
            setActiveModuleId(inProgress.module.id);
          } else if (modules.length > 0) {
            setActiveModuleId(modules[0].id);
          }
        }
      } catch (error: any) {
        if (error?.response?.status === 403 || error?.response?.status === 409) {
          toast.error('Please unlock or enroll in this track first.');
          navigate('/courses');
        } else {
          toast.error(getApiErrorMessage(error, 'Failed to load course environment.'));
        }
      } finally {
        setLoading(false);
      }
    },
    [id, navigate]
  );

  useEffect(() => {
    fetchCourse();
  }, [fetchCourse]);

  const modules: any[] = useMemo(() => (Array.isArray(courseData?.modules) ? courseData.modules : []), [courseData]);
  const userProgress: any[] = useMemo(
    () => (Array.isArray(courseData?.userProgress) ? courseData.userProgress : []),
    [courseData]
  );

  const activeModule = useMemo(
    () => modules.find((m) => m.id === activeModuleId) || modules[0] || null,
    [modules, activeModuleId]
  );

  const topicGroups = useMemo(() => {
    const groups: Array<{ topic: string; items: any[] }> = [];
    const map = new Map<string, any[]>();
    for (const mod of modules) {
      const topic = (mod.topicGroup && String(mod.topicGroup).trim()) || 'Course Curriculum';
      if (!map.has(topic)) {
        const arr: any[] = [];
        map.set(topic, arr);
        groups.push({ topic, items: arr });
      }
      map.get(topic)!.push(mod);
    }
    return groups;
  }, [modules]);

  const subtopics: SubtopicItem[] = useMemo(() => {
    const parsed = safeParseJson<SubtopicItem[]>(activeModule?.subtopicsJson);
    return Array.isArray(parsed) ? parsed : [];
  }, [activeModule]);

  const quizPayload: QuizPayload | null = useMemo(() => {
    const parsed = safeParseJson<QuizPayload>(activeModule?.quizData);
    return parsed && Array.isArray(parsed.questions) ? parsed : null;
  }, [activeModule]);

  // Reset UI states cleanly on module switch and clean up blob URLs
  useEffect(() => {
    setActiveSubtopicIdx(0);
    setActiveLessonTab('video');
    setQuizAnswers({});
    setQuizResult(null);
    setIsPdfModalOpen(false);
    setPdfError(null);
    setPdfBlobUrl((prev) => {
      revokeCurrentBlob(prev);
      return null;
    });
  }, [activeModule?.id, revokeCurrentBlob]);

  useEffect(() => {
    return () => {
      revokeCurrentBlob(pdfBlobUrl);
    };
  }, [pdfBlobUrl, revokeCurrentBlob]);

  const fetchModulePdfBlob = useCallback(async (moduleId: string): Promise<string> => {
    const res = await api.get(`/courses/modules/${moduleId}/notes-pdf`, {
      responseType: 'blob',
    });
    const pdfBlob = new Blob([res.data], { type: 'application/pdf' });
    return URL.createObjectURL(pdfBlob);
  }, []);

  const handleOpenPdfReader = async () => {
    if (!activeModule?.id) return;
    setIsPdfModalOpen(true);
    setPdfError(null);
    if (pdfBlobUrl) return;

    setPdfLoading(true);
    try {
      const url = await fetchModulePdfBlob(activeModule.id);
      setPdfBlobUrl(url);
    } catch (err: unknown) {
      const msg = getApiErrorMessage(err, 'Unable to load Master Notes PDF. Please try again.');
      setPdfError(msg);
      toast.error(msg);
    } finally {
      setPdfLoading(false);
    }
  };

  const handleDownloadMasterPdf = async () => {
    if (!activeModule?.id) return;
    setPdfDownloading(true);
    try {
      let url = pdfBlobUrl;
      let tempCreated = false;
      if (!url) {
        url = await fetchModulePdfBlob(activeModule.id);
        tempCreated = true;
      }
      const link = document.createElement('a');
      link.href = url;
      link.download = slugifyFilename(activeModule.title);
      document.body.appendChild(link);
      link.click();
      link.remove();
      if (tempCreated) {
        setTimeout(() => revokeCurrentBlob(url), 1500);
      }
      toast.success('Master Notes PDF downloaded!');
    } catch (err: unknown) {
      toast.error(getApiErrorMessage(err, 'Failed to download Master Notes PDF.'));
    } finally {
      setPdfDownloading(false);
    }
  };

  if (loading) {
    return <DetailStudySkeleton fullscreen />;
  }
  if (!courseData) return null;

  const isModuleUnlocked = (moduleId: string) => userProgress.some((p: any) => p.module?.id === moduleId);
  const getModuleProgress = (moduleId: string) => userProgress.find((p: any) => p.module?.id === moduleId) || null;
  const getModuleStatus = (moduleId: string) => getModuleProgress(moduleId)?.status || 'LOCKED';

  const completedCount = modules.filter((m) => getModuleStatus(m.id) === 'COMPLETED').length;
  const trackProgressPercent = modules.length > 0 ? Math.round((completedCount / modules.length) * 100) : 0;

  const activeSubtopic = subtopics[activeSubtopicIdx] || null;
  const activeVideoUrl =
    (activeSubtopic?.videoUrl && activeSubtopic.videoUrl.trim()) ||
    (activeModule?.contentUrl && activeModule.contentUrl.trim()) ||
    '';
  const showVideoPlayer =
    (activeModule?.type === 'VIDEO' || activeModule?.type === 'LESSON') &&
    activeVideoUrl.length > 0 &&
    (activeVideoUrl.includes('youtube.com') || activeVideoUrl.includes('youtu.be'));

  const nextSequentialModule =
    activeModule ? modules.find((m) => Number(m.orderIndex) > Number(activeModule.orderIndex)) || null : null;

  const handleCompleteLesson = async () => {
    if (!activeModule) return;
    setSubmitting(true);
    try {
      await api.post(`/courses/modules/${activeModule.id}/complete`);
      toast.success('Module completed! +10 XP awarded');
      queryClient.invalidateQueries({ queryKey: ['currentUser'] });
      await fetchCourse(nextSequentialModule ? nextSequentialModule.id : activeModule.id);
    } catch (err: unknown) {
      toast.error(getApiErrorMessage(err, 'Failed to mark module as complete.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmitPracticeSet = async () => {
    if (!activeModule || !quizPayload) return;
    const answeredCount = quizPayload.questions.filter((q, idx) => quizAnswers[q.id || String(idx)] !== undefined).length;
    if (answeredCount < quizPayload.questions.length) {
      toast.error(`Please answer all ${quizPayload.questions.length} questions (${answeredCount}/${quizPayload.questions.length} answered).`);
      return;
    }

    setSubmittingQuiz(true);
    try {
      const res = await api.post<PracticeSetResult>(`/courses/modules/${activeModule.id}/mock-test`, {
        answers: quizAnswers,
      });
      setQuizResult(res.data);
      queryClient.invalidateQueries({ queryKey: ['currentUser'] });
      if (res.data.passed) {
        toast.success(
          res.data.xpAwarded > 0
            ? `Practice Set Passed (${res.data.score}%)! +${res.data.xpAwarded} XP awarded`
            : `Practice Set Passed (${res.data.score}%)!`
        );
        await fetchCourse(activeModule.id);
      } else {
        toast.error(`Score ${res.data.score}% - Need at least ${res.data.passingScore}% to unlock the next module.`);
      }
    } catch (err: unknown) {
      toast.error(getApiErrorMessage(err, 'Failed to grade practice set.'));
    } finally {
      setSubmittingQuiz(false);
    }
  };

  const activeProgress = activeModule ? getModuleProgress(activeModule.id) : null;
  const activeStatus = activeProgress?.status || 'LOCKED';
  const isLessonModule = activeModule?.type === 'VIDEO' || activeModule?.type === 'LESSON';

  return (
    <div className="flex h-[100dvh] w-full bg-slate-50 overflow-hidden fixed inset-0 z-[100] text-slate-900">
      {isSidebarOpen && (
        <div
          className="md:hidden fixed inset-0 bg-slate-950/50 z-[110] backdrop-blur-xs"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      {/* Left Curriculum Sidebar (PrepLens Learn Airy White Sidebar) */}
      <aside
        className={`fixed md:static inset-y-0 left-0 w-80 bg-white border-r border-slate-200 flex flex-col h-full z-[120] transition-transform duration-300 shadow-sm md:shadow-none ${
          isSidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        }`}
      >
        <div className="p-6 border-b border-slate-200 flex justify-between items-start gap-2">
          <div className="w-full">
            <Link
              to="/courses"
              className="text-xs font-semibold text-slate-500 hover:text-slate-900 inline-flex items-center gap-1.5 mb-3 transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Back to Academy
            </Link>
            <h2 className="font-bold text-base text-slate-900 leading-snug">{courseData.course?.title}</h2>
            <div className="mt-4">
              <div className="flex items-center justify-between text-xs text-slate-600 mb-1.5">
                <span className="font-medium">Track Progress</span>
                <span className="font-bold text-blue-600">
                  {completedCount}/{modules.length} ({trackProgressPercent}%)
                </span>
              </div>
              <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-blue-600 rounded-full transition-all duration-300"
                  style={{ width: `${trackProgressPercent}%` }}
                />
              </div>
            </div>
          </div>
          <button
            className="md:hidden text-slate-400 hover:text-slate-700 p-1"
            onClick={() => setIsSidebarOpen(false)}
            aria-label="Close syllabus drawer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {topicGroups.map((group) => {
            const isCollapsed = Boolean(collapsedTopics[group.topic]);
            return (
              <div key={group.topic} className="space-y-2">
                <button
                  type="button"
                  onClick={() => setCollapsedTopics((prev) => ({ ...prev, [group.topic]: !prev[group.topic] }))}
                  className="w-full flex items-center justify-between px-2 py-1 text-[11px] font-bold uppercase tracking-wider text-slate-500 hover:text-slate-800 transition-colors text-left"
                >
                  <span className="leading-tight pr-2">{group.topic}</span>
                  {isCollapsed ? (
                    <ChevronRight className="h-3.5 w-3.5 shrink-0" />
                  ) : (
                    <ChevronDown className="h-3.5 w-3.5 shrink-0" />
                  )}
                </button>

                {!isCollapsed &&
                  group.items.map((mod: any) => {
                    const unlocked = isModuleUnlocked(mod.id);
                    const status = getModuleStatus(mod.id);
                    const isActive = activeModule?.id === mod.id;
                    const modSubtopics = safeParseJson<SubtopicItem[]>(mod.subtopicsJson) || [];

                    return (
                      <button
                        key={mod.id}
                        disabled={!unlocked}
                        onClick={() => {
                          setActiveModuleId(mod.id);
                          if (window.innerWidth < 768) setIsSidebarOpen(false);
                        }}
                        className={`w-full text-left p-3.5 rounded-xl border flex items-start gap-3 transition-all ${
                          isActive
                            ? 'bg-blue-50 border-blue-500 text-slate-900 shadow-2xs'
                            : unlocked
                              ? 'bg-white hover:bg-slate-50 border-slate-200 text-slate-700'
                              : 'bg-slate-50/70 border-slate-100 text-slate-400 opacity-75 cursor-not-allowed'
                        }`}
                      >
                        <div className="mt-0.5 shrink-0">
                          {status === 'COMPLETED' ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                          ) : status === 'PENDING_REVIEW' ? (
                            <AlertCircle className="w-4 h-4 text-amber-500" />
                          ) : !unlocked ? (
                            <Lock className="w-4 h-4 text-slate-400" />
                          ) : mod.type === 'MOCK_TEST' ? (
                            <ClipboardCheck className={`w-4 h-4 ${isActive ? 'text-blue-600' : 'text-indigo-500'}`} />
                          ) : mod.type === 'PROJECT' ? (
                            <Code className={`w-4 h-4 ${isActive ? 'text-blue-600' : 'text-amber-600'}`} />
                          ) : (
                            <Play className={`w-4 h-4 ${isActive ? 'text-blue-600' : 'text-slate-500'}`} />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2 mb-0.5">
                            <span
                              className={`text-[10px] font-bold uppercase tracking-wider ${
                                isActive ? 'text-blue-700' : 'text-slate-500'
                              }`}
                            >
                              {mod.type === 'MOCK_TEST'
                                ? 'Practice Set'
                                : mod.type === 'PROJECT'
                                  ? 'Capstone Project'
                                  : `Module ${mod.orderIndex}`}
                            </span>
                            {mod.estimatedMinutes && (
                              <span className="text-[10px] text-slate-500 inline-flex items-center gap-0.5">
                                <Clock className="h-2.5 w-2.5" /> {mod.estimatedMinutes}m
                              </span>
                            )}
                          </div>
                          <p className={`text-xs font-semibold leading-snug line-clamp-2 ${isActive ? 'text-slate-900' : 'text-slate-800'}`}>
                            {mod.title}
                          </p>
                          {modSubtopics.length > 0 && mod.type !== 'MOCK_TEST' && mod.type !== 'PROJECT' && (
                            <p className="text-[10px] text-slate-500 mt-1">{modSubtopics.length} subtopics & Master Notes</p>
                          )}
                        </div>
                      </button>
                    );
                  })}
              </div>
            );
          })}
        </div>

        {/* Sidebar Bottom Path Explainer */}
        <div className="p-4 border-t border-slate-200 bg-slate-50 text-[11px] text-slate-600 space-y-1.5">
          <p className="font-bold text-slate-900 flex items-center gap-1.5">
            <Award className="h-3.5 w-3.5 text-amber-600" /> Dual Credentials Path
          </p>
          <p className="leading-relaxed">
            Complete Modules & Practice Sets → Submit GitHub + Live Vercel Capstone → Admin Verification → Unlock Course & Internship Certificates.
          </p>
        </div>
      </aside>

      {/* Main Content Area (Light PrepLens Learn Canvas) */}
      <main className="flex-1 bg-slate-50 relative flex flex-col overflow-y-auto">
        {/* Sticky Clean Header */}
        <header className="w-full px-5 sm:px-8 py-4 flex flex-col sm:flex-row gap-3 justify-between sm:items-center sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200">
          <div className="flex items-center gap-3 min-w-0">
            <button
              className="md:hidden text-slate-600 hover:text-slate-900 p-1.5 rounded-lg border border-slate-200 shrink-0"
              onClick={() => setIsSidebarOpen(true)}
              aria-label="Open course syllabus"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-wider text-blue-600 truncate">
                {activeModule?.topicGroup || courseData.course?.title}
              </p>
              <h1 className="text-base sm:text-lg font-bold text-slate-900 truncate">
                {activeModule?.title || 'Course Player'}
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {trackProgressPercent === 100 && (
              <Link
                to="/certificates"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 text-xs font-bold transition-colors"
              >
                <Award className="w-4 h-4" /> My Dual Certificates
              </Link>
            )}
            {(isLessonModule || activeModule?.type === 'PROJECT') && (
              <button
                type="button"
                onClick={handleOpenPdfReader}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-50 text-blue-700 border border-blue-200 hover:bg-blue-100 text-xs font-bold transition-colors"
              >
                <FileText className="w-3.5 h-3.5" /> Master PDF Notes
              </button>
            )}
            <button
              type="button"
              onClick={() => setIsLeaderboardOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100 text-xs font-bold transition-colors"
            >
              <Trophy className="w-3.5 h-3.5 text-amber-600" /> Cohort Leaderboard
            </button>
            <button
              onClick={isStrictMode ? exitStrictMode : enterStrictMode}
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl font-semibold text-xs transition-all border ${
                isStrictMode
                  ? 'bg-amber-50 text-amber-800 border-amber-300 hover:bg-amber-100'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
            >
              {isStrictMode ? <Minimize className="w-3.5 h-3.5" /> : <Maximize className="w-3.5 h-3.5" />}
              <span>{isStrictMode ? 'Exit Focus' : 'Focus Mode'}</span>
            </button>
          </div>
        </header>

        {/* Full-Width Airy Workspace */}
        <div className="w-full px-4 sm:px-6 py-6 space-y-6 pb-20">
          {/* VIDEO / LESSON MODULE CARD */}
          {isLessonModule && activeModule && (
            <div className="space-y-6">
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                {/* Light Slate Top Hero Banner inside Card */}
                <div className="border-b border-slate-200 bg-slate-50/80 p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-blue-100 text-blue-800">
                        Module {activeModule.orderIndex}
                      </span>
                      {activeModule.estimatedMinutes && (
                        <span className="text-xs font-medium text-slate-500 inline-flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5" /> {activeModule.estimatedMinutes} min study unit
                        </span>
                      )}
                    </div>
                    <h2 className="text-2xl font-bold text-slate-900 leading-tight">{activeModule.title}</h2>
                    <p className="text-xs font-medium text-slate-600">
                      {courseData.course?.title} • {activeModule.topicGroup || 'Structured Curriculum'}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 self-start lg:self-auto">
                    <button
                      type="button"
                      onClick={() => setActiveLessonTab('notes')}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-700 text-xs font-bold hover:bg-indigo-100 transition-colors"
                    >
                      <Sparkles className="h-3.5 w-3.5 text-indigo-600" />
                      <span>Detailed Study Notes</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleDownloadMasterPdf}
                      disabled={pdfDownloading}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-slate-700 text-xs font-bold hover:bg-slate-50 hover:text-blue-700 transition-colors disabled:opacity-60"
                    >
                      {pdfDownloading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />}
                      <span>Download Branded PDF</span>
                    </button>
                  </div>
                </div>

                {/* Underline Tabs Bar (Exact PrepLens Learn TopicStudyPage Style) */}
                <div className="flex border-b border-slate-200 overflow-x-auto no-scrollbar bg-white">
                  <button
                    type="button"
                    onClick={() => setActiveLessonTab('video')}
                    className={`flex-1 min-h-[44px] min-w-[130px] sm:min-w-[150px] py-3 sm:py-4 px-3 sm:px-4 text-center text-xs sm:text-sm font-medium border-b-2 transition-colors flex items-center justify-center gap-2 whitespace-nowrap ${
                      activeLessonTab === 'video'
                        ? 'border-blue-600 text-blue-600 bg-blue-50/50 font-bold'
                        : 'border-transparent text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <PlayCircle className="w-4.5 h-4.5 shrink-0" />
                    <span>Video Lectures</span>
                    {subtopics.length > 0 && (
                      <span className="bg-blue-600 text-white text-[11px] font-bold rounded-full w-5 h-5 flex items-center justify-center">
                        {subtopics.length}
                      </span>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveLessonTab('notes')}
                    className={`flex-1 min-h-[44px] min-w-[145px] sm:min-w-[170px] py-3 sm:py-4 px-3 sm:px-4 text-center text-xs sm:text-sm font-medium border-b-2 transition-colors flex items-center justify-center gap-2 whitespace-nowrap ${
                      activeLessonTab === 'notes'
                        ? 'border-blue-600 text-blue-600 bg-blue-50/50 font-bold'
                        : 'border-transparent text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <BookOpen className="w-4.5 h-4.5 shrink-0" />
                    <span>Detailed Study Notes</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveLessonTab('pdf')}
                    className={`flex-1 min-h-[44px] min-w-[150px] sm:min-w-[175px] py-3 sm:py-4 px-3 sm:px-4 text-center text-xs sm:text-sm font-medium border-b-2 transition-colors flex items-center justify-center gap-2 whitespace-nowrap ${
                      activeLessonTab === 'pdf'
                        ? 'border-blue-600 text-blue-600 bg-blue-50/50 font-bold'
                        : 'border-transparent text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <FileText className="w-4.5 h-4.5 shrink-0" />
                    <span>Master Notes (PDF)</span>
                    <span className="hidden sm:inline-block bg-blue-100 text-blue-800 text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full">
                      Watermarked
                    </span>
                  </button>
                </div>

                {/* Inner Padded Tab Body */}
                <div className="p-3.5 sm:p-5 md:p-6 min-h-[320px] sm:min-h-[460px]">
                  {activeLessonTab === 'video' && (
                    <div className="space-y-6 w-full">
                      {subtopics.length > 0 && (
                        <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5 space-y-4">
                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                            <span className="font-bold uppercase tracking-wider text-slate-600 inline-flex items-center gap-1.5">
                              <Video className="h-4 w-4 text-blue-600" /> Select Subtopic Lecture
                            </span>
                            {(activeSubtopic?.duration || activeSubtopic?.durationMinutes) && (
                              <span className="text-slate-500 font-medium">
                                Lecture length: {activeSubtopic.duration || `${activeSubtopic.durationMinutes}m`}
                              </span>
                            )}
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                            {subtopics.map((sub, idx) => {
                              const selected = idx === activeSubtopicIdx;
                              const durText = sub.duration || (sub.durationMinutes ? `${sub.durationMinutes}m` : '');
                              return (
                                <button
                                  key={idx}
                                  type="button"
                                  onClick={() => setActiveSubtopicIdx(idx)}
                                  className={`text-left p-3.5 rounded-xl border transition-all ${
                                    selected
                                      ? 'bg-blue-50 border-blue-500 text-slate-900 shadow-2xs ring-1 ring-blue-500/20'
                                      : 'bg-white hover:bg-slate-50 border-slate-200 text-slate-700'
                                  }`}
                                >
                                  <div className="flex items-center justify-between text-[11px] mb-1">
                                    <span className={selected ? 'text-blue-700 font-bold' : 'text-slate-500 font-medium'}>
                                      Subtopic {idx + 1}
                                    </span>
                                    {durText && <span className="text-slate-500">{durText}</span>}
                                  </div>
                                  <p className="text-xs font-semibold leading-snug line-clamp-2">{sub.title}</p>
                                </button>
                              );
                            })}
                          </div>

                          {activeSubtopic && (
                            <div className="pt-3 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-600">
                              <span className="leading-relaxed">{activeSubtopic.summary}</span>
                              {Array.isArray(activeSubtopic.keyTakeaways) && activeSubtopic.keyTakeaways.length > 0 && (
                                <div className="flex flex-wrap gap-1.5 shrink-0">
                                  {activeSubtopic.keyTakeaways.map((kt, i) => (
                                    <span
                                      key={i}
                                      className="px-2.5 py-1 rounded-full bg-white border border-slate-200 text-[11px] font-medium text-slate-700"
                                    >
                                      ✓ {kt}
                                    </span>
                                  ))}
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      )}

                      {showVideoPlayer ? (
                        <div className="space-y-3">
                          <div className="w-full aspect-video rounded-2xl overflow-hidden border border-slate-200 bg-slate-900 shadow-lg">
                            <iframe
                              key={activeVideoUrl}
                              width="100%"
                              height="100%"
                              src={toEmbedUrl(activeVideoUrl)}
                              title={activeSubtopic?.title || activeModule?.title}
                              frameBorder="0"
                              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                              allowFullScreen
                            />
                          </div>
                          <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-xs text-slate-500">
                            <a
                              href={toWatchUrl(activeVideoUrl)}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1.5 text-slate-600 hover:text-blue-600 font-medium transition-colors"
                            >
                              Playback restricted on network? Watch on YouTube <ExternalLink className="h-3.5 w-3.5" />
                            </a>
                            <div className="flex items-center gap-2">
                              {activeSubtopicIdx < subtopics.length - 1 ? (
                                <button
                                  type="button"
                                  onClick={() => setActiveSubtopicIdx((i) => i + 1)}
                                  className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold inline-flex items-center gap-1.5 transition-colors"
                                >
                                  Next Subtopic <ArrowRight className="h-3.5 w-3.5" />
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setActiveLessonTab('notes')}
                                  className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold inline-flex items-center gap-1.5 transition-colors"
                                >
                                  Open Detailed Study Notes <BookOpen className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="flex flex-col items-center justify-center py-14 text-center bg-slate-50 border-2 border-dashed border-slate-200 rounded-2xl p-6">
                          <Video className="w-10 h-10 text-blue-500 mb-3" />
                          <h3 className="text-base font-bold text-slate-800">Study Notes Ready for This Unit</h3>
                          <p className="text-xs text-slate-500 mt-1 max-w-md">
                            Dive straight into the structured Master Notes or download the PrepLens watermarked PDF below.
                          </p>
                          <div className="flex gap-3 mt-4">
                            <button
                              type="button"
                              onClick={() => setActiveLessonTab('notes')}
                              className="px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold hover:bg-blue-700"
                            >
                              Read Study Notes
                            </button>
                            <button
                              type="button"
                              onClick={handleOpenPdfReader}
                              className="px-4 py-2 rounded-xl bg-white border border-slate-200 text-slate-700 text-xs font-bold hover:bg-slate-50"
                            >
                              Open Master PDF
                            </button>
                          </div>
                        </div>
                      )}

                      {/* Quick Master Notes Banner Matching TopicStudyPage */}
                      <div className="p-5 rounded-2xl bg-gradient-to-r from-blue-50 via-indigo-50 to-slate-50 border border-blue-200/80 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                        <div className="flex items-center gap-3.5">
                          <div className="h-11 w-11 rounded-2xl bg-blue-600 text-white flex items-center justify-center shrink-0 shadow-sm">
                            <FileText className="h-5 w-5" />
                          </div>
                          <div>
                            <h4 className="text-sm font-bold text-slate-900">Prefer structured code notes & printable PDF?</h4>
                            <p className="text-xs text-slate-600 mt-0.5">
                              Review production code examples, architecture comparison tables, and download the watermarked PrepLens PDF.
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={handleOpenPdfReader}
                          className="px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition-all shrink-0 inline-flex items-center gap-2"
                        >
                          <Eye className="h-3.5 w-3.5" /> Read Master PDF
                        </button>
                      </div>
                    </div>
                  )}

                  {activeLessonTab === 'notes' && (
                    <div className="w-full space-y-6">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-50 border border-slate-200 rounded-2xl p-5">
                        <div>
                          <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                            <BookOpen className="h-5 w-5 text-blue-600" /> Engineering Study Notes & Code Reference
                          </h3>
                          <p className="text-xs text-slate-600 mt-0.5">
                            Master every architectural concept, table comparison, and pitfall rule before taking the Practice Set.
                          </p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={handleOpenPdfReader}
                            className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center gap-1.5"
                          >
                            <Eye className="h-3.5 w-3.5" /> Open PDF Reader
                          </button>
                          <button
                            type="button"
                            onClick={handleDownloadMasterPdf}
                            disabled={pdfDownloading}
                            className="px-3.5 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs font-bold inline-flex items-center gap-1.5"
                          >
                            <Download className="h-3.5 w-3.5" /> Save PDF
                          </button>
                        </div>
                      </div>

                      <MarkdownNotesView content={activeModule.textContent || 'Study notes for this module will appear shortly.'} />
                    </div>
                  )}

                  {activeLessonTab === 'pdf' && (
                    <MasterPdfCard
                      courseTitle={courseData.course?.title || 'PrepLens Academy'}
                      moduleTitle={activeModule.title}
                      topicGroup={activeModule.topicGroup || 'Module Study Guide'}
                      estimatedMinutes={activeModule.estimatedMinutes || 45}
                      subtopicCount={subtopics.length}
                      pdfDownloading={pdfDownloading}
                      onReadPdf={handleOpenPdfReader}
                      onDownloadPdf={handleDownloadMasterPdf}
                    />
                  )}
                </div>
              </div>

              {/* Bottom Module Completion Bar (Clean Airy Light Card) */}
              <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                {activeStatus === 'COMPLETED' ? (
                  <>
                    <div className="flex items-center gap-3">
                      <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0" />
                      <div>
                        <p className="font-bold text-emerald-700 text-sm">Module Completed (+10 XP Earned)</p>
                        <p className="text-xs text-slate-500">You can revisit video lectures, notes, or Master PDFs anytime.</p>
                      </div>
                    </div>
                    {nextSequentialModule && (
                      <button
                        onClick={() => setActiveModuleId(nextSequentialModule.id)}
                        className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 shrink-0 transition-colors"
                      >
                        Next:{' '}
                        {nextSequentialModule.type === 'MOCK_TEST'
                          ? 'Practice Set'
                          : nextSequentialModule.type === 'PROJECT'
                            ? 'Capstone Project'
                            : 'Next Module'}{' '}
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </>
                ) : (
                  <>
                    <div>
                      <h3 className="font-bold text-slate-900 text-sm">Done with Video Lectures & Master Notes?</h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Complete this module to earn +10 XP and unlock the next unit in your track.
                      </p>
                    </div>
                    <button
                      disabled={submitting}
                      onClick={handleCompleteLesson}
                      className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl transition-colors inline-flex items-center justify-center gap-2 disabled:opacity-60 shrink-0 shadow-sm"
                    >
                      {submitting ? (
                        'Saving...'
                      ) : (
                        <>
                          Mark Complete & Continue <ArrowRight className="h-4 w-4" />
                        </>
                      )}
                    </button>
                  </>
                )}
              </div>
            </div>
          )}

          {/* PRACTICE SET RUNNER (MOCK_TEST) */}
          {activeModule?.type === 'MOCK_TEST' && (
            <div className="space-y-6">
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="border-b border-slate-200 bg-slate-50 p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-indigo-100 text-indigo-800 mb-2">
                      <ClipboardCheck className="h-3.5 w-3.5" /> Practice Assessment
                    </span>
                    <h2 className="text-2xl font-bold text-slate-900">{activeModule.title}</h2>
                    <p className="text-xs text-slate-600 mt-1">
                      Score at least {quizPayload?.passingScore ?? 60}% to unlock the upcoming module and earn +20 XP.
                    </p>
                  </div>
                </div>

                <div className="p-6 md:p-8 space-y-6">
                  {activeModule?.textContent && <MarkdownNotesView content={activeModule.textContent} />}

                  {activeStatus === 'COMPLETED' && !quizResult && (
                    <div className="p-5 rounded-2xl bg-emerald-50 border border-emerald-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="flex items-center gap-3">
                        <CheckCircle2 className="h-6 w-6 text-emerald-600 shrink-0" />
                        <div>
                          <p className="font-bold text-emerald-800 text-sm">
                            Practice Set Passed!{' '}
                            {activeProgress?.mockTestScore != null ? `(Best Score: ${activeProgress.mockTestScore}%)` : ''}
                          </p>
                          <p className="text-xs text-emerald-700">Next module is unlocked. You can retake below anytime.</p>
                        </div>
                      </div>
                      {nextSequentialModule && (
                        <button
                          onClick={() => setActiveModuleId(nextSequentialModule.id)}
                          className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5 shrink-0"
                        >
                          Continue to Next Module <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  )}

                  {quizResult ? (
                    <div className="space-y-6">
                      <div
                        className={`p-6 rounded-2xl border text-center ${
                          quizResult.passed ? 'bg-emerald-50 border-emerald-200' : 'bg-amber-50 border-amber-200'
                        }`}
                      >
                        <h3 className={`text-2xl font-extrabold ${quizResult.passed ? 'text-emerald-800' : 'text-amber-800'}`}>
                          {quizResult.passed ? 'Practice Set Passed!' : 'Below Passing Score — Try Again'}
                        </h3>
                        <p className="text-slate-700 text-base font-bold mt-2">
                          Score: {quizResult.score}% ({quizResult.correctCount}/{quizResult.totalQuestions} correct · Required{' '}
                          {quizResult.passingScore}%)
                        </p>
                      </div>

                      <div className="space-y-4">
                        {quizResult.results.map((item, idx) => {
                          const sourceQ = quizPayload?.questions[idx];
                          return (
                            <div key={item.id || idx} className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5">
                              <div className="flex items-start justify-between gap-3">
                                <p className="text-sm font-bold text-slate-900">
                                  Q{idx + 1}. {item.question}
                                </p>
                                <span
                                  className={`text-xs font-bold px-2.5 py-0.5 rounded-full shrink-0 ${
                                    item.correct ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                                  }`}
                                >
                                  {item.correct ? 'Correct' : 'Incorrect'}
                                </span>
                              </div>
                              {sourceQ?.options && (
                                <p className="text-xs text-slate-600">
                                  Correct Answer:{' '}
                                  <span className="text-emerald-700 font-bold">{sourceQ.options[item.correctIndex]}</span>
                                </p>
                              )}
                              {item.explanation && (
                                <p className="text-xs text-slate-700 bg-white p-3.5 rounded-xl border border-slate-200 leading-relaxed">
                                  {item.explanation}
                                </p>
                              )}
                            </div>
                          );
                        })}
                      </div>

                      <div className="flex flex-wrap gap-3 justify-end">
                        <button
                          type="button"
                          onClick={() => {
                            setQuizAnswers({});
                            setQuizResult(null);
                          }}
                          className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold inline-flex items-center gap-1.5"
                        >
                          <RotateCcw className="h-3.5 w-3.5" /> Retry Quiz
                        </button>
                        {quizResult.passed && nextSequentialModule && (
                          <button
                            type="button"
                            onClick={() => setActiveModuleId(nextSequentialModule.id)}
                            className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center gap-1.5"
                          >
                            Proceed to Next Module <ArrowRight className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  ) : quizPayload ? (
                    <div className="space-y-5">
                      <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
                        <span className="text-xs font-bold text-slate-700">
                          Answered {Object.keys(quizAnswers).length} of {quizPayload.questions.length} · Passing Score:{' '}
                          {quizPayload.passingScore ?? 60}%
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {quizPayload.questions.map((q, qIdx) => {
                            const key = q.id || String(qIdx);
                            const isAnswered = quizAnswers[key] !== undefined;
                            return (
                              <a
                                key={key}
                                href={`#quiz-q-${qIdx}`}
                                className={`h-7 w-7 rounded-full text-xs font-bold flex items-center justify-center border transition-colors ${
                                  isAnswered
                                    ? 'bg-emerald-600 text-white border-emerald-600'
                                    : 'bg-white text-slate-600 border-slate-300 hover:border-blue-400'
                                }`}
                              >
                                {qIdx + 1}
                              </a>
                            );
                          })}
                        </div>
                      </div>

                      {quizPayload.questions.map((q, qIdx) => {
                        const key = q.id || String(qIdx);
                        const chosen = quizAnswers[key];
                        return (
                          <div key={key} id={`quiz-q-${qIdx}`} className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4 shadow-2xs">
                            <p className="text-base font-bold text-slate-900">
                              <span className="text-blue-600 mr-2">Q{qIdx + 1}.</span>
                              {q.question}
                            </p>
                            <div className="grid grid-cols-1 gap-2.5">
                              {q.options.map((opt, optIdx) => {
                                const selected = chosen === optIdx;
                                return (
                                  <button
                                    key={optIdx}
                                    type="button"
                                    onClick={() => setQuizAnswers((prev) => ({ ...prev, [key]: optIdx }))}
                                    className={`text-left p-4 rounded-xl border-2 text-sm transition-all flex items-center gap-3 ${
                                      selected
                                        ? 'bg-blue-50 border-blue-600 text-slate-900 font-semibold shadow-2xs'
                                        : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50 hover:border-slate-300'
                                    }`}
                                  >
                                    <span
                                      className={`h-6 w-6 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                                        selected ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600'
                                      }`}
                                    >
                                      {String.fromCharCode(65 + optIdx)}
                                    </span>
                                    <span>{opt}</span>
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })}

                      <button
                        type="button"
                        disabled={submittingQuiz}
                        onClick={handleSubmitPracticeSet}
                        className="w-full py-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm flex items-center justify-center gap-2 disabled:opacity-60 shadow-sm transition-colors"
                      >
                        <ClipboardCheck className="h-4 w-4" />
                        {submittingQuiz
                          ? 'Grading Answers...'
                          : `Submit Practice Set (${Object.keys(quizAnswers).length}/${quizPayload.questions.length} answered)`}
                      </button>
                    </div>
                  ) : (
                    <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200 text-slate-600 text-sm">
                      Practice questions are not configured for this module yet.
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* REAL-TIME CAPSTONE PROJECT ALLOTMENT & VERIFICATION (PROJECT) */}
          {activeModule?.type === 'PROJECT' && (
            <div className="space-y-6">
              {/* Allotment Hero + 4-Step Verification Stepper */}
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="bg-gradient-to-r from-blue-50 via-indigo-50 to-slate-50 border-b border-slate-200 p-6 sm:p-8 space-y-5">
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    <div className="flex items-start gap-4">
                      <div className="p-3 rounded-2xl bg-blue-600 text-white shrink-0 shadow-sm">
                        <Sparkles className="h-6 w-6" />
                      </div>
                      <div>
                        <p className="text-xs font-extrabold uppercase tracking-wider text-blue-700">
                          Real-Time Capstone Project Allotted
                        </p>
                        <h2 className="text-2xl font-bold text-slate-900 mt-0.5">{activeModule.title}</h2>
                        <p className="text-xs sm:text-sm text-slate-600 mt-1 max-w-2xl leading-relaxed">
                          Submit both your public <strong>GitHub Repository URL</strong> and <strong>Live Vercel URL</strong>. Once Admin verifies both links, your <strong>Course Completion</strong> and <strong>Virtual Internship</strong> certificates unlock automatically.
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0 self-start lg:self-auto">
                      <button
                        type="button"
                        onClick={handleOpenPdfReader}
                        className="px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-slate-700 hover:text-blue-700 text-xs font-bold inline-flex items-center gap-1.5 shadow-2xs"
                      >
                        <Eye className="h-3.5 w-3.5" /> Read Capstone PDF
                      </button>
                      <button
                        type="button"
                        onClick={handleDownloadMasterPdf}
                        disabled={pdfDownloading}
                        className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-2xs"
                      >
                        <Download className="h-3.5 w-3.5" /> Save Spec PDF
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1 text-xs">
                    {[
                      { label: '1. Project Allotted', active: true },
                      { label: '2. Submit GitHub + Vercel', active: activeStatus === 'PENDING_REVIEW' || activeStatus === 'COMPLETED' },
                      { label: '3. Admin Code & Live Audit', active: activeStatus === 'COMPLETED' },
                      { label: '4. Dual Certificates', active: activeStatus === 'COMPLETED' },
                    ].map((step) => (
                      <div
                        key={step.label}
                        className={`px-3.5 py-2.5 rounded-xl border font-bold text-center ${
                          step.active
                            ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                            : 'bg-white border-slate-200 text-slate-500'
                        }`}
                      >
                        {step.label}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Capstone Architecture Spec Markdown */}
                {activeModule?.textContent && (
                  <div className="p-6 md:p-8 space-y-6">
                    <MarkdownNotesView content={activeModule.textContent} />

                    {subtopics.length > 0 && (
                      <div className="pt-6 border-t border-slate-200 grid grid-cols-1 md:grid-cols-2 gap-4">
                        {subtopics.map((m, idx) => (
                          <div key={idx} className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                            <p className="text-xs font-bold text-blue-700 mb-1">{m.title}</p>
                            <p className="text-xs text-slate-600 leading-relaxed">{m.summary}</p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Submission Portal Card */}
              <div className="bg-white border border-slate-200 rounded-2xl p-6 md:p-8 shadow-sm space-y-6">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 bg-blue-50 border border-blue-100 rounded-xl">
                    <Code className="h-5 w-5 text-blue-600" />
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-slate-900">Submit Project for Admin Verification</h3>
                    <p className="text-xs text-slate-600 mt-0.5">
                      Both public GitHub repository & live deployed Vercel URL are mandatory.
                    </p>
                  </div>
                </div>

                {activeStatus === 'PENDING_REVIEW' ? (
                  <div className="p-6 bg-amber-50 border border-amber-200 rounded-2xl space-y-4">
                    <div className="flex items-center gap-3">
                      <AlertCircle className="w-7 h-7 text-amber-600 shrink-0" />
                      <div>
                        <h4 className="text-lg font-bold text-amber-900">Under Admin Verification</h4>
                        <p className="text-xs text-amber-800">
                          Admin is inspecting your GitHub code and live deployment. Once approved, both certificates unlock automatically.
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-3 text-xs">
                      {activeProgress?.projectRepoUrl && (
                        <a
                          href={activeProgress.projectRepoUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="px-3.5 py-2 rounded-xl bg-white border border-amber-200 text-slate-800 font-semibold inline-flex items-center gap-1.5 hover:border-blue-400"
                        >
                          GitHub Repo <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      )}
                      {activeProgress?.projectDeployUrl && (
                        <a
                          href={activeProgress.projectDeployUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="px-3.5 py-2 rounded-xl bg-white border border-amber-200 text-slate-800 font-semibold inline-flex items-center gap-1.5 hover:border-blue-400"
                        >
                          Live Vercel Demo <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      )}
                    </div>
                  </div>
                ) : activeStatus === 'COMPLETED' ? (
                  <div className="p-8 bg-emerald-50 border border-emerald-200 rounded-2xl text-center space-y-4">
                    <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
                    <h4 className="text-2xl font-extrabold text-emerald-900">
                      Capstone Approved & Dual Certificates Issued!
                    </h4>
                    <p className="text-sm text-emerald-800 max-w-lg mx-auto">
                      Admin verified both your GitHub repository and live Vercel deployment (+100 XP awarded). Your Course Completion & Virtual Internship Certificates are ready!
                    </p>
                    <Link
                      to="/certificates"
                      className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm transition-colors shadow-sm"
                    >
                      <Award className="h-4 w-4" /> Open My Dual Certificates
                    </Link>
                  </div>
                ) : (
                  <div className="space-y-5">
                    {activeStatus === 'REJECTED' && (
                      <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl space-y-1">
                        <p className="text-sm font-bold text-rose-800 flex items-center gap-2">
                          <AlertCircle className="h-4 w-4" /> Changes Requested by Admin
                        </p>
                        <p className="text-xs text-rose-700">
                          {activeProgress?.rejectionReason ||
                            'Please resolve the feedback issues in your repo/deployment and resubmit below.'}
                        </p>
                      </div>
                    )}
                    <ProjectSubmitForm
                      key={activeModule.id}
                      moduleId={activeModule.id}
                      initialRepoUrl={activeProgress?.projectRepoUrl || ''}
                      initialDeployUrl={activeProgress?.projectDeployUrl || ''}
                      submitting={submitting}
                      setSubmitting={setSubmitting}
                      onSubmitted={() => fetchCourse(activeModule.id)}
                    />
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </main>

      {/* AUTHENTICATED BRANDED WATERMARKED PDF READER MODAL (Exact TopicStudyPage Match) */}
      {isPdfModalOpen && activeModule && (
        <PdfReaderModal
          title={`${activeModule.title} — PrepLens Master Notes`}
          subtitle={`${courseData.course?.title || 'Developer Academy'} · Branded Watermarked PDF`}
          pdfBlobUrl={pdfBlobUrl}
          loading={pdfLoading}
          error={pdfError}
          downloading={pdfDownloading}
          onDownload={handleDownloadMasterPdf}
          onClose={() => setIsPdfModalOpen(false)}
        />
      )}

      {isLeaderboardOpen && id && (
        <CohortLeaderboardModal
          courseId={id}
          courseTitle={courseData.course?.title}
          onClose={() => setIsLeaderboardOpen(false)}
        />
      )}
    </div>
  );
}

function MarkdownNotesView({ content }: { content: string }) {
  return (
    <div className="prose prose-slate max-w-none prose-headings:text-slate-900 prose-headings:font-bold prose-h1:text-2xl prose-h2:text-lg prose-h2:border-b prose-h2:border-slate-200 prose-h2:pb-2 prose-h2:mt-6 prose-h3:text-base prose-h3:text-blue-700 prose-p:text-slate-700 prose-p:leading-relaxed prose-li:text-slate-700 prose-strong:text-slate-900 prose-a:text-blue-600">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          pre({ children }) {
            return (
              <pre className="bg-slate-900 text-slate-100 rounded-xl p-4 sm:p-5 overflow-x-auto text-xs sm:text-sm leading-relaxed border border-slate-800 shadow-sm my-4 [&_code]:bg-transparent [&_code]:text-slate-100 [&_code]:p-0 [&_code]:border-0 [&_code]:rounded-none [&_code]:font-normal">
                {children}
              </pre>
            );
          },
          code({ className, children, ...props }) {
            const isBlock = Boolean(className) || String(children).includes('\n');
            if (isBlock) {
              return (
                <code className={`${className || ''} font-mono`} {...props}>
                  {children}
                </code>
              );
            }
            return (
              <code
                className="bg-slate-100 text-blue-700 px-1.5 py-0.5 rounded-md font-mono text-[0.85em] font-semibold border border-slate-200"
                {...props}
              >
                {children}
              </code>
            );
          },
          table({ children }) {
            return (
              <div className="overflow-x-auto my-5 rounded-xl border border-slate-200 shadow-2xs">
                <table className="w-full text-left border-collapse text-xs sm:text-sm">{children}</table>
              </div>
            );
          },
          thead({ children }) {
            return <thead className="bg-blue-50/70 text-slate-900 font-bold border-b border-slate-200">{children}</thead>;
          },
          th({ children }) {
            return <th className="px-4 py-3 font-bold text-slate-900">{children}</th>;
          },
          td({ children }) {
            return <td className="px-4 py-2.5 border-t border-slate-200 text-slate-700 align-top">{children}</td>;
          },
          blockquote({ children }) {
            return (
              <blockquote className="not-italic bg-amber-50/90 border-l-4 border-amber-500 rounded-r-xl px-4 py-3 my-4 text-xs sm:text-sm text-slate-800 shadow-2xs">
                {children}
              </blockquote>
            );
          },
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}

function MasterPdfCard({
  courseTitle,
  moduleTitle,
  topicGroup,
  estimatedMinutes,
  subtopicCount,
  pdfDownloading,
  onReadPdf,
  onDownloadPdf,
}: {
  courseTitle: string;
  moduleTitle: string;
  topicGroup: string;
  estimatedMinutes: number;
  subtopicCount: number;
  pdfDownloading: boolean;
  onReadPdf: () => void;
  onDownloadPdf: () => void;
}) {
  return (
    <div className="space-y-6 w-full">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-gradient-to-r from-blue-50 to-indigo-50 p-6 rounded-2xl border border-blue-100">
        <div>
          <h3 className="text-xl font-bold text-blue-950 flex items-center gap-2">
            <FileText className="text-blue-600 h-5 w-5" /> PrepLens Master Study Notes (PDF)
          </h3>
          <p className="text-blue-900/70 mt-1 text-xs sm:text-sm font-medium">
            Official watermarked A4 study notes generated with PrepLens emblem branding, code blocks, comparison tables & checklists.
          </p>
        </div>
        <span className="bg-white px-3.5 py-2 rounded-xl shadow-2xs border border-blue-100 text-xs font-bold text-blue-700 shrink-0">
          Watermarked A4 Print Edition
        </span>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 hover:shadow-lg hover:shadow-blue-900/5 transition-all group">
        <div className="flex flex-col sm:flex-row gap-5">
          {/* PDF Thumbnail matching TopicStudyPage */}
          <div className="w-24 h-32 bg-gradient-to-br from-slate-100 to-slate-50 rounded-xl border border-slate-200 flex flex-col items-center justify-center shrink-0 relative overflow-hidden">
            <div className="h-2 bg-rose-500 absolute top-0 left-0 right-0" />
            <File className="w-10 h-10 text-slate-400 group-hover:text-blue-600 transition-colors mb-2" />
            <span className="text-[10px] font-extrabold text-slate-500 uppercase tracking-widest">PDF</span>
          </div>

          <div className="flex-1 flex flex-col justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-1.5">
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-blue-100 text-blue-800">
                  {courseTitle}
                </span>
                <span className="text-[11px] text-slate-500 font-medium">{topicGroup}</span>
              </div>
              <h4 className="font-bold text-slate-900 text-lg leading-snug">{moduleTitle} — Master Notes</h4>
              <p className="text-xs text-slate-500 font-medium mt-1.5 flex items-center gap-3">
                <span className="inline-flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" /> Est. {Math.max(10, Math.round(estimatedMinutes / 3))} min read
                </span>
                <span>• {subtopicCount} guided subtopics</span>
              </p>
            </div>

            <div className="flex flex-wrap gap-3 mt-5">
              <button
                type="button"
                onClick={onReadPdf}
                className="flex-1 min-w-[170px] flex items-center justify-center gap-2 py-2.5 px-4 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs sm:text-sm font-bold transition-all shadow-sm"
              >
                <Eye className="w-4 h-4" /> Read Branded PDF
              </button>
              <button
                type="button"
                disabled={pdfDownloading}
                onClick={onDownloadPdf}
                className="flex items-center justify-center gap-2 px-4 py-2.5 bg-slate-50 hover:bg-slate-100 text-slate-700 rounded-xl border border-slate-200 text-xs sm:text-sm font-bold transition-colors disabled:opacity-60"
              >
                {pdfDownloading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                Download PDF
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function PdfReaderModal({
  title,
  subtitle,
  pdfBlobUrl,
  loading,
  error,
  downloading,
  onDownload,
  onClose,
}: {
  title: string;
  subtitle: string;
  pdfBlobUrl: string | null;
  loading: boolean;
  error: string | null;
  downloading: boolean;
  onDownload: () => void;
  onClose: () => void;
}) {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const modalContent = (
    <div
      style={{ zIndex: 9999 }}
      className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex flex-col"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="h-16 bg-slate-900 border-b border-slate-800 flex items-center justify-between px-4 sm:px-6 shadow-xl shrink-0">
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="w-10 h-10 bg-blue-600/20 rounded-xl flex items-center justify-center shrink-0">
            <FileText className="w-5 h-5 text-blue-400" />
          </div>
          <div className="min-w-0">
            <h2 className="font-bold text-white text-sm sm:text-base truncate">{title}</h2>
            <p className="text-xs text-slate-400 truncate">{subtitle}</p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0 ml-4">
          <button
            type="button"
            disabled={downloading}
            onClick={onDownload}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-colors disabled:opacity-60"
          >
            {downloading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
            Download PDF
          </button>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-bold transition-colors border border-slate-700"
            aria-label="Close PDF reader"
          >
            <X className="w-4 h-4" /> Close
          </button>
        </div>
      </div>

      <div
        className="flex-1 p-3 sm:p-6 flex justify-center overflow-hidden"
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        <div className="w-full max-w-6xl h-full bg-white rounded-2xl overflow-hidden shadow-2xl border border-slate-700/40 relative">
          {loading && !pdfBlobUrl && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-50 z-20">
              <Loader2 className="w-8 h-8 animate-spin text-blue-600 mb-3" />
              <p className="text-sm text-slate-600 font-semibold">Generating Watermarked Master Notes PDF...</p>
            </div>
          )}
          {error ? (
            <div className="flex flex-col items-center justify-center h-full p-6 text-center bg-white">
              <AlertCircle className="w-10 h-10 text-rose-500 mb-2" />
              <p className="text-sm font-semibold text-rose-600 mb-3">{error}</p>
              <button
                type="button"
                onClick={onDownload}
                className="px-4 py-2 bg-blue-600 text-white text-xs font-bold rounded-xl"
              >
                Download PDF Directly
              </button>
            </div>
          ) : pdfBlobUrl ? (
            <iframe
              src={`${pdfBlobUrl}#view=FitH`}
              className="w-full h-full border-0 bg-white"
              title={title}
            />
          ) : null}
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modalContent, document.body) : modalContent;
}

function ProjectSubmitForm({
  moduleId,
  initialRepoUrl,
  initialDeployUrl,
  submitting,
  setSubmitting,
  onSubmitted,
}: {
  moduleId: string;
  initialRepoUrl: string;
  initialDeployUrl: string;
  submitting: boolean;
  setSubmitting: (v: boolean) => void;
  onSubmitted: () => Promise<void>;
}) {
  const [repoUrl, setRepoUrl] = useState(initialRepoUrl);
  const [deployUrl, setDeployUrl] = useState(initialDeployUrl);
  const [formError, setFormError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const trimmedRepo = repoUrl.trim();
    const trimmedDeploy = deployUrl.trim();

    if (!/^https:\/\/(www\.)?github\.com\/[^/\s]+\/[^/\s]+/i.test(trimmedRepo)) {
      setFormError('Please enter a valid public GitHub repository URL (e.g., https://github.com/username/project).');
      return;
    }
    if (!/^https?:\/\/[^\s/$.?#].[^\s]*$/i.test(trimmedDeploy) || /localhost|127\.0\.0\.1/i.test(trimmedDeploy)) {
      setFormError('Please enter a valid public live deployment URL (e.g., https://your-project.vercel.app). Localhost URLs are not accepted.');
      return;
    }

    setSubmitting(true);
    try {
      await api.post(`/courses/modules/${moduleId}/submit`, {
        projectRepoUrl: trimmedRepo,
        projectDeployUrl: trimmedDeploy,
      });
      toast.success('Project submitted! Waiting for Admin verification.');
      await onSubmitted();
    } catch (err: unknown) {
      const msg = getApiErrorMessage(err, 'Failed to submit project. Please verify both URLs.');
      setFormError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="text-xs font-bold text-slate-700 mb-1.5 flex items-center gap-1.5">
          <Code className="h-3.5 w-3.5 text-slate-500" /> GitHub Repository URL <span className="text-rose-600">* Mandatory</span>
        </label>
        <input
          value={repoUrl}
          onChange={(e) => setRepoUrl(e.target.value)}
          type="url"
          required
          placeholder="https://github.com/yourusername/your-capstone-project"
          className="w-full p-3.5 rounded-xl border border-slate-300 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
        />
      </div>

      <div>
        <label className="text-xs font-bold text-slate-700 mb-1.5 flex items-center gap-1.5">
          <ExternalLink className="h-3.5 w-3.5 text-slate-500" /> Live Deployment URL (Vercel / Cloud Demo){' '}
          <span className="text-rose-600">* Mandatory</span>
        </label>
        <input
          value={deployUrl}
          onChange={(e) => setDeployUrl(e.target.value)}
          type="url"
          required
          placeholder="https://your-capstone-project.vercel.app"
          className="w-full p-3.5 rounded-xl border border-slate-300 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
        />
      </div>

      {formError && (
        <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3.5 py-2.5 font-medium">
          {formError}
        </p>
      )}

      <button
        type="submit"
        disabled={submitting}
        className="w-full py-3.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm rounded-xl transition-all flex items-center justify-center gap-2 disabled:opacity-60 shadow-sm"
      >
        {submitting ? (
          'Submitting...'
        ) : (
          <>
            <Code className="h-4 w-4" /> Submit GitHub & Live Link for Admin Verification
          </>
        )}
      </button>
    </form>
  );
}
