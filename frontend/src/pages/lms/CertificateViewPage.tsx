import { useState, useEffect, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import { api } from '@/lib/api';
import { Download, Shield, Award, Copy, Check, ExternalLink } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { toast } from 'sonner';

const SIGNATURE_URL = '/signature.jpg';

export function CertificateViewPage() {
  const { id } = useParams<{ id: string }>();
  const [cert, setCert] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const certRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    api
      .get(`/certificates/${id}`)
      .then((res) => {
        setCert(res.data);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [id]);

  const handlePrint = () => {
    window.print();
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-muted-foreground font-medium">Loading Certificate...</p>
        </div>
      </div>
    );
  }

  if (!cert) {
    return (
      <div className="p-8 text-center text-red-500 font-semibold">
        Certificate not found or you don't have access.
      </div>
    );
  }

  const isInternship = cert.certificateType === 'VIRTUAL_INTERNSHIP';
  const userName =
    cert.user.firstName && cert.user.firstName !== cert.user.email
      ? `${cert.user.firstName}${cert.user.lastName && cert.user.lastName.trim() ? ' ' + cert.user.lastName : ''}`
      : cert.user.email.split('@')[0].replace(/[._]/g, ' ');

  const issuedDate = new Date(cert.issuedAt).toLocaleDateString('en-IN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const verifyUrl = `${window.location.origin}/verify/${cert.id}`;

  const handleCopyVerifyUrl = async () => {
    try {
      await navigator.clipboard.writeText(verifyUrl);
      setCopied(true);
      toast.success('Public verification link copied!');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.info(verifyUrl);
    }
  };

  return (
    <>
      <style>{`
        @media print {
          body * { visibility: hidden; }
          #cert-print-area, #cert-print-area * { visibility: visible; }
          #cert-print-area {
            position: fixed; top: 0; left: 0;
            width: 100vw; height: 100vh;
            margin: 0; padding: 0;
          }
          .no-print { display: none !important; }
        }
      `}</style>

      <div className="min-h-screen bg-gray-100 py-8 px-4">
        <div className="no-print max-w-[900px] mx-auto mb-6 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 text-sm text-gray-600">
            <Link to="/certificates" className="text-blue-700 font-semibold hover:underline">
              ← Back to Credentials
            </Link>
            <span>·</span>
            <Shield className="w-4 h-4 text-green-600" />
            <span>
              Verified Credential ID: <code className="font-mono text-xs bg-gray-200 px-1.5 py-0.5 rounded">{cert.id?.slice(0, 14)}...</code>
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleCopyVerifyUrl}
              className="flex items-center gap-1.5 bg-white border border-gray-300 hover:bg-gray-50 text-gray-700 px-4 py-2.5 rounded-lg font-semibold text-xs shadow-xs transition-all"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-green-600" /> : <Copy className="w-3.5 h-3.5" />}
              Copy Verification Link
            </button>
            <button
              onClick={handlePrint}
              className="flex items-center gap-2 bg-blue-700 hover:bg-blue-800 text-white px-5 py-2.5 rounded-lg font-semibold text-xs shadow transition-all"
            >
              <Download className="w-4 h-4" />
              Download / Print PDF
            </button>
          </div>
        </div>

        <div
          id="cert-print-area"
          ref={certRef}
          className="w-full max-w-[900px] mx-auto bg-white shadow-2xl print:shadow-none"
          style={{ fontFamily: "'Georgia', 'Times New Roman', serif" }}
        >
          <div
            className="h-3 w-full"
            style={{
              background: isInternship
                ? 'linear-gradient(90deg, #065f46 0%, #2563eb 50%, #065f46 100%)'
                : 'linear-gradient(90deg, #1a3a5c 0%, #2563eb 50%, #1a3a5c 100%)',
            }}
          />

          <div className="p-10 md:p-14">
            <div className="flex items-start justify-between mb-8">
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-full overflow-hidden border border-slate-200 shadow-xs bg-white shrink-0 ring-2 ring-blue-700/10">
                  <img src="/preplens-logo.jpg" alt="PrepLens Logo" className="w-full h-full object-cover rounded-full" />
                </div>
                <div>
                  <p className="text-sm font-bold tracking-[0.2em] text-blue-900 uppercase">PrepLens</p>
                  <p className="text-xs text-gray-400 tracking-widest uppercase">
                    {isInternship ? 'Virtual Internship Program' : 'Developer Academy'}
                  </p>
                </div>
              </div>
              <div
                className={`flex items-center gap-2 rounded-full px-4 py-1.5 border ${
                  isInternship ? 'bg-emerald-50 border-emerald-200' : 'bg-blue-50 border-blue-100'
                }`}
              >
                <Award className={`w-4 h-4 ${isInternship ? 'text-emerald-700' : 'text-blue-700'}`} />
                <span className={`text-xs font-bold uppercase tracking-widest ${isInternship ? 'text-emerald-700' : 'text-blue-700'}`}>
                  {isInternship ? 'Internship Verified' : 'Academy Certified'}
                </span>
              </div>
            </div>

            <div className="text-center mb-8">
              <h1 className="text-3xl md:text-4xl font-normal tracking-[0.15em] text-gray-800 uppercase mb-1">
                Certificate
              </h1>
              <div className="flex items-center gap-4 justify-center">
                <div className="flex-1 h-px bg-gray-200" />
                <p className="text-xs tracking-[0.35em] text-gray-500 uppercase font-bold px-3">
                  {isInternship ? 'of Virtual Internship Experience' : 'of Course Completion'}
                </p>
                <div className="flex-1 h-px bg-gray-200" />
              </div>
            </div>

            <div className="text-center mb-8 space-y-3">
              <p className="text-sm text-gray-500 tracking-wider">This is to certify that</p>

              <div className="py-3">
                <h2 className="text-3xl md:text-4xl font-bold text-gray-900 capitalize tracking-wide" style={{ fontFamily: "'Georgia', serif" }}>
                  {userName}
                </h2>
                <div className="mt-2 mx-auto w-48 h-0.5 bg-gradient-to-r from-transparent via-blue-400 to-transparent" />
              </div>

              <p className="text-sm text-gray-500 tracking-wider">
                {isInternship
                  ? 'has successfully completed the industry-aligned Virtual Internship & real-time deployment evaluation under'
                  : 'has successfully completed all technical modules, practice assessments, and capstone deliverables for'}
              </p>

              <div
                className={`my-5 py-4 px-8 border-l-4 text-left max-w-xl mx-auto rounded-r-lg ${
                  isInternship ? 'border-emerald-600 bg-emerald-50/70' : 'border-blue-600 bg-blue-50/60'
                }`}
              >
                <p className={`text-xs font-bold tracking-widest uppercase mb-1 ${isInternship ? 'text-emerald-700' : 'text-blue-600'}`}>
                  {isInternship ? 'Virtual Internship Track' : 'Official Master Track'}
                </p>
                <h3 className="text-xl md:text-2xl font-bold text-gray-900 leading-snug">{cert.course.title}</h3>
                {cert.projectTitle && (
                  <p className="text-xs text-gray-600 mt-1.5 font-sans">
                    Verified Capstone: <strong>{cert.projectTitle}</strong>
                  </p>
                )}
              </div>

              {isInternship && (cert.projectRepoUrl || cert.projectDeployUrl) && (
                <div className="text-xs font-sans text-gray-500 flex flex-wrap justify-center gap-4">
                  {cert.projectRepoUrl && (
                    <a href={cert.projectRepoUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-blue-700 hover:underline">
                      GitHub Code Verified <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                  {cert.projectDeployUrl && (
                    <a href={cert.projectDeployUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-emerald-700 hover:underline">
                      Live App Verified <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
              )}
            </div>

            {/* Footer: Date + Real Scannable QR Code + Signature */}
            <div className="mt-10 pt-8 border-t border-gray-100 flex items-end justify-between px-2 gap-4">
              <div className="text-center">
                <p className="text-base font-bold text-gray-800 mb-1">{issuedDate}</p>
                <div className="w-full h-px bg-gray-300 mb-1" />
                <p className="text-xs tracking-[0.2em] text-gray-400 uppercase">Date of Issue</p>
              </div>

              <div className="flex flex-col items-center font-sans">
                <div className="p-2 bg-white border border-gray-200 rounded-xl shadow-xs">
                  <QRCodeSVG value={verifyUrl} size={78} level="M" />
                </div>
                <span className="text-[9px] text-gray-500 uppercase tracking-wider mt-1.5 font-semibold">Scan to Verify</span>
              </div>

              <div className="text-center">
                {SIGNATURE_URL ? (
                  <img src={SIGNATURE_URL} alt="Authorized Signature" className="h-14 w-36 object-contain mb-1 mx-auto" />
                ) : (
                  <div className="h-14 w-36 mb-1 flex items-end justify-center">
                    <p className="text-2xl text-gray-400 italic font-bold" style={{ fontFamily: 'cursive' }}>
                      ~ Sign ~
                    </p>
                  </div>
                )}
                <div className="w-full h-px bg-gray-300 mb-1" />
                <p className="text-xs tracking-[0.15em] text-gray-800 uppercase font-bold">Rupesh Vishwakarma</p>
                <p className="text-xs tracking-widest text-gray-400 uppercase">Lead Instructor & Founder</p>
              </div>
            </div>

            <div className="mt-6 text-center font-sans">
              <p className="text-[10px] font-mono text-gray-400 tracking-wider">
                CREDENTIAL ID: {cert.id} · VERIFY AT {verifyUrl}
              </p>
            </div>
          </div>

          <div
            className="h-2 w-full"
            style={{
              background: isInternship
                ? 'linear-gradient(90deg, #065f46 0%, #2563eb 50%, #065f46 100%)'
                : 'linear-gradient(90deg, #1a3a5c 0%, #2563eb 50%, #1a3a5c 100%)',
            }}
          />
        </div>
      </div>
    </>
  );
}
