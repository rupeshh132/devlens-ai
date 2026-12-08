import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { api } from '@/lib/api';
import { ShieldCheck, XCircle, Award, ExternalLink, Calendar, Briefcase, GraduationCap } from 'lucide-react';
import { DetailStudySkeleton } from '@/components/ui/PageSkeletons';

interface VerificationPayload {
  id: string;
  verified: boolean;
  recipientName: string;
  courseTitle: string;
  certificateType?: 'COURSE_COMPLETION' | 'VIRTUAL_INTERNSHIP';
  issuedAt: string;
  projectTitle?: string | null;
  projectRepoUrl?: string | null;
  projectDeployUrl?: string | null;
}

export function VerifyCertificatePage() {
  const { id } = useParams<{ id: string }>();
  const [data, setData] = useState<VerificationPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (!id) {
      setNotFound(true);
      setLoading(false);
      return;
    }
    api
      .get<VerificationPayload>(`/certificates/verify/${id}`)
      .then((res) => {
        setData(res.data);
      })
      .catch(() => {
        setNotFound(true);
      })
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return <DetailStudySkeleton fullscreen />;
  }

  if (notFound || !data || !data.verified) {
    return (
      <div className="min-h-[100dvh] flex items-center justify-center bg-slate-50 p-4">
        <div className="max-w-md w-full bg-white rounded-2xl sm:rounded-3xl border border-slate-200 p-5 sm:p-8 text-center shadow-lg space-y-4">
          <XCircle className="h-14 w-14 text-rose-500 mx-auto" />
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900">Credential Not Found</h1>
          <p className="text-sm text-slate-600">
            No authentic PrepLens Academy certificate matches ID <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">{id}</code>.
          </p>
          <Link to="/" className="min-h-[44px] inline-flex items-center justify-center px-5 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-semibold">
            Visit PrepLens Home
          </Link>
        </div>
      </div>
    );
  }

  const isInternship = data.certificateType === 'VIRTUAL_INTERNSHIP';

  return (
    <div className="min-h-[100dvh] bg-slate-50 py-6 sm:py-12 px-3 sm:px-4 flex items-center justify-center">
      <div className="max-w-xl w-full bg-white rounded-2xl sm:rounded-3xl border border-slate-200 shadow-xl overflow-hidden">
        <div className="bg-gradient-to-r from-emerald-600 to-teal-700 p-4 sm:p-6 text-white flex items-center gap-3.5 sm:gap-4">
          <div className="p-2.5 sm:p-3 rounded-2xl bg-white/15 shrink-0">
            <ShieldCheck className="h-7 w-7 sm:h-8 sm:w-8" />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] sm:text-xs font-extrabold uppercase tracking-wider text-emerald-100">Official Employer Verification</p>
            <h1 className="text-xl sm:text-2xl font-black">Verified PrepLens Credential</h1>
          </div>
        </div>

        <div className="p-8 space-y-6">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-full w-fit bg-slate-100 text-slate-700">
            {isInternship ? <Briefcase className="h-3.5 w-3.5 text-emerald-600" /> : <GraduationCap className="h-3.5 w-3.5 text-blue-600" />}
            {isInternship ? 'Virtual Internship Experience Certificate' : 'Course Completion Certificate'}
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Awarded To</p>
            <p className="text-2xl font-extrabold text-slate-900 capitalize mt-1">{data.recipientName}</p>
          </div>

          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
              <Award className="h-4 w-4 text-primary" /> Program Track
            </div>
            <p className="text-base font-bold text-slate-900">{data.courseTitle}</p>
            {data.projectTitle && (
              <p className="text-xs text-slate-600">
                Admin-Verified Capstone Project: <strong>{data.projectTitle}</strong>
              </p>
            )}
          </div>

          {(data.projectRepoUrl || data.projectDeployUrl) && (
            <div className="space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Verified Project Artifacts</p>
              <div className="flex flex-wrap gap-3">
                {data.projectRepoUrl && (
                  <a
                    href={data.projectRepoUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-800"
                  >
                    GitHub Repository <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
                {data.projectDeployUrl && (
                  <a
                    href={data.projectDeployUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-50 border border-blue-200 hover:bg-blue-100 text-xs font-semibold text-blue-700"
                  >
                    Live Deployment <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>
            </div>
          )}

          <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5" />
              Issued: {new Date(data.issuedAt).toLocaleDateString('en-IN', { year: 'numeric', month: 'long', day: 'numeric' })}
            </span>
            <span className="font-mono text-[11px]">ID: {data.id}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
