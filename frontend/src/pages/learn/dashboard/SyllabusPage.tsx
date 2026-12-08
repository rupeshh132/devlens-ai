import { useState, useEffect, useMemo } from 'react';
import { 
  Book, ChevronRight, PlayCircle, ChevronDown, Lock, Sparkles, 
  Flame, Zap, Star, Search, BookOpen, 
  Bookmark, FileText, CheckCircle2, Circle, Clock,
  GraduationCap, ShieldAlert
} from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { learnApi, fetchLearnProfileCached } from '../../../lib/learn-api';
import { hasAuthToken } from '../../../lib/lockerStorage';
import { usePremium } from '../../../hooks/usePremium';
import { Skeleton } from '@/components/ui/skeleton';
import { PaywallModal } from '../../../components/learn/PaywallModal';
import { FormulaCheatSheetModal } from '../../../components/learn/FormulaCheatSheetModal';
import { NcertTrapModal } from '../../../components/learn/NcertTrapModal';
import { ExamCountdownCard } from '../../../components/learn/ExamCountdownCard';
import { 
  getSubjectsForClass, 
  getCurriculumForClass, 
  getChapterWeightage, 
  SUBJECT_METADATA, 
  type Chapter, 
  type Topic, 
  type Subject 
} from '../../../data/curriculumData';

interface ExamCurriculumIndex {
  subjectChapters: Record<string, string[]>;
  chapterTopics: Record<string, string[]>;
}

function resolveSubjectMetadata(sub: { id: string; name: string }) {
  const idKey = (sub.id || '').toLowerCase();
  if (SUBJECT_METADATA[idKey]) return SUBJECT_METADATA[idKey];
  const combined = `${idKey} ${(sub.name || '').toLowerCase()}`;
  if (combined.includes('quant') || combined.includes('aptitude')) return SUBJECT_METADATA.quant;
  if (combined.includes('reas') || combined.includes('logic') || combined.includes('intel')) return SUBJECT_METADATA.reasoning;
  if (combined.includes('ga') || combined.includes('aware') || combined.includes('gs')) return SUBJECT_METADATA.ga;
  if (combined.includes('bot')) return SUBJECT_METADATA.bot;
  if (combined.includes('zoo')) return SUBJECT_METADATA.zoo;
  if (combined.includes('phy')) return SUBJECT_METADATA.phy;
  if (combined.includes('chem')) return SUBJECT_METADATA.chem;
  if (combined.includes('bio')) return SUBJECT_METADATA.bio;
  if (combined.includes('math')) return SUBJECT_METADATA.math;
  if (combined.includes('sst') || combined.includes('social')) return SUBJECT_METADATA.sst;
  if (combined.includes('eng') || combined.includes('hindi') || combined.includes('lit')) return SUBJECT_METADATA.eng;
  return SUBJECT_METADATA.sci;
}

function countCompletedInTopicList(
  topicIds: string[],
  completedSet: Set<string>,
  isPremium: boolean
): { total: number; completed: number } {
  let completed = 0;
  topicIds.forEach((id, idx) => {
    const isLocked = !isPremium && idx >= 2;
    if (!isLocked && completedSet.has(id)) {
      completed++;
    }
  });
  return { total: topicIds.length, completed };
}

function formatTopicDuration(durationSeconds?: number | null, source?: string): string | null {
  if (durationSeconds == null || durationSeconds <= 0) return null;
  if (source === 'NOTES_READ') {
    const mins = Math.max(1, Math.round(durationSeconds / 60));
    return `${mins}m Read`;
  }
  if (durationSeconds < 60) {
    return `${durationSeconds}s`;
  }
  const totalMins = Math.floor(durationSeconds / 60);
  const secs = durationSeconds % 60;
  if (totalMins >= 60) {
    const hrs = Math.floor(totalMins / 60);
    const remMins = totalMins % 60;
    return remMins > 0 ? `${hrs}h ${remMins}m` : `${hrs}h`;
  }
  return secs > 0 ? `${totalMins}m ${secs}s` : `${totalMins} Mins`;
}

function getCompletedTopicsStorageKey(): string {
  try {
    const email = localStorage.getItem('learn_user_email');
    if (email && email.trim()) {
      return `preplens_completed_topics_${email.trim().toLowerCase()}`;
    }
  } catch {}
  return 'preplens_completed_topics_guest';
}

