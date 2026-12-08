import { useState, useEffect, useMemo } from 'react';
import { api } from '@/lib/api';
import {
  Award,
  ExternalLink,
  Briefcase,
  GraduationCap,
  ShieldCheck,
  Copy,
  Check,
  Code2,
  Globe,
  Calendar,
  ArrowRight,
  Share2,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { getApiErrorMessage } from '@/utils/apiError';
import { CardsGridSkeleton } from '@/components/ui/PageSkeletons';

interface CertificateItem {
  id: string;
  certificateType?: 'COURSE_COMPLETION' | 'VIRTUAL_INTERNSHIP';
  issuedAt: string;
  projectTitle?: string | null;
  projectRepoUrl?: string | null;
  projectDeployUrl?: string | null;
  course: {
    id: string;
    title: string;
  };
}

type FilterTab = 'ALL' | 'VIRTUAL_INTERNSHIP' | 'COURSE_COMPLETION';

function MiniGoldSeal({ isInternship }: { isInternship: boolean }) {
  return (
    <svg viewBox="0 0 64 64" className="w-11 h-11 shrink-0 drop-shadow-sm" aria-hidden="true">
      <defs>
        <radialGradient id="miniGold" cx="35%" cy="30%" r="75%">
          <stop offset="0%" stopColor="#F8E7A6" />
          <stop offset="50%" stopColor="#D4AF37" />
          <stop offset="100%" stopColor="#9A721E" />
        </radialGradient>
      </defs>
      <polygon
        fill="url(#miniGold)"
        points={Array.from({ length: 24 }, (_, i) => {
          const angle = (i * 15 * Math.PI) / 180;
          const r = i % 2 === 0 ? 28 : 24.5;
          return `${(32 + r * Math.cos(angle)).toFixed(2)},${(32 + r * Math.sin(angle)).toFixed(2)}`;
        }).join(' ')}
      />
      <circle cx="32" cy="32" r="19" fill={isInternship ? '#0F3D3E' : '#142D55'} stroke="#F8E7A6" strokeWidth="1.2" />
      <text
        x="32"
        y="30"
        textAnchor="middle"
        fill="#F8E7A6"
        fontSize="6.5"
        fontWeight="800"
        letterSpacing="0.8"
        fontFamily="Inter, sans-serif"
      >
        PREPLENS
      </text>
      <text
        x="32"
        y="38.5"
        textAnchor="middle"
        fill="#FFFFFF"
        fontSize="5.5"
        fontWeight="700"
        letterSpacing="0.6"
        fontFamily="Inter, sans-serif"
      >
        VERIFIED
      </text>
    </svg>
  );
}

export function CertificatesPage() {
  const [certificates, setCertificates] = useState<CertificateItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [activeFilter, setActiveFilter] = useState<FilterTab>('ALL');

  useEffect(() => {
    api
      .get('/certificates')
      .then((res) => {
        setCertificates(Array.isArray(res.data) ? res.data : []);
      })
      .catch((err) => {
        toast.error(getApiErrorMessage(err, 'Failed to load certificates'));
      })
      .finally(() => setLoading(false));
  }, []);

  const stats = useMemo(() => {
    const internshipCount = certificates.filter((c) => c.certificateType === 'VIRTUAL_INTERNSHIP').length;
    const courseCount = certificates.length - internshipCount;
    return { total: certificates.length, internshipCount, courseCount };
  }, [certificates]);

  const filteredCertificates = useMemo(() => {
    if (activeFilter === 'ALL') return certificates;
    if (activeFilter === 'VIRTUAL_INTERNSHIP') {
      return certificates.filter((c) => c.certificateType === 'VIRTUAL_INTERNSHIP');
    }
    return certificates.filter((c) => c.certificateType !== 'VIRTUAL_INTERNSHIP');
  }, [certificates, activeFilter]);

  const handleCopyVerifyLink = async (id: string) => {
    const verifyUrl = `${window.location.origin}/verify/${id}`;
    try {
      await navigator.clipboard.writeText(verifyUrl);
      setCopiedId(id);
      toast.success('Public verification URL copied!');
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      toast.info(`Verification URL: ${verifyUrl}`);
    }
  };

  const buildLinkedInAddUrl = (cert: CertificateItem) => {
    const isInternship = cert.certificateType === 'VIRTUAL_INTERNSHIP';
    const issued = new Date(cert.issuedAt);
    const certName = `${isInternship ? 'Virtual Internship' : 'Master Track'}: ${cert.course?.title || 'PrepLens Engineering'}`;
    const verifyUrl = `${window.location.origin}/verify/${cert.id}`;
    const params = new URLSearchParams({
      startTask: 'CERTIFICATION_NAME',
      name: certName,
      organizationName: 'PrepLens',
      issueYear: String(issued.getFullYear()),
      issueMonth: String(issued.getMonth() + 1),
      certId: cert.id,
      certUrl: verifyUrl,
    });
    return `https://www.linkedin.com/profile/add?${params.toString()}`;
  };

  if (loading) return <CardsGridSkeleton count={2} columns={2} />;

  return (
    <div className="w-full space-y-6">
      {/* Executive Header */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-2xs flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-2xl bg-[#142D55] border border-[#C59B38]/60 flex items-center justify-center shrink-0 shadow-xs">
            <Award className="h-6 w-6 text-[#F5DC8B]" />
          </div>
          <div>
            <p className="text-[10px] font-extrabold uppercase tracking-[0.24em] text-[#9A721E]">
              PrepLens Credential Registry
            </p>
            <h1 className="text-2xl sm:text-[28px] font-bold text-[#142D55] tracking-tight mt-0.5">
              My Verified Credentials
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              Official Course Completion &amp; Virtual Internship certificates backed by admin-audited code and QR verification.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="px-3.5 py-2 rounded-xl bg-[#F8F9FB] border border-slate-200 text-center min-w-[78px]">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Earned</p>
            <p className="text-base font-extrabold text-[#142D55]">{stats.total}</p>
          </div>
          <div className="px-3.5 py-2 rounded-xl bg-emerald-50/70 border border-emerald-200/80 text-center min-w-[92px]">
            <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-700/80">Internships</p>
            <p className="text-base font-extrabold text-emerald-800">{stats.internshipCount}</p>
          </div>
          <Link
            to="/courses"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#142D55] hover:bg-[#1C3C6E] text-white text-xs font-bold transition-colors shadow-2xs"
          >
            Explore Tracks <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {/* Filter Bar when certificates exist */}
      {certificates.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex p-1 rounded-xl bg-white border border-slate-200 shadow-2xs">
            {(
              [
                { id: 'ALL', label: `All (${stats.total})` },
                { id: 'VIRTUAL_INTERNSHIP', label: `Virtual Internships (${stats.internshipCount})` },
                { id: 'COURSE_COMPLETION', label: `Course Completions (${stats.courseCount})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveFilter(tab.id)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  activeFilter === tab.id
                    ? 'bg-[#142D55] text-white shadow-2xs'
                    : 'text-slate-600 hover:text-[#142D55]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <p className="text-xs text-slate-500 inline-flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            Every credential has a unique <code className="font-mono text-[11px] text-slate-700">/verify/:id</code> link for recruiters
          </p>
        </div>
      )}

      {certificates.length === 0 ? (
        <div className="text-center py-20 border border-dashed rounded-2xl border-slate-300 bg-white/80">
          <Award className="h-14 w-14 mx-auto text-slate-300 mb-4" />
          <p className="text-[#142D55] font-bold text-lg">You haven&apos;t earned any credentials yet.</p>
          <p className="text-sm text-slate-500 mt-1.5 max-w-md mx-auto">
            Complete a Developer Academy track, pass its Practice Sets, and get your GitHub + Live Deployment Capstone approved by Admin to unlock dual certificates.
          </p>
          <Link
            to="/courses"
            className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#142D55] hover:bg-[#1C3C6E] text-white text-sm font-bold transition-colors"
          >
            Explore Developer Tracks <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filteredCertificates.map((cert) => {
            const isInternship = cert.certificateType === 'VIRTUAL_INTERNSHIP';
            const shortSerial = `${isInternship ? 'PL-INT' : 'PL-DEV'}-${String(cert.id || '')
              .replace(/-/g, '')
              .slice(0, 8)
              .toUpperCase()}`;
            const formattedDate = new Date(cert.issuedAt).toLocaleDateString('en-IN', {
              day: 'numeric',
              month: 'long',
              year: 'numeric',
            });

            return (
              <div
                key={cert.id}
                className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs hover:shadow-lg transition-all duration-200 flex flex-col"
              >
                {/* Diplomatic Top Credential Banner */}
                <div
                  className={`relative p-5 sm:p-6 overflow-hidden ${
                    isInternship
                      ? 'bg-gradient-to-br from-[#0F3D3E] via-[#132E4A] to-[#142D55]'
                      : 'bg-gradient-to-br from-[#142D55] via-[#173665] to-[#0F213E]'
                  }`}
                >
                  {/* Gold Foil Inner Hairline */}
                  <div className="pointer-events-none absolute inset-2.5 rounded-xl border border-[#C59B38]/35" />

                  <div className="relative z-10 flex items-start justify-between gap-3">
                    <div className="space-y-2.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-[0.14em] border ${
                            isInternship
                              ? 'bg-emerald-400/15 text-emerald-200 border-emerald-300/35'
                              : 'bg-amber-300/15 text-[#F8E7A6] border-[#C59B38]/45'
                          }`}
                        >
                          {isInternship ? <Briefcase className="h-3 w-3" /> : <GraduationCap className="h-3 w-3" />}
                          {isInternship ? 'Virtual Internship' : 'Course Completion'}
                        </span>
                        <span className="font-mono text-[10px] text-white/70 tracking-wider">
                          {shortSerial}
                        </span>
                      </div>

                      <h3 className="font-serif font-bold text-white text-lg sm:text-xl leading-snug">
                        {cert.course?.title}
                      </h3>
                    </div>

                    <MiniGoldSeal isInternship={isInternship} />
                  </div>
                </div>

                {/* Structured Body */}
                <div className="p-5 sm:p-6 flex-1 flex flex-col gap-4">
                  {/* Verified Capstone Details */}
                  {cert.projectTitle ? (
                    <div className="rounded-xl bg-[#FAFBFD] border border-slate-200/80 p-3.5 space-y-2.5">
                      <div>
                        <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-slate-400">
                          Admin-Audited Capstone
                        </p>
                        <p className="text-xs sm:text-[13px] font-semibold text-[#142D55] mt-0.5 leading-snug">
                          {cert.projectTitle}
                        </p>
                      </div>

                      {(cert.projectRepoUrl || cert.projectDeployUrl) && (
                        <div className="flex flex-wrap items-center gap-2 pt-0.5">
                          {cert.projectRepoUrl && (
                            <a
                              href={cert.projectRepoUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:border-[#142D55]/40 text-[11px] font-semibold text-[#142D55] transition-colors"
                            >
                              <Code2 className="w-3 h-3" />
                              GitHub Repo
                              <ExternalLink className="w-2.5 h-2.5 opacity-60" />
                            </a>
                          )}
                          {cert.projectDeployUrl && (
                            <a
                              href={cert.projectDeployUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 hover:border-emerald-400 text-[11px] font-semibold text-emerald-800 transition-colors"
                            >
                              <Globe className="w-3 h-3" />
                              Live Demo
                              <ExternalLink className="w-2.5 h-2.5 opacity-60" />
                            </a>
                          )}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="rounded-xl bg-[#FAFBFD] border border-slate-200/80 p-3.5">
                      <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-slate-400">
                        Credential Scope
                      </p>
                      <p className="text-xs text-slate-600 mt-1">
                        Verified completion of all curriculum units, practice evaluations, and track deliverables.
                      </p>
                    </div>
                  )}

                  {/* Metadata Strip */}
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 pt-1">
                    <span className="inline-flex items-center gap-1.5 font-medium">
                      <Calendar className="w-3.5 h-3.5 text-slate-400" />
                      Issued {formattedDate}
                    </span>

                    <Link
                      to={`/verify/${cert.id}`}
                      target="_blank"
                      className="inline-flex items-center gap-1 text-emerald-700 hover:text-emerald-800 font-semibold hover:underline"
                    >
                      <ShieldCheck className="w-3.5 h-3.5" />
                      QR Verified
                      <ExternalLink className="w-3 h-3 opacity-70" />
                    </Link>
                  </div>

                  {/* Primary & Secondary Actions */}
                  <div className="mt-auto pt-2 border-t border-slate-100 flex flex-wrap items-center gap-2">
                    <Link
                      to={`/certificate/${cert.id}`}
                      className="flex-1 min-h-[44px] min-w-0 sm:min-w-[170px] inline-flex items-center justify-center gap-2 bg-[#142D55] hover:bg-[#1C3C6E] text-white py-2.5 px-4 rounded-xl font-bold text-xs transition-colors shadow-2xs"
                    >
                      <Award className="h-3.5 w-3.5 text-[#F5DC8B]" />
                      View Official Certificate &amp; PDF
                    </Link>

                    <a
                      href={buildLinkedInAddUrl(cert)}
                      target="_blank"
                      rel="noreferrer"
                      title="Add this credential to your LinkedIn Licenses & Certifications"
                      className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl bg-[#F4F7FA] hover:bg-[#EAF1F6] border border-slate-200 text-[#142D55] text-xs font-bold transition-colors"
                    >
                      <Share2 className="h-3.5 w-3.5" />
                      LinkedIn
                    </a>

                    <button
                      type="button"
                      onClick={() => handleCopyVerifyLink(cert.id)}
                      className="inline-flex items-center justify-center p-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors cursor-pointer"
                      title="Copy public verification link"
                    >
                      {copiedId === cert.id ? (
                        <Check className="h-4 w-4 text-emerald-600" />
                      ) : (
                        <Copy className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
