import { useState, useEffect, useCallback, useMemo } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { api } from '@/lib/api';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { useFocusMode } from '../features/lms/context/FocusModeContext';
import { getApiErrorMessage } from '@/utils/apiError';
import {
  Play,
  Lock,
  Maximize,
  Minimize,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  Code,
  ExternalLink,
  FileText,
  Menu,
  X,
  ClipboardCheck,
  Printer,
  RotateCcw,
  Award,
  Sparkles,
  Clock,
  ChevronDown,
  ChevronRight,
  BookOpen,
} from 'lucide-react';
import { toast } from 'sonner';
import { useQueryClient } from '@tanstack/react-query';

interface SubtopicItem {
  title: string;
  summary?: string;
  videoUrl?: string;
  duration?: string;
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

const safeParseJson = <T,>(raw?: string | null): T | null => {
  if (!raw || typeof raw !== 'string') return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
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
  const [collapsedTopics, setCollapsedTopics] = useState<Record<string, boolean>>({});
  const [submitting, setSubmitting] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  // Practice set state
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});
  const [quizResult, setQuizResult] = useState<PracticeSetResult | null>(null);
  const [submittingQuiz, setSubmittingQuiz] = useState(false);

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
          const inProgress = progress.find((p: any) => p.status === 'IN_PROGRESS' || p.status === 'PENDING_REVIEW' || p.status === 'REJECTED');
          if (inProgress?.module?.id) {
            setActiveModuleId(inProgress.module.id);
          } else if (modules.length > 0) {
            setActiveModuleId(modules[0].id);
          }
        }
      } catch (error: any) {
        if (error?.response?.status === 403 || error?.response?.status === 409 || error?.response?.status === 500) {
          toast.error('You are not enrolled in this course.');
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
  const userProgress: any[] = useMemo(() => (Array.isArray(courseData?.userProgress) ? courseData.userProgress : []), [courseData]);

  const activeModule = useMemo(
    () => modules.find((m) => m.id === activeModuleId) || modules[0] || null,
    [modules, activeModuleId]
  );

  // Group modules cleanly under their Topic names while preserving module ordering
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

  useEffect(() => {
    setActiveSubtopicIdx(0);
    setQuizAnswers({});
    setQuizResult(null);
  }, [activeModule?.id]);

  if (loading) {
    return (
      <div className="p-8 text-center text-white bg-[#0f111a] h-screen w-full flex items-center justify-center">
        Loading PrepLens Academy environment...
      </div>
    );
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

  const handlePrintNotes = () => {
    if (!activeModule?.textContent) return;
    window.print();
  };

  const handleCompleteLesson = async () => {
    if (!activeModule) return;
    setSubmitting(true);
    try {
      await api.post(`/courses/modules/${activeModule.id}/complete`);
      toast.success('Module completed! +10 XP awarded 🎉');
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
      toast.error(`Please answer all ${quizPayload.questions.length} questions before submitting.`);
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
            ? `Practice Set Passed (${res.data.score}%)! +${res.data.xpAwarded} XP awarded 🎉`
            : `Practice Set Passed (${res.data.score}%)!`
        );
        await fetchCourse(activeModule.id);
      } else {
        toast.error(`Score ${res.data.score}% — Need at least ${res.data.passingScore}% to unlock the next module.`);
      }
    } catch (err: unknown) {
      toast.error(getApiErrorMessage(err, 'Failed to grade practice set.'));
    } finally {
      setSubmittingQuiz(false);
    }
  };

  const activeProgress = activeModule ? getModuleProgress(activeModule.id) : null;
  const activeStatus = activeProgress?.status || 'LOCKED';

  return (
    <div className="flex h-screen w-full bg-[#0B0C10] overflow-hidden fixed inset-0 z-[100]">
      <style>{`
        @media print {
          body * { visibility: hidden; }
          #notes-print-area, #notes-print-area * { visibility: visible; color: #111 !important; background: #fff !important; }
          #notes-print-area { position: fixed; top: 0; left: 0; width: 100%; padding: 24px; }
        }
      `}</style>

      {isSidebarOpen && (
        <div
          className="md:hidden fixed inset-0 bg-black/80 z-[110] backdrop-blur-sm"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      {/* Left Sidebar: Topics -> Subtopics/Modules */}
      <div
        className={`fixed md:static inset-y-0 left-0 w-80 bg-[#0B0C10] border-r border-white/5 flex flex-col h-full z-[120] shadow-2xl transition-transform duration-300 ease-in-out ${
          isSidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        }`}
      >
        <div className="p-5 border-b border-white/5 flex justify-between items-start">
          <div className="w-full pr-2">
            <Link to="/courses" className="text-[11px] font-semibold text-zinc-400 hover:text-white inline-flex items-center gap-1 mb-2">
              ← Back to Academy
            </Link>
            <h2 className="font-bold text-base text-white line-clamp-2 leading-tight">{courseData.course?.title}</h2>
            <div className="mt-3">
              <div className="flex items-center justify-between text-[11px] text-zinc-400 mb-1.5">
                <span>Track Progress</span>
                <span className="font-bold text-primary">{completedCount}/{modules.length} ({trackProgressPercent}%)</span>
              </div>
              <div className="w-full h-1.5 bg-white/10 rounded-full overflow-hidden">
                <div className="h-full bg-primary transition-all duration-300" style={{ width: `${trackProgressPercent}%` }} />
              </div>
            </div>
          </div>
          <button className="md:hidden text-zinc-400 hover:text-white" onClick={() => setIsSidebarOpen(false)}>
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-3 space-y-3 custom-scrollbar">
          {topicGroups.map((group) => {
            const isCollapsed = Boolean(collapsedTopics[group.topic]);
            return (
              <div key={group.topic} className="space-y-1.5">
                <button
                  type="button"
                  onClick={() => setCollapsedTopics((prev) => ({ ...prev, [group.topic]: !prev[group.topic] }))}
                  className="w-full flex items-center justify-between px-2 py-1.5 text-[11px] font-bold uppercase tracking-wider text-zinc-400 hover:text-white transition-colors"
                >
                  <span className="truncate">{group.topic}</span>
                  {isCollapsed ? <ChevronRight className="h-3.5 w-3.5 shrink-0" /> : <ChevronDown className="h-3.5 w-3.5 shrink-0" />}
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
                        className={`w-full text-left p-3 rounded-xl border flex items-start gap-3 transition-all duration-200 ${
                          isActive
                            ? 'bg-primary/15 border-primary text-white'
                            : unlocked
                              ? 'bg-white/5 hover:bg-white/10 border-white/5 text-zinc-300'
                              : 'bg-black/20 border-transparent text-zinc-600 opacity-50 cursor-not-allowed'
                        }`}
                      >
                        <div className="mt-0.5 shrink-0">
                          {status === 'COMPLETED' ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                          ) : status === 'PENDING_REVIEW' ? (
                            <AlertCircle className="w-4 h-4 text-amber-400" />
                          ) : !unlocked ? (
                            <Lock className="w-4 h-4 text-zinc-600" />
                          ) : mod.type === 'MOCK_TEST' ? (
                            <ClipboardCheck className={`w-4 h-4 ${isActive ? 'text-primary' : 'text-indigo-400'}`} />
                          ) : mod.type === 'PROJECT' ? (
                            <Code className={`w-4 h-4 ${isActive ? 'text-primary' : 'text-amber-400'}`} />
                          ) : (
                            <Play className={`w-4 h-4 ${isActive ? 'text-primary' : 'text-zinc-400'}`} />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2 mb-0.5">
                            <span className={`text-[10px] font-bold uppercase tracking-wider ${isActive ? 'text-primary' : 'text-zinc-500'}`}>
                              {mod.type === 'MOCK_TEST' ? 'Practice Set' : mod.type === 'PROJECT' ? 'Capstone Project' : `Lesson ${mod.orderIndex}`}
                            </span>
                            {mod.estimatedMinutes && (
                              <span className="text-[10px] text-zinc-500 inline-flex items-center gap-0.5">
                                <Clock className="h-2.5 w-2.5" /> {mod.estimatedMinutes}m
                              </span>
                            )}
                          </div>
                          <p className={`text-xs font-semibold leading-snug line-clamp-2 ${isActive ? 'text-white' : 'text-zinc-300'}`}>
                            {mod.title}
                          </p>
                          {modSubtopics.length > 0 && mod.type !== 'MOCK_TEST' && mod.type !== 'PROJECT' && (
                            <p className="text-[10px] text-zinc-500 mt-1">{modSubtopics.length} subtopics included</p>
                          )}
                        </div>
                      </button>
                    );
                  })}
              </div>
            );
          })}
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 bg-[#0f111a] relative flex flex-col overflow-y-auto custom-scrollbar">
        <div className="w-full p-4 md:px-8 md:py-5 flex flex-col md:flex-row gap-3 justify-between md:items-center sticky top-0 z-50 bg-[#0f111a]/90 backdrop-blur-md border-b border-white/5">
          <div className="flex items-center gap-3">
            <button className="md:hidden text-zinc-400 hover:text-white" onClick={() => setIsSidebarOpen(true)}>
              <Menu className="h-6 w-6" />
            </button>
            <div>
              {activeModule?.topicGroup && (
                <p className="text-[11px] font-bold uppercase tracking-wider text-primary">{activeModule.topicGroup}</p>
              )}
              <h2 className="text-lg md:text-xl font-bold text-white line-clamp-1">{activeModule?.title || 'Course Player'}</h2>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {trackProgressPercent === 100 && (
              <Link
                to="/certificates"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 hover:bg-emerald-500/25 text-xs font-bold transition-colors"
              >
                <Award className="w-4 h-4" /> View Dual Certificates
              </Link>
            )}
            <button
              onClick={isStrictMode ? exitStrictMode : enterStrictMode}
              className={`group flex items-center gap-2 px-4 py-2 rounded-full font-semibold text-xs transition-all border ${
                isStrictMode
                  ? 'bg-amber-500/15 text-amber-400 border-amber-500/30 hover:bg-amber-500/25'
                  : 'bg-white/5 text-zinc-300 border-white/10 hover:bg-white/10 hover:text-white'
              }`}
            >
              {isStrictMode ? <Minimize className="w-3.5 h-3.5" /> : <Maximize className="w-3.5 h-3.5" />}
              <span>{isStrictMode ? 'Exit Focus' : 'Focus Mode'}</span>
            </button>
          </div>
        </div>

        <div className="w-full p-6 md:p-8 max-w-6xl mx-auto space-y-6 pb-20">
          {/* Subtopic Lectures Switcher for VIDEO / LESSON */}
          {(activeModule?.type === 'VIDEO' || activeModule?.type === 'LESSON') && subtopics.length > 0 && (
            <div className="bg-[#151821] border border-white/10 rounded-2xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
                  <BookOpen className="h-3.5 w-3.5 text-primary" /> Topics & Subtopic Lectures ({subtopics.length})
                </h3>
                {activeSubtopic?.duration && <span className="text-xs text-zinc-400">Duration: {activeSubtopic.duration}</span>}
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                {subtopics.map((sub, idx) => {
                  const selected = idx === activeSubtopicIdx;
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setActiveSubtopicIdx(idx)}
                      className={`text-left p-3 rounded-xl border transition-all ${
                        selected
                          ? 'bg-primary/15 border-primary text-white'
                          : 'bg-white/5 hover:bg-white/10 border-white/5 text-zinc-300'
                      }`}
                    >
                      <div className="flex items-center justify-between text-[11px] mb-1">
                        <span className={selected ? 'text-primary font-bold' : 'text-zinc-400'}>Subtopic {idx + 1}</span>
                        {sub.duration && <span className="text-zinc-400">{sub.duration}</span>}
                      </div>
                      <p className="text-xs font-semibold line-clamp-2">{sub.title}</p>
                    </button>
                  );
                })}
              </div>
              {activeSubtopic && (
                <div className="pt-2 border-t border-white/5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-zinc-300">
                  <span>{activeSubtopic.summary}</span>
                  {Array.isArray(activeSubtopic.keyTakeaways) && activeSubtopic.keyTakeaways.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {activeSubtopic.keyTakeaways.map((kt, i) => (
                        <span key={i} className="px-2 py-0.5 rounded-full bg-white/5 border border-white/10 text-[11px] text-zinc-300">
                          ✓ {kt}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Video Player */}
          {showVideoPlayer && (
            <div className="w-full aspect-video rounded-2xl overflow-hidden border border-white/10 bg-black shadow-2xl">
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
          )}

          {/* Detailed Study Notes Card for VIDEO / LESSON */}
          {(activeModule?.type === 'LESSON' || activeModule?.type === 'VIDEO') && activeModule?.textContent && (
            <div className="bg-[#151821]/90 rounded-2xl border border-white/10 shadow-xl overflow-hidden">
              <div className="px-6 py-4 border-b border-white/5 flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm font-bold text-white">
                  <FileText className="h-4 w-4 text-primary" /> Detailed Study Notes & Code Reference
                </div>
                <button
                  type="button"
                  onClick={handlePrintNotes}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-semibold text-zinc-200 transition-colors"
                >
                  <Printer className="h-3.5 w-3.5" /> Export / Print Notes PDF
                </button>
              </div>
              <div
                id="notes-print-area"
                className="p-6 md:p-8 prose prose-invert max-w-none text-zinc-300 prose-headings:text-white prose-a:text-primary prose-pre:bg-black/60 prose-pre:border prose-pre:border-white/10"
              >
                <ReactMarkdown remarkPlugins={[remarkGfm]}>{activeModule.textContent}</ReactMarkdown>
              </div>
            </div>
          )}

          {/* Complete Lesson / Video CTA */}
          {(activeModule?.type === 'VIDEO' || activeModule?.type === 'LESSON') && (
            <div className="max-w-3xl mx-auto">
              {activeStatus === 'COMPLETED' ? (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 bg-emerald-500/10 border border-emerald-500/20 rounded-2xl">
                  <div className="flex items-center gap-3">
                    <CheckCircle2 className="w-6 h-6 text-emerald-400 shrink-0" />
                    <div>
                      <p className="font-bold text-emerald-400">Module Completed!</p>
                      <p className="text-xs text-emerald-300/80">Your progress and +10 XP are saved.</p>
                    </div>
                  </div>
                  {nextSequentialModule && (
                    <button
                      onClick={() => setActiveModuleId(nextSequentialModule.id)}
                      className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-1.5"
                    >
                      Next: {nextSequentialModule.type === 'MOCK_TEST' ? 'Practice Set' : nextSequentialModule.type === 'PROJECT' ? 'Capstone Project' : 'Next Lesson'} <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              ) : (
                <div className="bg-[#151821] border border-white/10 rounded-2xl p-6 space-y-4">
                  <div className="flex items-start gap-3">
                    <div className="h-10 w-10 rounded-xl bg-primary/20 flex items-center justify-center shrink-0">
                      <CheckCircle2 className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <h3 className="font-bold text-white">Finished lectures & study notes?</h3>
                      <p className="text-xs text-zinc-400 mt-1">Mark this module complete to earn +10 XP and unlock the next lesson or assessment.</p>
                    </div>
                  </div>
                  <button
                    disabled={submitting}
                    onClick={handleCompleteLesson}
                    className="w-full flex items-center justify-center gap-2 py-3.5 bg-primary hover:bg-primary/90 text-primary-foreground font-bold rounded-xl transition-colors disabled:opacity-60"
                  >
                    {submitting ? 'Saving Progress...' : <>Mark as Complete & Continue <ArrowRight className="h-4 w-4" /></>}
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Interactive Practice Set Runner (MOCK_TEST) */}
          {activeModule?.type === 'MOCK_TEST' && (
            <div className="space-y-6">
              {activeModule?.textContent && (
                <div className="bg-[#151821] border border-white/10 rounded-2xl p-6 prose prose-invert max-w-none text-zinc-300">
                  <ReactMarkdown remarkPlugins={[remarkGfm]}>{activeModule.textContent}</ReactMarkdown>
                </div>
              )}

              {activeStatus === 'COMPLETED' && !quizResult && (
                <div className="p-5 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <CheckCircle2 className="h-6 w-6 text-emerald-400 shrink-0" />
                    <div>
                      <p className="font-bold text-emerald-400">
                        Practice Set Passed! {activeProgress?.mockTestScore != null ? `(Best Score: ${activeProgress.mockTestScore}%)` : ''}
                      </p>
                      <p className="text-xs text-emerald-300/80">Next module is unlocked. You can review or retry anytime below.</p>
                    </div>
                  </div>
                  {nextSequentialModule && (
                    <button
                      onClick={() => setActiveModuleId(nextSequentialModule.id)}
                      className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-1.5"
                    >
                      Continue to Next Module <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              )}

              {quizResult ? (
                <div className="bg-[#151821] border border-white/10 rounded-2xl p-6 space-y-6">
                  <div className={`p-6 rounded-xl border text-center ${quizResult.passed ? 'bg-emerald-500/10 border-emerald-500/30' : 'bg-amber-500/10 border-amber-500/30'}`}>
                    <h3 className={`text-2xl font-extrabold ${quizResult.passed ? 'text-emerald-400' : 'text-amber-400'}`}>
                      {quizResult.passed ? 'Practice Set Passed! 🎉' : 'Almost There — Review & Retry'}
                    </h3>
                    <p className="text-white text-lg font-bold mt-2">
                      Score: {quizResult.score}% ({quizResult.correctCount}/{quizResult.totalQuestions} correct · Required {quizResult.passingScore}%)
                    </p>
                  </div>

                  <div className="space-y-4">
                    {quizResult.results.map((item, idx) => {
                      const sourceQ = quizPayload?.questions[idx];
                      return (
                        <div key={item.id || idx} className="p-4 rounded-xl bg-black/30 border border-white/10 space-y-2">
                          <div className="flex items-start justify-between gap-3">
                            <p className="text-sm font-semibold text-white">Q{idx + 1}. {item.question}</p>
                            <span className={`text-xs font-bold px-2.5 py-0.5 rounded-full shrink-0 ${item.correct ? 'bg-emerald-500/15 text-emerald-400' : 'bg-rose-500/15 text-rose-400'}`}>
                              {item.correct ? 'Correct' : 'Incorrect'}
                            </span>
                          </div>
                          {sourceQ?.options && (
                            <p className="text-xs text-zinc-400">
                              Correct Answer: <span className="text-emerald-400 font-semibold">{sourceQ.options[item.correctIndex]}</span>
                            </p>
                          )}
                          {item.explanation && (
                            <p className="text-xs text-zinc-300 bg-white/5 p-3 rounded-lg border border-white/5">{item.explanation}</p>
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
                      className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-white text-xs font-bold inline-flex items-center gap-1.5"
                    >
                      <RotateCcw className="h-3.5 w-3.5" /> Retry Quiz
                    </button>
                    {quizResult.passed && nextSequentialModule && (
                      <button
                        type="button"
                        onClick={() => setActiveModuleId(nextSequentialModule.id)}
                        className="px-5 py-2.5 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-bold inline-flex items-center gap-1.5"
                      >
                        Proceed to Next Module <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ) : quizPayload ? (
                <div className="space-y-4">
                  {quizPayload.questions.map((q, qIdx) => {
                    const key = q.id || String(qIdx);
                    const chosen = quizAnswers[key];
                    return (
                      <div key={key} className="bg-[#151821] border border-white/10 rounded-2xl p-6 space-y-4">
                        <p className="text-base font-bold text-white">
                          <span className="text-primary mr-2">Q{qIdx + 1}.</span>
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
                                className={`text-left p-3.5 rounded-xl border text-sm transition-all flex items-center gap-3 ${
                                  selected
                                    ? 'bg-primary/15 border-primary text-white font-semibold'
                                    : 'bg-black/30 border-white/10 text-zinc-300 hover:bg-white/5'
                                }`}
                              >
                                <span className={`h-5 w-5 rounded-full border flex items-center justify-center text-xs shrink-0 ${selected ? 'bg-primary border-primary text-white' : 'border-zinc-600 text-zinc-400'}`}>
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
                    className="w-full py-4 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-sm flex items-center justify-center gap-2 disabled:opacity-60"
                  >
                    <ClipboardCheck className="h-4 w-4" />
                    {submittingQuiz ? 'Grading Answers...' : `Submit Practice Set (${Object.keys(quizAnswers).length}/${quizPayload.questions.length} answered)`}
                  </button>
                </div>
              ) : (
                <div className="p-6 rounded-2xl bg-[#151821] border border-white/10 text-zinc-400 text-sm">
                  Practice questions are not configured for this module yet.
                </div>
              )}
            </div>
          )}

          {/* Capstone Project Allotment & Mandatory Submission Flow (PROJECT) */}
          {activeModule?.type === 'PROJECT' && (
            <div className="max-w-4xl mx-auto space-y-6">
              {/* Real-Time Project Allotment Banner */}
              <div className="rounded-2xl border border-amber-500/30 bg-gradient-to-r from-amber-500/10 via-indigo-500/10 to-purple-500/10 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start gap-3.5">
                  <div className="p-2.5 rounded-xl bg-amber-500/20 text-amber-400 shrink-0">
                    <Sparkles className="h-6 w-6" />
                  </div>
                  <div>
                    <p className="text-xs font-extrabold uppercase tracking-wider text-amber-400">Real-Time Capstone Project Allotted</p>
                    <h3 className="text-lg font-bold text-white mt-0.5">{activeModule.title}</h3>
                    <p className="text-xs text-zinc-300 mt-1">
                      Submit both your public <strong>GitHub Repository URL</strong> and <strong>Live Deployment (Vercel) URL</strong>. After Admin verification, both Course & Virtual Internship certificates unlock automatically.
                    </p>
                  </div>
                </div>
              </div>

              {/* Project Brief Markdown */}
              {activeModule?.textContent && (
                <div className="bg-[#151821] border border-white/10 rounded-2xl p-6 md:p-8 shadow-xl">
                  <div className="prose prose-invert max-w-none text-zinc-300 prose-headings:text-white prose-a:text-primary">
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>{activeModule.textContent}</ReactMarkdown>
                  </div>

                  {subtopics.length > 0 && (
                    <div className="mt-6 pt-6 border-t border-white/10 grid grid-cols-1 md:grid-cols-2 gap-4">
                      {subtopics.map((m, idx) => (
                        <div key={idx} className="p-4 rounded-xl bg-black/30 border border-white/10">
                          <p className="text-xs font-bold text-primary mb-1">{m.title}</p>
                          <p className="text-xs text-zinc-300">{m.summary}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Submission & Admin Verification Card */}
              <div className="bg-[#151821] border border-white/10 rounded-2xl p-6 md:p-8 shadow-2xl space-y-6">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 bg-primary/20 rounded-xl">
                    <Code className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-white">Submit Project for Admin Verification</h3>
                    <p className="text-xs text-zinc-400 mt-0.5">Both GitHub source repository & live deployed Vercel URL are mandatory.</p>
                  </div>
                </div>

                {activeStatus === 'PENDING_REVIEW' ? (
                  <div className="p-6 bg-amber-500/10 border border-amber-500/25 rounded-2xl space-y-4">
                    <div className="flex items-center gap-3">
                      <AlertCircle className="w-7 h-7 text-amber-400 shrink-0" />
                      <div>
                        <h4 className="text-lg font-bold text-amber-400">Under Admin Verification</h4>
                        <p className="text-xs text-zinc-300">Admin is reviewing your GitHub code and live deployment link. Once approved, both certificates will unlock automatically.</p>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-3 text-xs">
                      {activeProgress?.projectRepoUrl && (
                        <a href={activeProgress.projectRepoUrl} target="_blank" rel="noreferrer" className="px-3 py-1.5 rounded-lg bg-black/40 border border-white/10 text-zinc-200 inline-flex items-center gap-1.5 hover:border-primary">
                          GitHub Repo <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                      {activeProgress?.projectDeployUrl && (
                        <a href={activeProgress.projectDeployUrl} target="_blank" rel="noreferrer" className="px-3 py-1.5 rounded-lg bg-black/40 border border-white/10 text-zinc-200 inline-flex items-center gap-1.5 hover:border-primary">
                          Live Vercel Demo <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </div>
                  </div>
                ) : activeStatus === 'COMPLETED' ? (
                  <div className="p-8 bg-emerald-500/10 border border-emerald-500/30 rounded-2xl text-center space-y-4">
                    <CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto" />
                    <h4 className="text-2xl font-extrabold text-emerald-400">Capstone Approved & Dual Certificates Issued! 🎉</h4>
                    <p className="text-sm text-zinc-300 max-w-lg mx-auto">
                      Admin verified both your GitHub repo and live Vercel app (+100 XP awarded). Your Course Completion & Virtual Internship Certificates are ready!
                    </p>
                    <Link
                      to="/certificates"
                      className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm transition-colors"
                    >
                      <Award className="h-4 w-4" /> Open My Dual Certificates
                    </Link>
                  </div>
                ) : (
                  <div className="space-y-5">
                    {activeStatus === 'REJECTED' && (
                      <div className="p-4 bg-rose-500/10 border border-rose-500/30 rounded-xl space-y-1">
                        <p className="text-sm font-bold text-rose-400 flex items-center gap-2">
                          <AlertCircle className="h-4 w-4" /> Changes Requested by Admin
                        </p>
                        <p className="text-xs text-rose-200/90">
                          {activeProgress?.rejectionReason || 'Please resolve the feedback issues in your repo/deployment and resubmit below.'}
                        </p>
                      </div>
                    )}
                    <ProjectSubmitForm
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
      </div>
    </div>
  );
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
        <label className="text-xs font-semibold text-zinc-300 mb-1.5 flex items-center gap-1.5">
          <Code className="h-3.5 w-3.5 text-zinc-400" /> GitHub Repository URL <span className="text-rose-400">* Mandatory</span>
        </label>
        <input
          value={repoUrl}
          onChange={(e) => setRepoUrl(e.target.value)}
          type="url"
          required
          placeholder="https://github.com/yourusername/your-capstone-project"
          className="w-full p-3.5 rounded-xl border border-white/10 bg-black/50 text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:ring-2 focus:ring-primary"
        />
      </div>

      <div>
        <label className="text-xs font-semibold text-zinc-300 mb-1.5 flex items-center gap-1.5">
          <ExternalLink className="h-3.5 w-3.5 text-zinc-400" /> Live Deployment URL (Vercel / Cloud Demo) <span className="text-rose-400">* Mandatory</span>
        </label>
        <input
          value={deployUrl}
          onChange={(e) => setDeployUrl(e.target.value)}
          type="url"
          required
          placeholder="https://your-capstone-project.vercel.app"
          className="w-full p-3.5 rounded-xl border border-white/10 bg-black/50 text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:ring-2 focus:ring-primary"
        />
      </div>

      {formError && <p className="text-xs text-rose-400 bg-rose-500/10 border border-rose-500/20 rounded-lg px-3 py-2">{formError}</p>}

      <button
        type="submit"
        disabled={submitting}
        className="w-full py-3.5 bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-sm rounded-xl transition-all flex items-center justify-center gap-2 disabled:opacity-60"
      >
        {submitting ? 'Submitting...' : <><Code className="h-4 w-4" /> Submit GitHub & Live Link for Admin Verification</>}
      </button>
    </form>
  );
}