export function SyllabusPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const urlGoal = searchParams.get('goal');
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [topics, setTopics] = useState<Topic[]>([]);
  
  const [examGoal, setExamGoal] = useState<string>(() => {
    if (urlGoal && urlGoal.trim()) {
      try {
        localStorage.setItem('learn_exam_goal', urlGoal.trim());
      } catch {}
      return urlGoal.trim();
    }
    return localStorage.getItem('learn_exam_goal') || 'Class 11';
  });
  const [activeSubject, setActiveSubject] = useState<string>(() => {
    const goal = ((urlGoal && urlGoal.trim()) || localStorage.getItem('learn_exam_goal') || 'Class 11').toLowerCase();
    if (goal.includes('ssc') || goal.includes('upsc') || goal.includes('govt') || goal.includes('cgl')) return 'quant';
    if (goal.includes('neet')) return 'bot';
    if (goal.includes('jee') || goal.includes('11') || goal.includes('12')) return 'phy';
    return 'sci';
  });
  const [activeChapter, setActiveChapter] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [filterTier, setFilterTier] = useState<'ALL' | 'TIER_1' | 'TIER_2' | 'TIER_3'>('ALL');
  
  const { isPremium } = usePremium();
  const [paywallOpen, setPaywallOpen] = useState(false);
  const [smartStudyMode, setSmartStudyMode] = useState(false);
  const [crashMode, setCrashMode] = useState(false);
  const [formulaModalOpen, setFormulaModalOpen] = useState(false);
  const [trapModalOpen, setTrapModalOpen] = useState(false);
  const [targetExamDate, setTargetExamDate] = useState<string | null>(() => localStorage.getItem('learn_target_exam_date') || null);
  const [daysRemaining, setDaysRemaining] = useState<number | null>(null);

  // Topic completion tracking (persisted in user-scoped localStorage)
  const [completedTopics, setCompletedTopics] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(getCompletedTopicsStorageKey());
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const toggleTopicCompletion = async (topicId: string, topicTitle: string, isLocked: boolean = false, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();

    if (isLocked) {
      setPaywallOpen(true);
      toast.info(`"${topicTitle}" is a Pro topic. Upgrade to Pro to access this lesson and track completion.`);
      return;
    }

    const isCompleted = completedTopics.includes(topicId);
    const nextCompleted = !isCompleted;
    const updated = isCompleted
      ? completedTopics.filter(id => id !== topicId)
      : [...completedTopics, topicId];

    setCompletedTopics(updated);
    localStorage.setItem(getCompletedTopicsStorageKey(), JSON.stringify(updated));

    if (hasAuthToken()) {
      try {
        const res = await learnApi.put('/profile/topic-progress', { topicId, completed: nextCompleted });
        if (Array.isArray(res.data?.completedTopicIds)) {
          setCompletedTopics(res.data.completedTopicIds);
          localStorage.setItem(getCompletedTopicsStorageKey(), JSON.stringify(res.data.completedTopicIds));
        }
      } catch (err) {
        console.warn('Cloud topic progress sync failed, rolling back local toggle:', err);
        setCompletedTopics(curr => {
          const rolledBack = isCompleted
            ? Array.from(new Set([...curr, topicId]))
            : curr.filter(id => id !== topicId);
          localStorage.setItem(getCompletedTopicsStorageKey(), JSON.stringify(rolledBack));
          return rolledBack;
        });
        toast.error('Unable to save progress to server. Please check your connection and try again.');
        return;
      }
    }

    if (nextCompleted) {
      toast.success(`Completed: "${topicTitle}"`, {
        description: 'Synced across your account syllabus checklist.',
        style: { background: '#10b981', color: 'white', border: 'none' }
      });
    } else {
      toast.info(`Marked incomplete: "${topicTitle}"`);
    }
  };

  const [curriculumIndex, setCurriculumIndex] = useState<ExamCurriculumIndex | null>(null);

  const completedTopicSet = useMemo(() => new Set(completedTopics), [completedTopics]);

  const getSubjectTopicLists = (subjectId: string): string[][] => {
    const dbChapterIds = curriculumIndex?.subjectChapters?.[subjectId];
    if (dbChapterIds && dbChapterIds.length > 0) {
      return dbChapterIds.map((chId) => curriculumIndex?.chapterTopics?.[chId] || []);
    }
    const subChapters = getCurriculumForClass(examGoal, subjectId);
    return subChapters.map((ch) => (ch.topics || []).map((t) => t.id));
  };

  // Helper to calculate total topics and completion for any subject
  const getSubjectProgress = (subjectId: string) => {
    let totalTopics = 0;
    let completedCount = 0;
    getSubjectTopicLists(subjectId).forEach((topicIds) => {
      const counts = countCompletedInTopicList(topicIds, completedTopicSet, isPremium);
      totalTopics += counts.total;
      completedCount += counts.completed;
    });
    return {
      totalTopics,
      completedCount,
      pct: totalTopics > 0 ? Math.round((completedCount / totalTopics) * 100) : 0
    };
  };

  // Count only valid completed topics for the hero stat across subjects
  const validCompletedCount = useMemo(() => {
    if (isPremium) return completedTopics.length;
    let count = 0;
    subjects.forEach((sub) => {
      getSubjectTopicLists(sub.id).forEach((topicIds) => {
        count += countCompletedInTopicList(topicIds, completedTopicSet, false).completed;
      });
    });
    return count;
  }, [isPremium, completedTopics, completedTopicSet, subjects, examGoal, curriculumIndex]);

  const [userName, setUserName] = useState<string>(() => localStorage.getItem('learn_user_name') || 'Student');
  const [loading, setLoading] = useState(false);

  // 1. Fetch user profile & cloud-synced syllabus topic completion
  const handleGuestGoalChange = (nextGoal: string) => {
    setExamGoal(nextGoal);
    try {
      localStorage.setItem('learn_exam_goal', nextGoal);
    } catch {}
    const lower = nextGoal.toLowerCase();
    if (lower.includes('neet')) setActiveSubject('bot');
    else if (lower.includes('jee') || lower.includes('11') || lower.includes('12')) setActiveSubject('phy');
    else setActiveSubject('sci');
    setSearchQuery('');
    setFilterTier('ALL');
    setSmartStudyMode(false);
    setCrashMode(false);
  };

  useEffect(() => {
    if (urlGoal && urlGoal.trim()) {
      handleGuestGoalChange(urlGoal.trim());
    }
  }, [urlGoal]);

  useEffect(() => {
    let active = true;
    const fetchUserData = async () => {
      try {
        const profile = await fetchLearnProfileCached();
        if (profile && active) {
          const goal = profile.examGoal || 'Class 11';
          const name = profile.fullName || 'Student';
          if (!urlGoal) {
            setExamGoal(goal);
            localStorage.setItem('learn_exam_goal', goal);
          }
          setUserName(name);
          if (profile.targetExamDate !== undefined) {
            setTargetExamDate(profile.targetExamDate || null);
            setDaysRemaining(typeof profile.daysRemaining === 'number' ? profile.daysRemaining : null);
            if (profile.targetExamDate) localStorage.setItem('learn_target_exam_date', String(profile.targetExamDate).slice(0, 10));
          }
          localStorage.setItem('learn_user_name', name);
        }
      } catch (err) {
        console.error('Failed to fetch profile for syllabus', err);
      }

      if (hasAuthToken()) {
        try {
          const res = await learnApi.get('/profile/topic-progress');
          const serverIds: string[] = Array.isArray(res.data?.completedTopicIds) ? res.data.completedTopicIds : [];
          let localIds: string[] = [];
          try {
            const raw = localStorage.getItem(getCompletedTopicsStorageKey());
            if (raw) localIds = JSON.parse(raw);
          } catch {}
          const serverSet = new Set(serverIds);
          const unSyncedLocal = localIds.filter(id => typeof id === 'string' && id.trim() && !serverSet.has(id));

          let finalIds = serverIds;
          if (unSyncedLocal.length > 0) {
            const syncRes = await learnApi.put('/profile/topic-progress', { bulkSyncIds: unSyncedLocal });
            if (Array.isArray(syncRes.data?.completedTopicIds)) {
              finalIds = syncRes.data.completedTopicIds;
            }
          }

          if (active) {
            setCompletedTopics(finalIds);
            localStorage.setItem(getCompletedTopicsStorageKey(), JSON.stringify(finalIds));
          }
        } catch (err) {
          console.warn('Cloud topic progress load failed, keeping local checklist:', err);
        }
      }
    };
    fetchUserData();
    return () => { active = false; };
  }, []);

  useEffect(() => {
    document.title = `${examGoal || 'Class 11'} Syllabus Hub | PrepLens Learn`;
  }, [examGoal]);

  // 2. Fetch or load subjects & immediately auto-select the first subject
  useEffect(() => {
    const loadSubjectsAndCurriculum = async () => {
      setLoading(true);
      const classSubjects = getSubjectsForClass(examGoal);

      try {
        const examsRes = await learnApi.get('/content/exams');
        if (examsRes.data && examsRes.data.length > 0) {
          const goalClean = examGoal.toLowerCase().replace(/[^a-z0-9]/g, '');
          const matchingExams = examsRes.data.filter((e: any) => {
            const nameClean = (e.name || '').toLowerCase().replace(/[^a-z0-9]/g, '');
            const slugClean = (e.slug || '').toLowerCase().replace(/[^a-z0-9]/g, '');
            return nameClean.includes(goalClean) || goalClean.includes(nameClean) || slugClean.includes(goalClean);
          });

          for (const matchedExam of matchingExams) {
            const subjectsRes = await learnApi.get(`/content/exams/${matchedExam.id}/subjects`);
            if (subjectsRes.data && subjectsRes.data.length > 0) {
              setSubjects(subjectsRes.data);
              learnApi
                .get(`/content/exams/${matchedExam.id}/curriculum-index`)
                .then((idxRes) => {
                  if (idxRes.data) setCurriculumIndex(idxRes.data);
                })
                .catch(() => {});
              const firstId = subjectsRes.data[0].id;
              selectSubject(firstId, subjectsRes.data[0].name);
              setLoading(false);
              return;
            }
          }
        }
      } catch (err) {
        // Fallback to rich curated curriculum
      }

      setCurriculumIndex(null);
      setSubjects(classSubjects);
      if (classSubjects.length > 0) {
        selectSubject(classSubjects[0].id, classSubjects[0].name);
      }
      setLoading(false);
    };

    loadSubjectsAndCurriculum();
  }, [examGoal]);

  const selectSubject = async (subjectId: string, _subjectName?: string) => {
    setActiveSubject(subjectId);
    setActiveChapter(null);

    // Try API first
    try {
      const res = await learnApi.get(`/content/subjects/${subjectId}/chapters`);
      if (res.data && res.data.length > 0) {
        setChapters(res.data);
        // Auto-open first chapter
        if (res.data[0]) {
          handleChapterClick(res.data[0].id, res.data[0].title);
        }
        return;
      }
    } catch (e) {
      // ignore
    }

    // Dynamic Class-Aware Curriculum Fallback
    const fallbackList = getCurriculumForClass(examGoal, subjectId);
    setChapters(fallbackList);
    // Auto-open first chapter so topics are immediately visible
    if (fallbackList.length > 0) {
      setActiveChapter(fallbackList[0].id);
      setTopics(fallbackList[0].topics || []);
    }
  };

  const handleChapterClick = async (chapterId: string, chapterTitle?: string) => {
    if (chapterId === activeChapter) {
      setActiveChapter(null);
      return;
    }

    setActiveChapter(chapterId);

    // Check if topics already present in memory
    const existing = chapters.find(c => c.id === chapterId);
    if (existing && existing.topics && existing.topics.length > 0) {
      setTopics(existing.topics);
      return;
    }

    try {
      const res = await learnApi.get(`/content/chapters/${chapterId}/topics`);
      if (res.data && res.data.length > 0) {
        setTopics(res.data);
        return;
      }
    } catch (err) {
      // ignore
    }

    // Fallback topics from class curriculum
    const classChapters = getCurriculumForClass(examGoal, activeSubject);
    const found = classChapters.find(c => c.id === chapterId || c.title === chapterTitle);
    if (found && found.topics && found.topics.length > 0) {
      setTopics(found.topics);
      return;
    }

    setTopics([
      { id: `${chapterId}-t1`, title: 'Introduction & Core Fundamental Concepts' },
      { id: `${chapterId}-t2`, title: 'Detailed Analysis & Problem Solving' },
      { id: `${chapterId}-t3`, title: 'High-Yield Sure-Shot Board Exam Questions' }
    ]);
  };

  const activeSubjectObj = subjects.find((s) => s.id === activeSubject);
  const [topicDurations, setTopicDurations] = useState<
    Record<string, { durationSeconds: number | null; source: string }>
  >({});

  // Fetch exact real topic durations for the currently expanded chapter
  useEffect(() => {
    if (!activeChapter || topics.length === 0) return;

    const currentChapter = chapters.find((c) => c.id === activeChapter);
    if (!currentChapter) return;

    // Immediately reflect any durationSeconds already present on DB LearnTopic objects
    const prefilled: Record<string, { durationSeconds: number | null; source: string }> = {};
    topics.forEach((t) => {
      if (t.durationSeconds != null && t.durationSeconds > 0) {
        prefilled[t.id] = { durationSeconds: t.durationSeconds, source: 'VIDEO' };
      }
    });
    if (Object.keys(prefilled).length > 0) {
      setTopicDurations((prev) => ({ ...prev, ...prefilled }));
    }

    let cancelled = false;
    learnApi
      .post('/content/syllabus-durations', {
        classLevel: examGoal,
        subjectName: activeSubjectObj?.name || '',
        chapters: [
          {
            chapterId: currentChapter.id,
            chapterTitle: currentChapter.title,
            topics: topics.map((t) => ({ topicId: t.id, topicTitle: t.title })),
          },
        ],
      })
      .then((res) => {
        if (!cancelled && res.data && typeof res.data === 'object') {
          setTopicDurations((prev) => ({ ...prev, ...res.data }));
        }
      })
      .catch(() => {
        // Silent fallback: leave topics without known DB duration blank rather than showing fake time
      });

    return () => {
      cancelled = true;
    };
  }, [activeChapter, topics, chapters, examGoal, activeSubjectObj?.name]);

  // Filtered and sorted chapters
  const displayedChapters = useMemo(() => {
    let list = [...chapters];

    // Search query filter
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(c => {
        const matchesTitle = c.title.toLowerCase().includes(q);
        const matchesTopics = (c.topics || []).some(t => t.title.toLowerCase().includes(q));
        return matchesTitle || matchesTopics;
      });
    }

    // Weightage Tier filter
    if (filterTier !== 'ALL') {
      list = list.filter(c => getChapterWeightage(c.title, examGoal).tier === filterTier);
    }

    // Final Sprint Crash Filter: Tier 1 + still has incomplete topics
    if (crashMode) {
      list = list.filter(c => {
        if (getChapterWeightage(c.title, examGoal).tier !== 'TIER_1') return false;
        const chTopics = c.topics || [];
        return chTopics.length === 0 || chTopics.some(t => !completedTopics.includes(t.id));
      });
    }

    // 80/20 Smart Mode Sorting: Tier 1 first, then Tier 2, then Tier 3
    if (smartStudyMode || crashMode) {
      list.sort((a, b) => getChapterWeightage(a.title, examGoal).tierRank - getChapterWeightage(b.title, examGoal).tierRank);
    }

    return list;
  }, [chapters, searchQuery, filterTier, smartStudyMode, crashMode, completedTopics, examGoal]);

  return (
    <div className="w-full space-y-6 font-sans">
      <PaywallModal
        isOpen={paywallOpen}
        onClose={() => setPaywallOpen(false)}
        featureName="Full Syllabus Access"
        featureDescription="Unlock all chapters, topics, and video lectures. Free users get access to the first 2 topics per subject only."
      />

      {/* ─── Hero Header & Action Bar (PrepLens Brand Theme) ────────────────── */}
      <div className="rounded-2xl bg-white border border-[#DCE5EC] shadow-xs overflow-hidden">
        <div className="h-1.5 w-full bg-gradient-to-r from-[#16325C] via-[#4A7B9D] to-[#8DB4C9]" />
        <div className="p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-3 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold bg-[#EAF1F6] text-[#16325C] border border-[#C9DAE6]">
                <GraduationCap className="w-3.5 h-3.5 text-[#4A7B9D]" />
                {examGoal?.toLowerCase().includes('jee') || examGoal?.toLowerCase().includes('neet') || examGoal?.toLowerCase().includes('ssc') || examGoal?.toLowerCase().includes('upsc') || examGoal?.toLowerCase().includes('govt')
                  ? `${examGoal} Official Syllabus`
                  : `${examGoal || 'Class 11'} Curriculum`}
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/80">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                {examGoal?.toLowerCase().includes('jee') && (examGoal?.toLowerCase().includes('adv') || examGoal?.toLowerCase().includes('iit'))
                  ? 'IIT Dual-Paper Official Synced'
                  : examGoal?.toLowerCase().includes('jee')
                  ? 'NTA Rationalized 2026 Synced'
                  : examGoal?.toLowerCase().includes('neet')
                  ? 'NMC 79-Chapter 2026 Synced'
                  : examGoal?.toLowerCase().includes('ssc') || examGoal?.toLowerCase().includes('upsc') || examGoal?.toLowerCase().includes('govt')
                  ? '100% Exam Pattern Mapped'
                  : '100% NCERT & Board Mapped'}
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#16325C] leading-tight">
              {examGoal || 'Class 11'} <span className="text-[#4A7B9D]">Syllabus & Study Hub</span>
            </h1>

            <p className="text-slate-600 text-sm sm:text-base leading-relaxed">
              Hello <strong className="text-[#16325C]">{userName.split(' ')[0]}</strong>! Browse chapters below for curated lectures, structured smart notes, previous years' papers, and quick formula sheets.
            </p>

            {/* Quick Metrics */}
            <div className="flex flex-wrap items-center gap-3 pt-1 text-xs font-semibold text-slate-700">
              <span className="flex items-center gap-1.5 bg-[#F4F7FA] border border-[#DCE5EC] px-3 py-1.5 rounded-xl">
                <Book className="w-3.5 h-3.5 text-[#4A7B9D]" />
                {subjects.length} Core Subjects
              </span>
              <span className="flex items-center gap-1.5 bg-[#F4F7FA] border border-[#DCE5EC] px-3 py-1.5 rounded-xl">
                <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                {chapters.length} {activeSubjectObj?.name || 'Subject'} Chapters
              </span>
              {validCompletedCount > 0 ? (
                <span className="flex items-center gap-1.5 bg-emerald-50 border border-emerald-200 text-emerald-800 px-3 py-1.5 rounded-xl font-bold">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  {validCompletedCount} Topics Mastered
                </span>
              ) : (
                <span className="flex items-center gap-1.5 bg-[#F4F7FA] border border-[#DCE5EC] px-3 py-1.5 rounded-xl">
                  <Star className="w-3.5 h-3.5 text-emerald-600 fill-emerald-600" />
                  Notes & Formulas Included
                </span>
              )}
            </div>

            {!hasAuthToken() && (
              <div className="flex flex-wrap items-center gap-1.5 pt-2">
                <span className="text-[11px] font-bold text-slate-500 mr-1">Switch Track:</span>
                {['Class 9', 'Class 10', 'Class 11', 'Class 12', 'NEET UG', 'JEE Mains', 'JEE Advanced'].map((trackName) => {
                  const isCurrent = examGoal.toLowerCase() === trackName.toLowerCase();
                  return (
                    <button
                      key={trackName}
                      type="button"
                      onClick={() => handleGuestGoalChange(trackName)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                        isCurrent
                          ? 'bg-[#16325C] text-white shadow-2xs'
                          : 'bg-[#F4F7FA] text-slate-600 border border-[#DCE5EC] hover:bg-[#EAF1F6] hover:text-[#16325C]'
                      }`}
                    >
                      {trackName}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Action Buttons Column */}
          <div className="flex flex-wrap lg:flex-col gap-2 shrink-0 lg:min-w-[230px]">
            {/* Smart Study Toggle */}
            <button
              onClick={() => setSmartStudyMode(!smartStudyMode)}
              className={`min-h-[44px] flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-colors border cursor-pointer ${
                smartStudyMode
                  ? 'bg-amber-600 text-white border-amber-600'
                  : 'bg-[#16325C] hover:bg-[#0F2445] text-white border-[#16325C]'
              }`}
            >
              <Zap className={`w-4 h-4 ${smartStudyMode ? 'fill-current' : 'text-amber-300'}`} />
              <span>{smartStudyMode ? '80/20 Smart Mode: ON' : 'Smart Study (80/20)'}</span>
            </button>

            {/* Formula Sheet Button */}
            <button
              onClick={() => setFormulaModalOpen(true)}
              className="min-h-[44px] flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold bg-[#EAF1F6] hover:bg-[#DCE9F1] text-[#16325C] border border-[#C9DAE6] transition-colors cursor-pointer"
            >
              <span className="font-mono text-[#4A7B9D] font-black">fx</span>
              <span>Formula Cheat Sheet</span>
            </button>

            {/* NCERT Line-Trap Drill */}
            <button
              onClick={() => setTrapModalOpen(true)}
              className="min-h-[44px] flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold bg-amber-50 hover:bg-amber-100/80 text-amber-900 border border-amber-200 transition-colors cursor-pointer"
            >
              <ShieldAlert className="w-4 h-4 text-amber-700" />
              <span>NCERT Line-Trap Drill</span>
            </button>

            {/* Past Year Papers Shortcut */}
            <button
              onClick={() => navigate('/learn/pyq')}
              className="min-h-[44px] flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold bg-white hover:bg-[#F4F7FA] text-[#16325C] border border-[#DCE5EC] transition-colors cursor-pointer"
            >
              <FileText className="w-4 h-4 text-[#4A7B9D]" />
              <span>Past Year Papers (PYQs)</span>
            </button>

            {/* Personal Locker Shortcut */}
            <button
              onClick={() => navigate('/learn/locker')}
              className="min-h-[44px] flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold bg-white hover:bg-[#F4F7FA] text-[#16325C] border border-[#DCE5EC] transition-colors cursor-pointer"
            >
              <Bookmark className="w-4 h-4 text-emerald-600" />
              <span>My Revision Locker</span>
            </button>
          </div>
        </div>
      </div>

      {/* ─── Exam Countdown & Final Sprint Widget ───────────────────────────── */}
      <ExamCountdownCard
        examGoal={examGoal}
        targetExamDate={targetExamDate}
        daysRemaining={daysRemaining}
        crashModeActive={crashMode}
        onDateUpdated={(newDate, newDays) => {
          setTargetExamDate(newDate);
          setDaysRemaining(newDays);
        }}
        onActivateCrashMode={() => {
          setCrashMode((prev) => {
            const next = !prev;
            if (next) {
              setSmartStudyMode(true);
              setFilterTier('TIER_1');
            } else {
              setFilterTier('ALL');
            }
            return next;
          });
        }}
      />

      {/* ─── Visual Subject Selector Bar ────────────────────────────────────── */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base sm:text-lg font-black text-slate-900 flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-blue-600" />
            Select Your Subject
          </h2>
          <span className="text-xs text-slate-500 font-medium">
            Click any subject to instantly load its curriculum
          </span>
        </div>

        <div className="mobile-swipe-row sm:grid sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 sm:gap-4">
          {subjects.map((sub) => {
            const meta = resolveSubjectMetadata(sub);
            const IconComponent = sub.icon || meta.icon;
            const isSelected = activeSubject === sub.id;
            const progress = getSubjectProgress(sub.id);

            return (
              <button
                key={sub.id}
                onClick={() => selectSubject(sub.id, sub.name)}
                className={`relative p-3.5 sm:p-5 rounded-2xl border-2 text-left transition-colors flex flex-col justify-between overflow-hidden cursor-pointer ${
                  isSelected
                    ? 'bg-white border-[#16325C] shadow-sm'
                    : 'bg-white border-[#DCE5EC] hover:border-[#8DB4C9] hover:shadow-xs'
                }`}
              >
                {/* Active indicator bar */}
                {isSelected && (
                  <div className="absolute top-0 left-0 right-0 h-1 bg-[#16325C]" />
                )}

                <div className="flex items-center justify-between gap-2 mb-3">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${meta.accentBg} ${meta.color} shadow-xs`}>
                    <IconComponent className="w-5 h-5" />
                  </div>

                  {isSelected ? (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-[#16325C] text-white uppercase tracking-wider">
                      Active
                    </span>
                  ) : (
                    <ChevronRight className="w-4 h-4 text-slate-300" />
                  )}
                </div>

                <div className="w-full">
                  <h3 className={`text-base sm:text-lg font-black transition-colors ${
                    isSelected ? 'text-[#16325C]' : 'text-slate-900'
                  }`}>
                    {sub.name}
                  </h3>
                  <p className="text-xs text-slate-500 font-medium mt-0.5">
                    {meta.badge}
                  </p>

                  {/* Progress tracker inside subject card */}
                  <div className="mt-3 pt-2.5 border-t border-slate-100">
                    <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500 mb-1">
                      <span>{progress.completedCount}/{progress.totalTopics} Done</span>
                      <span className={progress.pct === 100 ? 'text-emerald-600 font-bold' : isSelected ? 'text-[#16325C] font-bold' : 'text-slate-600'}>
                        {progress.pct}%
                      </span>
                    </div>
                    <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                      <div 
                        className={`h-full transition-all duration-300 ${
                          progress.pct === 100 
                            ? 'bg-emerald-500' 
                            : isSelected 
                              ? 'bg-[#16325C]' 
                              : 'bg-[#8DB4C9]'
                        }`}
                        style={{ width: `${progress.pct}%` }}
                      />
                    </div>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* ─── Chapters & Topics Hub ─────────────────────────────────────────── */}
      <div className="bg-white rounded-2xl sm:rounded-3xl border border-slate-200 shadow-sm p-3.5 sm:p-8 space-y-5 sm:space-y-6">
        
        {/* Chapters Header with Search & Filter */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-slate-100">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl sm:text-2xl font-black text-slate-900">
                {activeSubjectObj?.name || 'Science'} Chapters
              </h2>
              {smartStudyMode && (
                <span className="px-2.5 py-0.5 rounded-full text-xs font-black bg-rose-500 text-white shadow-xs animate-pulse">
                  80/20 High-Yield Mode
                </span>
              )}
            </div>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              {smartStudyMode
                ? 'Chapters re-ranked by highest exam weightage & shift repetition probability.'
                : `${displayedChapters.length} chapters synced to official ${examGoal} curriculum.`}
            </p>
          </div>

          {/* Search & Filter Controls */}
          <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2.5 w-full sm:w-auto">
            {/* Search Input */}
            <div className="relative w-full sm:w-auto sm:min-w-[240px]">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search chapter or topic..."
                className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-slate-400 hover:text-slate-600"
                >
                  ✕
                </button>
              )}
            </div>

            {/* Tier Filter Pills */}
            <div className="flex flex-wrap items-center gap-1 bg-slate-100 p-1 rounded-xl text-xs font-bold text-slate-600 w-full sm:w-auto">
              <button
                onClick={() => setFilterTier('ALL')}
                className={`px-2.5 py-1 rounded-lg transition-all ${filterTier === 'ALL' ? 'bg-white text-slate-900 shadow-xs' : 'hover:text-slate-900'}`}
              >
                All
              </button>
              <button
                onClick={() => setFilterTier('TIER_1')}
                className={`px-2.5 py-1 rounded-lg transition-all ${filterTier === 'TIER_1' ? 'bg-rose-500 text-white shadow-xs' : 'hover:text-slate-900'}`}
              >
                {examGoal?.toLowerCase().includes('jee') || examGoal?.toLowerCase().includes('neet') ? 'Do-or-Die (T1)' : 'Tier 1 (8-10M)'}
              </button>
              <button
                onClick={() => setFilterTier('TIER_2')}
                className={`px-2.5 py-1 rounded-lg transition-all ${filterTier === 'TIER_2' ? 'bg-blue-600 text-white shadow-xs' : 'hover:text-slate-900'}`}
              >
                {examGoal?.toLowerCase().includes('jee') || examGoal?.toLowerCase().includes('neet') ? 'Rank Booster (T2)' : 'Tier 2 (5-7M)'}
              </button>
              <button
                onClick={() => setFilterTier('TIER_3')}
                className={`px-2.5 py-1 rounded-lg transition-all ${filterTier === 'TIER_3' ? 'bg-slate-600 text-white shadow-xs' : 'hover:text-slate-900'}`}
              >
                {examGoal?.toLowerCase().includes('jee') || examGoal?.toLowerCase().includes('neet') ? 'Core Builder (T3)' : 'Tier 3 (3-4M)'}
              </button>
            </div>
          </div>
        </div>

        {/* 80/20 Smart Mode Callout Banner */}
        {smartStudyMode && (
          <div className="p-4 rounded-2xl bg-gradient-to-r from-rose-50 via-amber-50 to-orange-50 border border-rose-200 text-rose-950 flex items-start gap-3.5 text-xs shadow-xs animate-in fade-in duration-200">
            <div className="h-8 w-8 rounded-xl bg-rose-600 text-white flex items-center justify-center shrink-0 mt-0.5 shadow-xs">
              <Flame className="h-4.5 w-4.5" />
            </div>
            <div>
              <h4 className="font-bold text-rose-950 text-sm">Exam-Time 80/20 High-Yield Rule Active</h4>
              <p className="text-rose-900/80 mt-0.5 leading-relaxed">
                Chapters have been automatically sorted by historical board exam weightage. Mastering <strong>Tier 1 chapters (8–10 Marks)</strong> guarantees full marks on 60%+ of the question paper in 1/3rd of the study time.
              </p>
            </div>
          </div>
        )}

        {/* Chapters Accordion List */}
        {loading ? (
          <div className="space-y-3.5" role="status" aria-label="Loading chapters">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="rounded-2xl bg-white border border-[#DCE5EC] p-4 sm:p-5 flex items-center justify-between gap-4"
              >
                <div className="flex items-center gap-3.5 flex-1">
                  <Skeleton className="w-10 h-10 rounded-xl shrink-0" />
                  <div className="space-y-2 flex-1 max-w-md">
                    <Skeleton className="h-4 w-3/4 rounded-md" />
                    <Skeleton className="h-3 w-1/2 rounded-md" />
                  </div>
                </div>
                <Skeleton className="h-6 w-20 rounded-full shrink-0" />
              </div>
            ))}
          </div>
        ) : displayedChapters.length === 0 ? (
          <div className="py-16 text-center space-y-3">
            <Book className="w-10 h-10 text-slate-300 mx-auto" />
            <h3 className="text-base font-bold text-slate-700">No chapters match your filter</h3>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              Try clearing your search query or reset the weightage filter.
            </p>
            <button
              onClick={() => { setSearchQuery(''); setFilterTier('ALL'); setCrashMode(false); }}
              className="px-4 py-2 bg-blue-50 text-blue-700 rounded-lg text-xs font-bold hover:bg-blue-100"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="space-y-3.5">
            {displayedChapters.map((chapter, chIdx) => {
              const weightage = getChapterWeightage(chapter.title, examGoal);
              const isOpen = activeChapter === chapter.id;

              // Completion stats for this chapter (DB curriculum index -> open topics -> fallback static topics)
              const chapterTopicIds =
                curriculumIndex?.chapterTopics?.[chapter.id] ??
                (isOpen ? topics.map((t) => t.id) : (chapter.topics || []).map((t) => t.id));
              const chapterCounts = countCompletedInTopicList(chapterTopicIds, completedTopicSet, isPremium);
              const completedInChapter = chapterCounts.completed;
              const totalInChapter = chapterCounts.total;
              const chapterProgressPct = totalInChapter > 0 ? Math.round((completedInChapter / totalInChapter) * 100) : 0;
              const isChapterMastered = totalInChapter > 0 && completedInChapter === totalInChapter;

              return (
                <div
                  key={chapter.id}
                  className={`rounded-2xl border transition-all duration-200 overflow-hidden ${
                    isOpen
                      ? 'border-blue-400 shadow-md ring-1 ring-blue-400/20 bg-white'
                      : isChapterMastered
                        ? 'border-emerald-200 bg-white hover:border-emerald-300 shadow-2xs'
                        : 'border-slate-200 hover:border-slate-300 bg-white shadow-2xs'
                  }`}
                >
                  {/* Chapter Header Card */}
                  <button
                    onClick={() => handleChapterClick(chapter.id, chapter.title)}
                    className="w-full flex items-center justify-between p-4 sm:p-5 text-left transition-colors hover:bg-slate-50/70"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      {/* Chapter index badge */}
                      <div className={`w-9 h-9 rounded-xl flex items-center justify-center text-xs font-black shrink-0 ${
                        isOpen 
                          ? 'bg-blue-600 text-white shadow-xs' 
                          : isChapterMastered
                            ? 'bg-emerald-600 text-white shadow-xs'
                            : 'bg-slate-100 text-slate-700'
                      }`}>
                        {String(chIdx + 1).padStart(2, '0')}
                      </div>

                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2 mb-1">
                          <h3 className="font-bold text-slate-900 text-base sm:text-lg leading-snug">
                            {chapter.title}
                          </h3>
                        </div>

                        {/* Badges row */}
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className={`text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md border ${weightage.color}`}>
                            {weightage.tag} • {weightage.marks}
                          </span>
                          <span className="text-[10px] font-bold text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded-md">
                            {weightage.probability}
                          </span>
                          {chapter.syllabusTag === 'ADV_ONLY' && (
                            <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md bg-purple-100 text-purple-800 border border-purple-200">
                              IIT Adv Exclusive
                            </span>
                          )}
                          {chapter.syllabusTag === 'NTA_SYNCED' && (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200">
                              NTA 2026
                            </span>
                          )}
                          {chapter.syllabusTag === 'NMC_SYNCED' && (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200">
                              NMC 2026
                            </span>
                          )}
                          {chapter.classSource && (
                            <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-100">
                              {chapter.classSource}
                            </span>
                          )}

                          {totalInChapter > 0 && (
                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md border flex items-center gap-1 ${
                              isChapterMastered
                                ? 'bg-emerald-100 text-emerald-800 border-emerald-300 font-extrabold'
                                : completedInChapter > 0
                                  ? 'bg-blue-50 text-blue-700 border-blue-200 font-bold'
                                  : 'bg-slate-100 text-slate-500 border-slate-200'
                            }`}>
                              <CheckCircle2 className={`w-3 h-3 ${isChapterMastered ? 'text-emerald-600' : completedInChapter > 0 ? 'text-blue-600' : 'text-slate-400'}`} />
                              {completedInChapter}/{totalInChapter} Done ({chapterProgressPct}%)
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0 ml-3">
                      <span className="hidden sm:inline-block text-xs font-bold text-blue-600 bg-blue-50 px-2.5 py-1 rounded-lg">
                        {isOpen ? 'Close' : 'View Topics'}
                      </span>
                      <div className={`w-7 h-7 rounded-lg flex items-center justify-center transition-colors ${
                        isOpen ? 'bg-blue-50 text-blue-600' : 'text-slate-400'
                      }`}>
                        {isOpen ? <ChevronDown className="w-5 h-5" /> : <ChevronRight className="w-5 h-5" />}
                      </div>
                    </div>
                  </button>

                  {/* Slim progress bar for chapter */}
                  {totalInChapter > 0 && completedInChapter > 0 && (
                    <div className="w-full bg-slate-100 h-1">
                      <div 
                        className={`h-full transition-all duration-300 ${isChapterMastered ? 'bg-emerald-500' : 'bg-blue-600'}`}
                        style={{ width: `${chapterProgressPct}%` }}
                      />
                    </div>
                  )}

                  {/* Expanded Topics List */}
                  {isOpen && (
                    <div className="p-4 sm:p-6 bg-slate-50/70 border-t border-slate-100 space-y-2.5 animate-in slide-in-from-top-1 duration-150">
                      <div className="flex items-center justify-between text-xs font-bold text-slate-500 uppercase tracking-wider mb-1 px-1">
                        <span>Topics in this Chapter ({topics.length})</span>
                        <span className="text-blue-600 font-semibold normal-case">
                          ⚡ Click checkmark to mark completed • Click lesson to study
                        </span>
                      </div>

                      {topics.map((topic, tIdx) => {
                        const isLocked = !isPremium && tIdx >= 2;
                        const isSureShot = tIdx === 0 || tIdx === 1;
                        const isDone = !isLocked && completedTopics.includes(topic.id);
                        const durMeta = topicDurations[topic.id];
                        const resolvedSecs = durMeta?.durationSeconds ?? topic.durationSeconds ?? null;
                        const formattedDuration = formatTopicDuration(resolvedSecs, durMeta?.source);

                        return (
                          <div
                            key={topic.id}
                            onClick={() => {
                              if (isLocked) {
                                setPaywallOpen(true);
                              } else {
                                navigate('/learn/topic/' + topic.id, { 
                                  state: { 
                                    topicTitle: topic.title, 
                                    chapterTitle: chapter.title,
                                    subjectName: activeSubjectObj?.name || '',
                                    classLevel: examGoal,
                                    chapterId: chapter.id,
                                    allTopics: chapter.topics 
                                  } 
                                });
                              }
                            }}
                            className={`flex items-center justify-between p-3.5 rounded-xl border transition-all cursor-pointer group ${
                              isLocked
                                ? 'bg-slate-100/70 border-slate-200 opacity-75 hover:bg-slate-100'
                                : isDone
                                  ? 'bg-emerald-50/50 border-emerald-200 hover:border-emerald-300 hover:shadow-xs'
                                  : 'bg-white border-slate-200 hover:border-blue-400 hover:shadow-sm'
                            }`}
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              {/* Completion Toggle Button */}
                              <button
                                type="button"
                                onClick={(e) => toggleTopicCompletion(topic.id, topic.title, isLocked, e)}
                                title={
                                  isLocked
                                    ? 'Pro Topic - Upgrade to unlock and mark completed'
                                    : isDone
                                      ? 'Mark as Incomplete'
                                      : 'Mark as Completed'
                                }
                                className={`w-7 h-7 rounded-lg flex items-center justify-center transition-all shrink-0 cursor-pointer ${
                                  isLocked
                                    ? 'bg-amber-50 text-amber-600 border border-amber-200 hover:bg-amber-100 hover:border-amber-300'
                                    : isDone
                                      ? 'bg-emerald-500 text-white shadow-xs hover:bg-emerald-600 ring-2 ring-emerald-200'
                                      : 'bg-slate-100 text-slate-400 hover:bg-emerald-50 hover:text-emerald-600 hover:border hover:border-emerald-300'
                                }`}
                              >
                                {isLocked ? (
                                  <Lock className="w-3.5 h-3.5 text-amber-600" />
                                ) : isDone ? (
                                  <CheckCircle2 className="w-4 h-4 fill-emerald-500 text-white" />
                                ) : (
                                  <Circle className="w-4 h-4" />
                                )}
                              </button>

                              <div className="min-w-0">
                                <div className="flex items-center gap-2">
                                  <span className={`font-semibold text-xs sm:text-sm block truncate transition-colors ${
                                    isDone 
                                      ? 'text-emerald-950 font-bold' 
                                      : 'text-slate-800 group-hover:text-blue-600'
                                  }`}>
                                    {topic.title}
                                  </span>
                                  {isDone && (
                                    <span className="text-[10px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 border border-emerald-200">
                                      Done
                                    </span>
                                  )}
                                </div>
                                <div className="flex flex-wrap items-center gap-1.5 mt-1">
                                  {isSureShot && (
                                    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-700 bg-amber-50 border border-amber-200 px-1.5 py-0.5 rounded-md">
                                      <Star className="w-2.5 h-2.5 fill-amber-400 text-amber-500" /> 
                                      Sure-Shot Concept
                                    </span>
                                  )}
                                  {formattedDuration && (
                                    <span
                                      className={`inline-flex items-center gap-1 text-[10px] font-semibold px-1.5 py-0.5 rounded-md border ${
                                        durMeta?.source === 'NOTES_READ'
                                          ? 'text-slate-600 bg-slate-100 border-[#DCE5EC]'
                                          : 'text-[#16325C] bg-[#EAF1F6] border-[#C9DAE6]'
                                      }`}
                                      title={
                                        durMeta?.source === 'NOTES_READ'
                                          ? 'Estimated reading time'
                                          : 'Exact video/lesson duration'
                                      }
                                    >
                                      <Clock className="w-2.5 h-2.5 text-[#4A7B9D]" />
                                      {formattedDuration}
                                    </span>
                                  )}
                                  <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#16325C] bg-[#EAF1F6] border border-[#C9DAE6] px-1.5 py-0.5 rounded-md">
                                    <Sparkles className="w-2.5 h-2.5 text-[#4A7B9D]" />
                                    AI Notes
                                  </span>
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center gap-2 shrink-0 ml-3">
                              {isLocked ? (
                                <span className="text-[11px] font-extrabold text-amber-800 bg-amber-100 border border-amber-200 px-2.5 py-1 rounded-lg flex items-center gap-1">
                                  <Lock className="w-3 h-3 text-amber-600" /> Pro
                                </span>
                              ) : (
                                <span className={`inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-lg transition-all shadow-2xs ${
                                  isDone
                                    ? 'text-emerald-700 bg-emerald-100/70 hover:bg-emerald-200 border border-emerald-200'
                                    : 'text-[#16325C] bg-[#EAF1F6] group-hover:bg-[#16325C] group-hover:text-white border border-[#C9DAE6]'
                                }`}>
                                  <PlayCircle className="w-3.5 h-3.5" />
                                  <span>{isDone ? 'Review Lesson' : 'Study Lesson'}</span>
                                </span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

      </div>

      {/* Formula Cheat Sheet Modal */}
      <FormulaCheatSheetModal
        isOpen={formulaModalOpen}
        onClose={() => setFormulaModalOpen(false)}
        examGoal={examGoal}
        activeSubjectId={activeSubject}
      />

      {/* NCERT Line-Trap Interactive Drill Modal */}
      <NcertTrapModal
        isOpen={trapModalOpen}
        onClose={() => setTrapModalOpen(false)}
        examGoal={examGoal}
        subjectLabel={activeSubjectObj?.name || activeSubject}
      />
    </div>
  );
}
export default SyllabusPage;
