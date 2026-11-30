import { useState, useEffect } from 'react';
import { api } from '@/lib/api';
import { Award, ExternalLink, Briefcase, GraduationCap, ShieldCheck, Copy, Check } from 'lucide-react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { getApiErrorMessage } from '@/utils/apiError';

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

export function CertificatesPage() {
  const [certificates, setCertificates] = useState<CertificateItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [copiedId, setCopiedId] = useState<string | null>(null);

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

  const handleCopyVerifyLink = async (id: string) => {
    const verifyUrl = `${window.location.origin}/verify/${id}`;
    try {
      await navigator.clipboard.writeText(verifyUrl);
      setCopiedId(id);
      toast.success('Verification URL copied!');
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      toast.info(`Verification URL: ${verifyUrl}`);
    }
  };

  if (loading) return <div className="p-8 text-center text-muted-foreground">Loading your verified certificates...</div>;

  return (
    <div className="p-6 md:p-8 max-w-6xl mx-auto pb-32">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-2xl bg-amber-500/10 border border-amber-500/20">
            <Award className="h-7 w-7 text-amber-500" />
          </div>
          <div>
            <h1 className="text-3xl font-bold text-foreground">My Verified Credentials</h1>
            <p className="text-sm text-muted-foreground mt-0.5">
              Course Completion & Virtual Internship Certificates issued after Admin project verification.
            </p>
          </div>
        </div>
      </div>

      {certificates.length === 0 ? (
        <div className="text-center py-20 border border-dashed rounded-2xl border-border bg-card/50">
          <Award className="h-16 w-16 mx-auto text-muted-foreground/30 mb-4" />
          <p className="text-foreground font-semibold text-lg">You haven't earned any certificates yet.</p>
          <p className="text-sm text-muted-foreground mt-2 max-w-md mx-auto">
            Complete a Developer Academy track, pass its Practice Sets, and get your GitHub + Live Vercel Capstone approved by Admin to unlock both certificates.
          </p>
          <Link
            to="/courses"
            className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-primary-foreground text-sm font-bold"
          >
            Explore Developer Tracks
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {certificates.map((cert) => {
            const isInternship = cert.certificateType === 'VIRTUAL_INTERNSHIP';
            return (
              <div
                key={cert.id}
                className="bg-card border border-border rounded-2xl overflow-hidden shadow-sm flex flex-col group hover:shadow-lg transition-all"
              >
                <div
                  className={`h-44 p-6 relative flex flex-col items-center justify-center text-center ${
                    isInternship
                      ? 'bg-gradient-to-br from-emerald-900 via-slate-900 to-indigo-950'
                      : 'bg-gradient-to-br from-brand-navy to-slate-950'
                  }`}
                >
                  <span
                    className={`mb-2 inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider border ${
                      isInternship
                        ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/30'
                        : 'bg-amber-500/20 text-amber-300 border-amber-400/30'
                    }`}
                  >
                    {isInternship ? <Briefcase className="h-3 w-3" /> : <GraduationCap className="h-3 w-3" />}
                    {isInternship ? 'Virtual Internship' : 'Course Completion'}
                  </span>
                  <h3 className="font-bold text-white z-10 line-clamp-2 text-base">{cert.course?.title}</h3>
                  {isInternship && cert.projectTitle && (
                    <p className="text-[11px] text-emerald-200/80 mt-1 line-clamp-1">Project: {cert.projectTitle}</p>
                  )}
                </div>

                <div className="p-5 flex-1 flex flex-col bg-card space-y-4">
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>Issued: {new Date(cert.issuedAt).toLocaleDateString('en-IN')}</span>
                    <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-semibold">
                      <ShieldCheck className="h-3.5 w-3.5" /> QR Verified
                    </span>
                  </div>

                  <div className="mt-auto flex items-center gap-2">
                    <Link
                      to={`/certificate/${cert.id}`}
                      className="flex-1 flex items-center justify-center gap-2 bg-primary text-primary-foreground py-2.5 rounded-xl font-semibold hover:bg-primary/90 transition-colors text-xs"
                    >
                      <ExternalLink className="h-3.5 w-3.5" /> View & PDF
                    </Link>
                    <button
                      type="button"
                      onClick={() => handleCopyVerifyLink(cert.id)}
                      className="px-3 py-2.5 rounded-xl border border-border hover:bg-secondary text-foreground text-xs font-semibold inline-flex items-center gap-1"
                      title="Copy public verification link"
                    >
                      {copiedId === cert.id ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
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
