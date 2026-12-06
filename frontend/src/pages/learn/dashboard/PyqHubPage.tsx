import React, { useState, useMemo, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { 
  FileText, Search, Lock, 
  Crown, Filter, CheckCircle2, Printer, BookOpen, 
  ChevronRight, GraduationCap, Loader2, Download, Sparkles, ArrowRight
} from 'lucide-react';
import type { PyqPaper } from '../../../components/learn/PyqPaperViewerModal';
import { PyqPaperViewerModal } from '../../../components/learn/PyqPaperViewerModal';
import { usePremium } from '../../../hooks/usePremium';
import { PaywallModal } from '../../../components/learn/PaywallModal';
import { getSubjectsForClass } from '../../../data/curriculumData';
import { normalizeTargetClass } from '../../../lib/dailyQuestionService';
import { learnApi, getLearnAuthToken } from '../../../lib/learn-api';

function formatPaperDuration(mins: number): string {
  if (!mins || mins <= 0) return '3 Hrs';
  if (mins < 60) return `${mins} Mins`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m === 0 ? `${h} ${h === 1 ? 'Hr' : 'Hrs'}` : `${h}h ${m}m`;
}

function getPaperPatternBullet(paper: PyqPaper): string {
  if (paper.targetClass === 'JEE Mains' || paper.paperType === 'JEE_SHIFT') {
    return paper.totalQuestions >= 75
      ? 'PCM 75 Qs: 60 Sec A (SCQ) + 15 Sec B (Numerical)'
      : 'Sec A (20 SCQ) + Sec B (5 Compulsory Numericals)';
  }
  if (paper.targetClass === 'NEET UG' || paper.paperType === 'NEET_PAPER') {
    return paper.totalQuestions >= 180
      ? 'Full 180 Qs: Phy, Chem, Bot & Zoo (+4 / -1)'
      : '45 Compulsory MCQs: Statements, Match & AR';
  }
  if (paper.targetClass === 'JEE Advanced' || paper.paperType === 'JEE_ADV_PAPER') {
    return 'IIT Format: SCQ, MSQ Partial (+4/-2), Num & Matrix';
  }
  if (paper.paperType === 'COMPETITIVE_SAMPLE') {
    return 'Full Official Pattern Sample Paper with Solutions';
  }
  return 'Sections A (MCQ) to E (Case Studies)';
}

export function PyqHubPage() {
  const [searchParams] = useSearchParams();
  const targetPaperId = searchParams.get('paperId');
  const targetTrackParam = searchParams.get('track');
  const isAuthenticated = !!getLearnAuthToken();

  // Only lock enrolled track for signed-in students; guests can browse and switch all tracks freely
  const enrolledClass = useMemo<string | null>(() => {
    if (!isAuthenticated) return null;
    const rawName = (localStorage.getItem('learn_user_name') || '').toLowerCase();
    const rawGoal = localStorage.getItem('learn_exam_goal');

    // Dedicated mapping for student Anmol Vishwakarma
    if (rawName.includes('anmol')) {
      if (localStorage.getItem('learn_exam_goal') !== 'Class 9') {
        localStorage.setItem('learn_exam_goal', 'Class 9');
      }
      return 'Class 9';
    }

    if (rawGoal) {
      return normalizeTargetClass(rawGoal);
    }

    return null;
  }, [isAuthenticated]);

  const [selectedClass, setSelectedClass] = useState<string>(() => {
    if (isAuthenticated) {
      const rawName = (localStorage.getItem('learn_user_name') || '').toLowerCase();
      const rawGoal = localStorage.getItem('learn_exam_goal');
      if (rawName.includes('anmol')) return 'Class 9';
      if (rawGoal) return normalizeTargetClass(rawGoal);
    }
    if (targetTrackParam) {
      return targetTrackParam === 'ALL' ? 'ALL' : normalizeTargetClass(targetTrackParam);
    }
    const rawGoal = localStorage.getItem('learn_exam_goal');
    if (rawGoal) return normalizeTargetClass(rawGoal);
    return 'ALL';
  });

  // Ensure enrolled class is strictly locked for enrolled student, or honor URL ?track= for guests
  useEffect(() => {
    if (enrolledClass) {
      setSelectedClass(enrolledClass);
    } else if (targetTrackParam) {
      setSelectedClass(targetTrackParam === 'ALL' ? 'ALL' : normalizeTargetClass(targetTrackParam));
      setSelectedSubject('ALL');
      setSelectedYear('ALL');
      setSelectedType('ALL');
    }
  }, [enrolledClass, targetTrackParam]);

  const [selectedSubject, setSelectedSubject] = useState<string>('ALL');
  const [selectedType, setSelectedType] = useState<string>('ALL');
  const [selectedYear, setSelectedYear] = useState<string>('ALL');
  const [selectedAccess, setSelectedAccess] = useState<'ALL' | 'FREE' | 'PRO'>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [visibleCount, setVisibleCount] = useState<number>(18);

  const [activePaper, setActivePaper] = useState<PyqPaper | null>(null);
  const [isViewerOpen, setIsViewerOpen] = useState<boolean>(false);
  const [paywallOpen, setPaywallOpen] = useState<boolean>(false);

  const { isPremium } = usePremium();
  const [backendPapers, setBackendPapers] = useState<PyqPaper[]>([]);
  const [localPapers, setLocalPapers] = useState<PyqPaper[]>([]);
  const [loadingPapers, setLoadingPapers] = useState<boolean>(false);

  // Fetch all live papers uploaded by Admin from backend
  useEffect(() => {
    let isMounted = true;
    setLoadingPapers(true);
    learnApi.get('/pyq')
      .then(res => {
        if (!isMounted) return;
        const apiPapers: PyqPaper[] = (res.data || []).map((p: any) => ({
          id: p.id,
          title: p.title,
          targetClass: p.targetClass,
          subject: p.subject,
          year: p.year,
          paperType: p.paperType || 'BOARD_EXAM',
          paperCode: p.paperCode || '',
          totalMarks: p.totalMarks || 80,
          durationMins: p.durationMins || 180,
          difficulty: p.difficulty || 'MODERATE',
          isFree: p.free !== false,
          totalQuestions: p.totalQuestions || 0,
          generalInstructions: p.generalInstructions
            ? (typeof p.generalInstructions === 'string' ? JSON.parse(p.generalInstructions) : p.generalInstructions)
            : [],
          questions: [],
          pdfUrl: p.pdfUrl || undefined,
          solutionPdfUrl: p.solutionPdfUrl || undefined
        }));
        setBackendPapers(apiPapers);
      })
      .catch(err => {
        console.warn('Failed to load live PYQ papers from backend, falling back to local vault data:', err);
      })
      .finally(() => {
        if (isMounted) setLoadingPapers(false);
      });

    return () => { isMounted = false; };
  }, []);

  // Lazy-load class-specific PYQ vault chunks so bundle stays fast per class
  useEffect(() => {
    let active = true;
    const effectiveClass = enrolledClass || selectedClass;

    const loadClassVault = async () => {
      try {
        let loaded: PyqPaper[] = [];
        if (effectiveClass === 'Class 9') {
          const m = await import('../../../data/pyqs/class9_pyq');
          loaded = m.CLASS_9_PYQ_PAPERS;
        } else if (effectiveClass === 'Class 10') {
          const m = await import('../../../data/pyqs/class10_pyq');
          loaded = m.CLASS_10_PYQ_PAPERS;
        } else if (effectiveClass === 'Class 11') {
          const m = await import('../../../data/pyqs/class11_pyq');
          loaded = m.CLASS_11_PYQ_PAPERS;
        } else if (effectiveClass === 'JEE Mains') {
          const [mJee, m12] = await Promise.all([
            import('../../../data/pyqs/jee_main_pyq'),
            import('../../../data/pyqs/class12_pyq'),
          ]);
          loaded = [
            ...mJee.JEE_MAINS_PYQ_PAPERS,
            ...m12.CLASS_12_PYQ_PAPERS.filter(p =>
              ['Physics', 'Chemistry', 'Mathematics'].includes(p.subject)
            ),
          ];
        } else if (effectiveClass === 'NEET UG') {
          const [mNeet, m12] = await Promise.all([
            import('../../../data/pyqs/neet_pyq'),
            import('../../../data/pyqs/class12_pyq'),
          ]);
          loaded = [
            ...mNeet.NEET_UG_PYQ_PAPERS,
            ...m12.CLASS_12_PYQ_PAPERS.filter(p =>
              ['Biology', 'Physics', 'Chemistry'].includes(p.subject)
            ),
          ];
        } else if (effectiveClass === 'JEE Advanced') {
          const [mAdv, mJee, m12] = await Promise.all([
            import('../../../data/pyqs/jee_advanced_pyq'),
            import('../../../data/pyqs/jee_main_pyq'),
            import('../../../data/pyqs/class12_pyq'),
          ]);
          loaded = [
            ...mAdv.JEE_ADVANCED_PYQ_PAPERS,
            ...mJee.JEE_MAINS_PYQ_PAPERS.slice(0, 6),
            ...m12.CLASS_12_PYQ_PAPERS.filter(p =>
              ['Physics', 'Chemistry', 'Mathematics'].includes(p.subject)
            ),
          ];
        } else if (effectiveClass === 'Class 12') {
          const m = await import('../../../data/pyqs/class12_pyq');
          loaded = m.CLASS_12_PYQ_PAPERS;
        } else {
          const [m10, m9, m11, m12] = await Promise.all([
            import('../../../data/pyqs/class10_pyq'),
            import('../../../data/pyqs/class9_pyq'),
            import('../../../data/pyqs/class11_pyq'),
            import('../../../data/pyqs/class12_pyq'),
          ]);
          loaded = [
            ...m10.CLASS_10_PYQ_PAPERS,
            ...m9.CLASS_9_PYQ_PAPERS,
            ...m11.CLASS_11_PYQ_PAPERS,
            ...m12.CLASS_12_PYQ_PAPERS,
          ];
        }
        if (active) setLocalPapers(loaded);
      } catch (err) {
        console.warn('Failed to load local PYQ vault chunk:', err);
      }
    };

    loadClassVault();
    return () => { active = false; };
  }, [enrolledClass, selectedClass]);

  // Combine live backend papers with curated local papers
  const allPapers = useMemo(() => {
    const existingTitles = new Set(backendPapers.map(p => p.title.toLowerCase().trim()));
    const remainingLocal = localPapers.filter(p => !existingTitles.has(p.title.toLowerCase().trim()));
    return [...backendPapers, ...remainingLocal];
  }, [backendPapers, localPapers]);

  // Paper count per class for guest track switcher
  const classPaperCounts = useMemo(() => {
    const counts: Record<string, number> = {
      ALL: allPapers.length,
      'Class 9': 0,
      'Class 10': 0,
      'Class 11': 0,
      'Class 12': 0,
      'JEE Mains': 0,
      'NEET UG': 0,
      'JEE Advanced': 0,
    };
    allPapers.forEach(p => {
      const cls = p.targetClass || 'Class 10';
      if (counts[cls] !== undefined) counts[cls]++;
    });
    return counts;
  }, [allPapers]);

  const effectiveClass = enrolledClass || selectedClass;

  const matchesPaperScope = useMemo(() => {
    return (paper: PyqPaper, { includeYear, includeAccess }: { includeYear: boolean; includeAccess: boolean }) => {
      // 1. Class Filter - Strictly keep each competitive track clean with its own official papers
      if (effectiveClass !== 'ALL') {
        const paperClass = paper.targetClass || 'Class 10';
        const isCompetitiveGoal =
          effectiveClass === 'JEE Mains' ||
          effectiveClass === 'JEE Advanced' ||
          effectiveClass === 'NEET UG';
        if (isCompetitiveGoal) {
          if (selectedType === 'BOARD_EXAM') {
            if (paperClass !== 'Class 12' && paperClass !== 'Class 11') return false;
          } else if (paperClass !== effectiveClass) {
            return false;
          }
        } else if (paperClass !== effectiveClass) {
          return false;
        }
      }

      // 2. Subject Filter (includes Botany/Zoology -> Biology mapping for NCERT Ref)
      if (selectedSubject !== 'ALL') {
        const sSub = selectedSubject.toLowerCase();
        const pSub = (paper.subject || '').toLowerCase();
        const isCombinedPcm = pSub.includes('pcm') && ['physics', 'chemistry', 'mathematics'].includes(sSub);
        const isBiologyAlias = ['botany', 'zoology'].includes(sSub) && pSub.includes('biology');
        if (!isCombinedPcm && !isBiologyAlias && sSub !== pSub && !pSub.includes(sSub) && !sSub.includes(pSub)) {
          return false;
        }
      }

      // 3. Category Filter
      if (selectedType !== 'ALL' && paper.paperType !== selectedType) {
        return false;
      }

      // 4. Year Filter
      if (includeYear && selectedYear !== 'ALL' && paper.year.toString() !== selectedYear) {
        return false;
      }

      // 5. Access Filter (Free vs PRO)
      if (includeAccess) {
        if (selectedAccess === 'FREE' && !paper.isFree) return false;
        if (selectedAccess === 'PRO' && paper.isFree) return false;
      }

      // 6. Search Query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesTitle = (paper.title || '').toLowerCase().includes(q);
        const matchesSubject = (paper.subject || '').toLowerCase().includes(q);
        const matchesCode = (paper.paperCode || '').toLowerCase().includes(q);
        const matchesClass = (paper.targetClass || '').toLowerCase().includes(q);
        const matchesQuestions = (paper.questions || []).some(
          qn => (qn.questionText || '').toLowerCase().includes(q) || (qn.topic || '').toLowerCase().includes(q)
        );
        if (!matchesTitle && !matchesSubject && !matchesCode && !matchesClass && !matchesQuestions) {
          return false;
        }
      }
      return true;
    };
  }, [effectiveClass, selectedSubject, selectedType, selectedYear, selectedAccess, searchQuery]);

  // Scoped papers ignoring year/access for accurate year pills
  const yearSourcePapers = useMemo(
    () => allPapers.filter(p => matchesPaperScope(p, { includeYear: false, includeAccess: false })),
    [allPapers, matchesPaperScope]
  );

  // Dynamic track-scoped papers matching active filters (ignoring Access toggle so stats always align)
  const trackPapers = useMemo(
    () => allPapers.filter(p => matchesPaperScope(p, { includeYear: true, includeAccess: false })),
    [allPapers, matchesPaperScope]
  );

  const archiveYears = useMemo(() => {
    const years = Array.from(
      new Set(
        yearSourcePapers
          .map(p => Number(p.year))
          .filter(y => Number.isFinite(y) && y > 2000)
      )
    ).sort((a, b) => b - a);
    return years;
  }, [yearSourcePapers]);

  const yearRangeLabel = useMemo(() => {
    if (archiveYears.length === 0) return '2022–2024';
    if (archiveYears.length === 1) return `${archiveYears[0]}`;
    const minY = archiveYears[archiveYears.length - 1];
    const maxY = archiveYears[0];
    return `${minY}–${maxY}`;
  }, [archiveYears]);

  const vaultAccessStats = useMemo(() => {
    let freeCount = 0;
    let proCount = 0;
    trackPapers.forEach(p => {
      if (p.isFree) freeCount++;
      else proCount++;
    });
    return { total: trackPapers.length, free: freeCount, pro: proCount };
  }, [trackPapers]);

  // Dynamic subjects based on selected class
  const classSubjects = useMemo(() => {
    if (effectiveClass === 'ALL') {
      return [
        { id: 'ALL', label: 'All Subjects' },
        { id: 'Physics', label: 'Physics' },
        { id: 'Chemistry', label: 'Chemistry' },
        { id: 'Mathematics', label: 'Mathematics' },
        { id: 'Biology', label: 'Biology' },
        { id: 'Science', label: 'Science' },
        { id: 'Social Science', label: 'Social Science' },
        { id: 'English', label: 'English' },
        { id: 'Hindi', label: 'Hindi' },
      ];
    }
    const list = getSubjectsForClass(effectiveClass);
    return [
      { id: 'ALL', label: 'All Subjects' },
      ...list.map(s => ({
        id: s.name,
        label: s.name
      }))
    ];
  }, [effectiveClass]);

  const filteredPapers = useMemo(
    () => allPapers.filter(p => matchesPaperScope(p, { includeYear: true, includeAccess: true })),
    [allPapers, matchesPaperScope]
  );

  // Reset pagination batch whenever filters change
  useEffect(() => {
    setVisibleCount(18);
  }, [selectedClass, selectedSubject, selectedType, selectedYear, selectedAccess, searchQuery]);

  const displayedPapers = useMemo(
    () => filteredPapers.slice(0, visibleCount),
    [filteredPapers, visibleCount]
  );

  const handleOpenPaper = async (paper: PyqPaper): Promise<PyqPaper | null> => {
    if (!paper.isFree && !isPremium) {
      setPaywallOpen(true);
      return null;
    }
    setActivePaper(paper);
    setIsViewerOpen(true);

    // If questions are not yet loaded (e.g. backend paper), fetch full details dynamically
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(paper.id);
    if ((paper.questions || []).length === 0 && paper.id && isUuid) {
      try {
        const res = await learnApi.get(`/pyq/${paper.id}`);
        if (res.data && res.data.questions && res.data.questions.length > 0) {
          const loadedQuestions = (res.data.questions || []).map((q: any) => ({
            id: q.id,
            qNum: q.questionNumber || q.qNum,
            section: q.section || 'A',
            marks: q.marks || 1,
            topic: q.topic || paper.subject,
            questionText: q.questionText || '',
            options: q.optionsJson ? (typeof q.optionsJson === 'string' ? JSON.parse(q.optionsJson) : q.optionsJson) : [],
            correctOption: q.correctOption,
            modelAnswer: q.modelAnswer || '',
            stepMarking: q.stepMarkingJson ? (typeof q.stepMarkingJson === 'string' ? JSON.parse(q.stepMarkingJson) : q.stepMarkingJson) : [],
            examinerTip: q.examinerTip || '',
            commonPitfall: q.commonPitfall || ''
          }));

          const updatedPaper: PyqPaper = {
            ...paper,
            questions: loadedQuestions,
            totalQuestions: loadedQuestions.length || paper.totalQuestions
          };
          setActivePaper(updatedPaper);
          return updatedPaper;
        }
      } catch (err) {
        console.warn('Could not load detailed questions for paper:', err);
      }
    }
    return paper;
  };

  // Auto-open paper if navigated from Locker with ?paperId=...
  useEffect(() => {
    if (targetPaperId && allPapers.length > 0) {
      const match = allPapers.find(p => p.id === targetPaperId);
      if (match) {
        handleOpenPaper(match);
      }
    }
  }, [targetPaperId, allPapers]);

  const handleQuickPrint = async (e: React.MouseEvent, paper: PyqPaper) => {
    e.stopPropagation();
    if (!paper.isFree && !isPremium) {
      setPaywallOpen(true);
      return;
    }
    if ((!paper.questions || paper.questions.length === 0) && paper.pdfUrl) {
      window.open(paper.pdfUrl, '_blank', 'noopener,noreferrer');
      return;
    }
    const loaded = await handleOpenPaper(paper);
    if (loaded) {
      requestAnimationFrame(() => {
        setTimeout(() => window.print(), 250);
      });
    }
  };

  const activeTrack = enrolledClass || selectedClass;
  const isCompetitiveTrack =
    activeTrack === 'JEE Mains' || activeTrack === 'JEE Advanced' || activeTrack === 'NEET UG';
  const searchPlaceholder = isCompetitiveTrack
    ? 'Search by chapter, year, shift, or set code (e.g. electrostatics, organic, 2024)...'
    : 'Search by subject, topic, year, or CBSE set code (e.g. science, quadratic, 2024)...';
  const hasActiveFilters =
    selectedSubject !== 'ALL' ||
    selectedType !== 'ALL' ||
    selectedYear !== 'ALL' ||
    selectedAccess !== 'ALL' ||
    searchQuery.trim().length > 0;
  const firstFreePaper = filteredPapers.find(p => p.isFree) || trackPapers.find(p => p.isFree);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6 font-sans">

      {/* Hero Header (2-Column Balanced PrepLens Brand Theme) */}
      <div className="rounded-2xl bg-white border border-[#DCE5EC] shadow-xs overflow-hidden">
        <div className="h-1.5 w-full bg-gradient-to-r from-[#16325C] via-[#4A7B9D] to-[#8DB4C9]" />
        <div className="p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-8 space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-2 px-3 py-1 rounded-lg text-xs font-bold bg-[#EAF1F6] text-[#16325C] border border-[#C9DAE6]">
                <GraduationCap className="w-3.5 h-3.5 text-[#4A7B9D]" />
                {isCompetitiveTrack
                  ? `${activeTrack} Official PYQ Vault`
                  : `CBSE ${enrolledClass || (selectedClass === 'ALL' ? 'Board' : selectedClass)} Vault`}
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold bg-[#F4F7FA] text-[#4A7B9D] border border-[#DCE5EC]">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                Verified Marking Schemes
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#16325C] leading-tight">
              {isCompetitiveTrack
                ? `${activeTrack} Official Question Papers`
                : enrolledClass
                ? `Original CBSE ${enrolledClass} Question Papers`
                : "Previous Years' Question Papers"} & <span className="text-[#4A7B9D]">Model Solutions</span>
            </h1>

            <p className="text-slate-600 text-sm sm:text-base leading-relaxed max-w-2xl">
              {isCompetitiveTrack
                ? `Practice ${activeTrack} papers and synchronized Class 11–12 PCM/PCB board archives with step-by-step solutions and official marking schemes.`
                : (
                  <>
                    Practice actual CBSE{enrolledClass ? ` ${enrolledClass}` : ''} exam papers with{' '}
                    <strong className="text-[#16325C]">official step-by-step marking schemes</strong>, examiner tips, and common pitfalls so you know where every half-mark is earned.
                  </>
                )}
            </p>

            {/* Quick Uniform Metrics */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
              <div className="bg-[#F4F7FA] border border-[#DCE5EC] rounded-xl p-3">
                <div className="text-lg font-extrabold text-[#16325C]">
                  {activeTrack === 'JEE Mains' ? '75 Qs' : activeTrack === 'NEET UG' ? '180 Qs' : activeTrack === 'JEE Advanced' ? '54 Qs' : '100%'}
                </div>
                <div className="text-xs text-slate-600 font-medium">
                  {activeTrack === 'JEE Mains' ? 'NTA Shift Pattern' : activeTrack === 'NEET UG' ? 'NMC PCB Pattern' : activeTrack === 'JEE Advanced' ? 'IIT Paper 1 & 2' : 'CBSE Step Marking'}
                </div>
              </div>
              <div className="bg-[#F4F7FA] border border-[#DCE5EC] rounded-xl p-3">
                <div className="text-lg font-extrabold text-[#16325C]">{yearRangeLabel}</div>
                <div className="text-xs text-slate-600 font-medium">
                  {isCompetitiveTrack ? 'PYQs + Samples' : 'Synced Archive'}
                </div>
              </div>
              <div className="bg-[#F4F7FA] border border-[#DCE5EC] rounded-xl p-3">
                <div className="text-lg font-extrabold text-[#16325C]">
                  {activeTrack === 'JEE Mains' ? '300 M' : activeTrack === 'NEET UG' ? '720 M' : activeTrack === 'JEE Advanced' ? '180 M' : '80/80'}
                </div>
                <div className="text-xs text-slate-600 font-medium">Standard Format</div>
              </div>
              <div className="bg-[#F4F7FA] border border-[#DCE5EC] rounded-xl p-3">
                <div className="text-lg font-extrabold text-[#4A7B9D]">1-Click</div>
                <div className="text-xs text-slate-600 font-medium">Print &amp; PDF Viewer</div>
              </div>
            </div>
          </div>

          {/* Right Column: Vault Breakdown & Quick Practice Card */}
          <div className="lg:col-span-4">
            <div className="bg-[#F4F7FA] border border-[#DCE5EC] rounded-2xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold uppercase tracking-wider text-[#16325C]">
                  Vault Overview
                </span>
                <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-white border border-[#C9DAE6] text-[#16325C]">
                  {vaultAccessStats.total} Papers
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setSelectedAccess(prev => prev === 'FREE' ? 'ALL' : 'FREE')}
                  className={`text-left rounded-xl p-3 border transition-colors cursor-pointer ${
                    selectedAccess === 'FREE'
                      ? 'bg-[#16325C] border-[#16325C] text-white'
                      : 'bg-white border-[#DCE5EC] hover:border-[#4A7B9D]'
                  }`}
                >
                  <div className={`text-lg font-extrabold ${selectedAccess === 'FREE' ? 'text-white' : 'text-[#16325C]'}`}>
                    {vaultAccessStats.free}
                  </div>
                  <div className={`text-xs font-semibold ${selectedAccess === 'FREE' ? 'text-white/80' : 'text-slate-600'}`}>
                    Free Sample Papers
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedAccess(prev => prev === 'PRO' ? 'ALL' : 'PRO')}
                  className={`text-left rounded-xl p-3 border transition-colors cursor-pointer ${
                    selectedAccess === 'PRO'
                      ? 'bg-[#16325C] border-[#16325C] text-white'
                      : 'bg-white border-[#DCE5EC] hover:border-[#4A7B9D]'
                  }`}
                >
                  <div className={`text-lg font-extrabold ${selectedAccess === 'PRO' ? 'text-white' : 'text-[#4A7B9D]'}`}>
                    {vaultAccessStats.pro}
                  </div>
                  <div className={`text-xs font-semibold ${selectedAccess === 'PRO' ? 'text-white/80' : 'text-slate-600'}`}>
                    PRO Vault Papers
                  </div>
                </button>
              </div>

              <button
                type="button"
                disabled={!firstFreePaper}
                onClick={() => firstFreePaper && handleOpenPaper(firstFreePaper)}
                className="w-full py-2.5 px-4 rounded-xl bg-[#16325C] hover:bg-[#0F2445] disabled:opacity-50 text-white text-xs font-bold flex items-center justify-center gap-2 shadow-2xs transition-colors cursor-pointer"
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>Start Free Practice Paper</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Unified Filter and Search Toolbar */}
      <div className="bg-white rounded-2xl p-4 sm:p-5 border border-[#DCE5EC] shadow-xs space-y-4">

        {/* Track Status / Guest Selector Row */}
        {enrolledClass ? (
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3.5 border-b border-[#DCE5EC]">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold text-slate-500 flex items-center gap-1.5">
                <GraduationCap className="w-4 h-4 text-[#4A7B9D]" /> Enrolled Track:
              </span>
              <span className="inline-flex items-center gap-2 px-3 py-1 bg-[#EAF1F6] border border-[#C9DAE6] text-[#16325C] font-bold text-xs rounded-lg">
                <span className="w-1.5 h-1.5 rounded-full bg-[#16325C]" />
                {isCompetitiveTrack ? `${enrolledClass} (Official Synced)` : `${enrolledClass} (CBSE Curriculum)`}
              </span>
              <span className="text-xs text-slate-500 font-medium hidden sm:inline">
                Showing papers tailored to your track
              </span>
            </div>
            <div className="flex items-center gap-2">
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedSubject('ALL');
                    setSelectedType('ALL');
                    setSelectedYear('ALL');
                    setSelectedAccess('ALL');
                    setSearchQuery('');
                  }}
                  className="text-xs font-semibold text-[#4A7B9D] hover:text-[#16325C] px-2.5 py-1 rounded-lg hover:bg-[#F4F7FA] transition-colors cursor-pointer"
                >
                  Clear filters
                </button>
              )}
              <div className="text-xs font-bold text-[#16325C] bg-[#EAF1F6] border border-[#C9DAE6] px-3 py-1 rounded-lg">
                {filteredPapers.length} Papers Matching
              </div>
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3.5 border-b border-[#DCE5EC]">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs font-bold text-slate-500 mr-1 flex items-center gap-1.5">
                <GraduationCap className="w-4 h-4 text-[#4A7B9D]" /> Track:
              </span>
              {[
                { id: 'ALL', label: 'All Classes' },
                { id: 'Class 9', label: 'Class 9' },
                { id: 'Class 10', label: 'Class 10' },
                { id: 'Class 11', label: 'Class 11' },
                { id: 'Class 12', label: 'Class 12' },
                { id: 'JEE Mains', label: 'JEE Mains' },
                { id: 'NEET UG', label: 'NEET UG' },
                { id: 'JEE Advanced', label: 'JEE Advanced' },
              ].map(cls => (
                <button
                  key={cls.id}
                  type="button"
                  onClick={() => {
                    setSelectedClass(cls.id);
                    setSelectedSubject('ALL');
                    setSelectedYear('ALL');
                    setSelectedType('ALL');
                    setSelectedAccess('ALL');
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer ${
                    selectedClass === cls.id
                      ? 'bg-[#16325C] text-white shadow-2xs'
                      : 'bg-[#F4F7FA] text-slate-600 hover:bg-[#EAF1F6] hover:text-[#16325C]'
                  }`}
                >
                  <span>{cls.label}</span>
                  {(classPaperCounts[cls.id] || 0) > 0 && (
                    <span className={`text-[10px] px-1.5 rounded-full font-bold ${
                      selectedClass === cls.id ? 'bg-white/20 text-white' : 'bg-white text-slate-600 border border-[#DCE5EC]'
                    }`}>
                      {classPaperCounts[cls.id]}
                    </span>
                  )}
                </button>
              ))}
            </div>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={() => {
                  setSelectedSubject('ALL');
                  setSelectedType('ALL');
                  setSelectedYear('ALL');
                  setSelectedAccess('ALL');
                  setSearchQuery('');
                }}
                className="text-xs font-semibold text-[#4A7B9D] hover:text-[#16325C] px-2.5 py-1 rounded-lg hover:bg-[#F4F7FA] transition-colors cursor-pointer shrink-0"
              >
                Clear filters
              </button>
            )}
          </div>
        )}

        {/* Search + Dynamic Year Filter Row */}
        <div className="flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#4A7B9D] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={searchPlaceholder}
              className="w-full pl-10 pr-16 py-2.5 text-sm bg-[#F4F7FA] border border-[#DCE5EC] rounded-xl focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#16325C]/15 focus:border-[#16325C] transition-all placeholder:text-slate-400 text-[#16325C]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-[#4A7B9D] hover:text-[#16325C] cursor-pointer"
              >
                Clear
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0 shrink-0">
            <span className="text-xs font-bold text-slate-500 flex items-center gap-1 mr-1 shrink-0">
              <Filter className="w-3.5 h-3.5 text-[#4A7B9D]" /> Year:
            </span>
            {['ALL', ...archiveYears.map(String)].map(yr => (
              <button
                key={yr}
                type="button"
                onClick={() => setSelectedYear(yr)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                  selectedYear === yr
                    ? 'bg-[#16325C] text-white shadow-2xs'
                    : 'bg-[#F4F7FA] text-slate-600 hover:bg-[#EAF1F6] hover:text-[#16325C]'
                }`}
              >
                {yr === 'ALL' ? 'All Years' : yr}
              </button>
            ))}
          </div>
        </div>

        {/* Subject, Category & Access Filter Row (Unified Navy Theme) */}
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 pt-3 border-t border-[#DCE5EC]">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-bold text-slate-500 mr-1">Subject:</span>
            {classSubjects.map(sub => (
              <button
                key={sub.id}
                type="button"
                onClick={() => setSelectedSubject(sub.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  selectedSubject === sub.id
                    ? 'bg-[#16325C] text-white shadow-2xs'
                    : 'bg-[#F4F7FA] text-slate-600 hover:bg-[#EAF1F6] hover:text-[#16325C]'
                }`}
              >
                {sub.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs font-bold text-slate-500 mr-0.5">Category:</span>
              {(isCompetitiveTrack
                ? [
                    { id: 'ALL', label: 'All Papers' },
                    { id: 'COMPETITIVE_SAMPLE', label: 'Official Samples' },
                    ...(activeTrack === 'JEE Advanced'
                      ? [{ id: 'JEE_ADV_PAPER', label: 'IIT Paper 1 & 2' }]
                      : activeTrack === 'NEET UG'
                      ? [{ id: 'NEET_PAPER', label: 'NEET Papers' }]
                      : [{ id: 'JEE_SHIFT', label: 'Shift Archives' }]),
                    { id: 'BOARD_EXAM', label: 'NCERT / Ref' },
                  ]
                : [
                    { id: 'ALL', label: 'All Papers' },
                    { id: 'BOARD_EXAM', label: 'Board Exams' },
                    { id: 'CBSE_SAMPLE', label: 'Official SQPs' },
                    { id: 'PRE_BOARD', label: 'Pre-Boards' },
                  ]
              ).map(pt => (
                <button
                  key={pt.id}
                  type="button"
                  onClick={() => setSelectedType(pt.id)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                    selectedType === pt.id
                      ? 'bg-[#EAF1F6] text-[#16325C] border border-[#8DB4C9]'
                      : 'text-slate-600 hover:bg-[#F4F7FA] hover:text-[#16325C]'
                  }`}
                >
                  {pt.label}
                </button>
              ))}
            </div>

            {/* Access Filter */}
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-bold text-slate-500">Access:</span>
              <div className="flex items-center gap-1 bg-[#F4F7FA] p-1 rounded-xl border border-[#DCE5EC]">
              {([
                { id: 'ALL', label: 'All' },
                { id: 'FREE', label: 'Free' },
                { id: 'PRO', label: 'PRO' },
              ] as const).map(acc => (
                <button
                  key={acc.id}
                  type="button"
                  onClick={() => setSelectedAccess(acc.id)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                    selectedAccess === acc.id
                      ? 'bg-[#16325C] text-white shadow-2xs'
                      : 'text-slate-600 hover:text-[#16325C]'
                  }`}
                >
                  {acc.label}
                </button>
              ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Papers Grid */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-extrabold text-[#16325C] flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-[#4A7B9D]" />
            <span>Available Question Papers ({filteredPapers.length})</span>
          </h2>
          <span className="text-xs text-slate-500 font-medium">
            Showing {displayedPapers.length} of {filteredPapers.length}{' '}
            {isCompetitiveTrack ? `verified ${activeTrack} papers` : 'verified CBSE papers'}
          </span>
        </div>

        {loadingPapers && allPapers.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 bg-white rounded-2xl border border-[#DCE5EC] gap-3">
            <Loader2 className="w-8 h-8 animate-spin text-[#16325C]" />
            <p className="text-xs font-semibold text-slate-500">Loading verified question papers...</p>
          </div>
        ) : filteredPapers.length === 0 ? (
          <div className="bg-white rounded-2xl p-12 text-center border border-[#DCE5EC] space-y-3">
            <FileText className="w-10 h-10 text-[#8DB4C9] mx-auto" />
            <h3 className="text-base font-bold text-[#16325C]">No question papers match these filters</h3>
            <p className="text-xs sm:text-sm text-slate-500 max-w-sm mx-auto">
              Try clearing your search query or switching your year, subject, or access filters.
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedSubject('ALL');
                setSelectedType('ALL');
                setSelectedYear('ALL');
                setSelectedAccess('ALL');
                setSearchQuery('');
              }}
              className="px-4 py-2 bg-[#16325C] hover:bg-[#0F2445] text-white rounded-xl text-xs font-bold transition-colors cursor-pointer"
            >
              Reset All Filters
            </button>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {displayedPapers.map((paper) => {
                const isLocked = !paper.isFree && !isPremium;
                return (
                  <div
                    key={paper.id}
                    onClick={() => handleOpenPaper(paper)}
                    className={`group bg-white rounded-2xl border transition-all duration-200 overflow-hidden cursor-pointer flex flex-col justify-between ${
                      isLocked
                        ? 'border-[#DCE5EC] hover:border-[#8DB4C9] hover:shadow-md'
                        : 'border-[#C9DAE6] hover:border-[#16325C] hover:shadow-md'
                    }`}
                  >
                    {/* Crisp Unified Top Hairline */}
                    <div className={`h-1 w-full ${isLocked ? 'bg-[#DCE5EC]' : 'bg-[#16325C]'}`} />

                    {/* Card Main Body */}
                    <div className="p-5 space-y-3.5 flex-1">
                      {/* Header Badges */}
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="px-2 py-0.5 rounded-md text-[11px] font-bold bg-[#EAF1F6] text-[#16325C] border border-[#C9DAE6]">
                            {paper.subject}
                          </span>
                          <span className="px-2 py-0.5 rounded-md text-[11px] font-bold bg-[#F4F7FA] text-slate-600 border border-[#DCE5EC]">
                            {paper.year}
                          </span>
                          {paper.paperCode && (
                            <span className="px-2 py-0.5 rounded-md text-[11px] font-medium bg-white text-slate-500 border border-[#DCE5EC]">
                              Set {paper.paperCode}
                            </span>
                          )}
                          {paper.pdfUrl && (
                            <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 inline-flex items-center gap-1">
                              <FileText className="w-3 h-3 text-emerald-600" />
                              PDF
                            </span>
                          )}
                        </div>

                        {/* Free or PRO Badge */}
                        {paper.isFree ? (
                          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-50 text-emerald-700 border border-emerald-200 inline-flex items-center gap-1 shrink-0">
                            <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                            FREE
                          </span>
                        ) : (
                          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-[#EAF1F6] text-[#16325C] border border-[#C9DAE6] inline-flex items-center gap-1 shrink-0">
                            <Crown className="w-3 h-3 text-amber-500" />
                            PRO
                          </span>
                        )}
                      </div>

                      {/* Paper Title */}
                      <h3 className="text-[15px] font-bold text-[#16325C] group-hover:text-[#4A7B9D] transition-colors line-clamp-2 leading-snug">
                        {paper.title}
                      </h3>

                      {/* Exam Specs */}
                      <div className="grid grid-cols-3 gap-2 py-2.5 px-3 bg-[#F4F7FA] rounded-xl text-center border border-[#DCE5EC]">
                        <div>
                          <div className="text-[10px] uppercase tracking-wide font-bold text-slate-400">Marks</div>
                          <div className="text-xs font-extrabold text-[#16325C] mt-0.5">{paper.totalMarks} M</div>
                        </div>
                        <div className="border-x border-[#DCE5EC]">
                          <div className="text-[10px] uppercase tracking-wide font-bold text-slate-400">Duration</div>
                          <div className="text-xs font-extrabold text-[#16325C] mt-0.5">{formatPaperDuration(paper.durationMins)}</div>
                        </div>
                        <div>
                          <div className="text-[10px] uppercase tracking-wide font-bold text-slate-400">Questions</div>
                          <div className="text-xs font-extrabold text-[#16325C] mt-0.5">
                            {paper.totalQuestions > 0 ? `${paper.totalQuestions} Qs` : (paper.pdfUrl ? 'Official PDF' : 'Full Paper')}
                          </div>
                        </div>
                      </div>

                      {/* Concise Pattern & Marking Summary */}
                      <div className="space-y-1 pt-0.5">
                        <div className="flex items-center gap-1.5 text-xs text-slate-700 font-medium">
                          <CheckCircle2 className="w-3.5 h-3.5 text-[#4A7B9D] shrink-0" />
                          <span className="truncate">{getPaperPatternBullet(paper)}</span>
                        </div>
                        <div className="flex items-center gap-1.5 text-xs text-slate-500">
                          <Sparkles className="w-3.5 h-3.5 text-[#4A7B9D] shrink-0" />
                          <span>Step marking scheme &amp; examiner notes included</span>
                        </div>
                      </div>
                    </div>

                    {/* Card Bottom CTA */}
                    <div className="px-5 py-3.5 bg-[#F4F7FA]/70 border-t border-[#DCE5EC] flex items-center justify-between gap-2">
                      {isLocked ? (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setPaywallOpen(true);
                          }}
                          className="w-full py-2 px-3 rounded-xl bg-[#EAF1F6] hover:bg-[#16325C] text-[#16325C] hover:text-white border border-[#C9DAE6] font-bold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer"
                        >
                          <Lock className="w-3.5 h-3.5" />
                          <span>Unlock with PrepLens PRO</span>
                        </button>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleOpenPaper(paper);
                            }}
                            className="flex-1 py-2 px-3 rounded-xl bg-[#16325C] hover:bg-[#0F2445] text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-2xs transition-colors cursor-pointer"
                          >
                            <span>{paper.pdfUrl ? 'View Paper & PDF' : 'View Solutions'}</span>
                            <ChevronRight className="w-3.5 h-3.5" />
                          </button>
                          {paper.pdfUrl && (
                            <a
                              href={paper.pdfUrl}
                              target="_blank"
                              rel="noreferrer"
                              onClick={(e) => e.stopPropagation()}
                              download
                              className="py-2 px-2.5 rounded-xl bg-white hover:bg-[#EAF1F6] text-[#16325C] border border-[#DCE5EC] text-xs font-semibold flex items-center gap-1 transition-colors"
                              title="Download PDF"
                            >
                              <Download className="w-3.5 h-3.5 text-[#4A7B9D]" />
                            </a>
                          )}
                          <button
                            type="button"
                            onClick={(e) => handleQuickPrint(e, paper)}
                            className="py-2 px-2.5 rounded-xl bg-white hover:bg-[#EAF1F6] text-[#16325C] border border-[#DCE5EC] text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer"
                            title="Print / Save PDF"
                          >
                            <Printer className="w-3.5 h-3.5 text-[#4A7B9D]" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Clean Batch Load Controls */}
            {filteredPapers.length > displayedPapers.length && (
              <div className="flex flex-wrap items-center justify-center gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setVisibleCount(prev => prev + 18)}
                  className="px-5 py-2.5 rounded-xl bg-[#16325C] hover:bg-[#0F2445] text-white text-xs font-bold shadow-2xs transition-colors cursor-pointer"
                >
                  Load More Papers ({filteredPapers.length - displayedPapers.length} remaining)
                </button>
                <button
                  type="button"
                  onClick={() => setVisibleCount(filteredPapers.length)}
                  className="px-4 py-2.5 rounded-xl bg-white hover:bg-[#EAF1F6] text-[#16325C] border border-[#C9DAE6] text-xs font-bold transition-colors cursor-pointer"
                >
                  Show All {filteredPapers.length}
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {/* Cohesive Brand Navy Strategy Callout */}
      <div className="bg-[#16325C] border border-[#0F2445] rounded-2xl p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 text-white shadow-xs">
        <div className="space-y-2 max-w-2xl">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-white/10 border border-white/15 text-[11px] font-bold text-[#8DB4C9] uppercase tracking-wider">
            <Sparkles className="w-3.5 h-3.5" />
            {isCompetitiveTrack ? `${activeTrack} High-Yield PYQ Strategy` : 'CBSE 80/20 Board Strategy'}
          </div>
          <h3 className="text-xl sm:text-2xl font-extrabold text-white tracking-tight">
            Why solving past full papers locks in top scores
          </h3>
          <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
            {isCompetitiveTrack
              ? `Practicing full-length official ${activeTrack} papers builds exam stamina, exposes negative-marking traps, and reinforces recurring high-weightage archetypes.`
              : 'Over 75% of CBSE Board questions repeat core problem archetypes with fresh numericals. Mastering step-marking rubrics protects every half-mark.'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            if (firstFreePaper) handleOpenPaper(firstFreePaper);
          }}
          disabled={!firstFreePaper}
          className="shrink-0 px-5 py-3 rounded-xl bg-white hover:bg-[#EAF1F6] text-[#16325C] text-xs sm:text-sm font-extrabold transition-colors shadow-xs flex items-center gap-2 cursor-pointer"
        >
          <BookOpen className="w-4 h-4 text-[#4A7B9D]" />
          <span>{isCompetitiveTrack ? `Solve ${activeTrack} Paper Now` : 'Solve Free Model Paper'}</span>
        </button>
      </div>

      {/* PYQ Paper Viewer Modal */}
      <PyqPaperViewerModal
        paper={activePaper}
        isOpen={isViewerOpen}
        onClose={() => {
          setIsViewerOpen(false);
          setActivePaper(null);
        }}
      />

      {/* Paywall Modal for Locked Papers */}
      <PaywallModal
        isOpen={paywallOpen}
        onClose={() => setPaywallOpen(false)}
        featureName="5-Year PYQ Solution Vault & Marking Schemes"
        featureDescription="Unlock the complete archive of past examination papers with step-by-step examiner scoring keys, top-ranker answer analysis, and unlimited PDF print downloads."
      />

    </div>
  );
}
export default PyqHubPage;
