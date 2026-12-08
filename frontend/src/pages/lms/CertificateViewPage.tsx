import { useState, useEffect, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import { api } from '@/lib/api';
import { Download, ShieldCheck, Copy, Check, ExternalLink, Code2, Globe, ArrowLeft } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { toast } from 'sonner';
import { DetailStudySkeleton } from '@/components/ui/PageSkeletons';

const SIGNATURE_URL = '/signature-clean.png';

function CornerOrnament({ position }: { position: 'tl' | 'tr' | 'bl' | 'br' }) {
  const rotation =
    position === 'tl'
      ? ''
      : position === 'tr'
        ? 'scale-x-[-1]'
        : position === 'bl'
          ? 'scale-y-[-1]'
          : 'scale-[-1]';

  const placement =
    position === 'tl'
      ? 'top-2.5 left-2.5'
      : position === 'tr'
        ? 'top-2.5 right-2.5'
        : position === 'bl'
          ? 'bottom-2.5 left-2.5'
          : 'bottom-2.5 right-2.5';

  return (
    <svg
      viewBox="0 0 48 48"
      className={`pointer-events-none absolute ${placement} ${rotation} w-9 h-9 text-[#C59B38]`}
      fill="none"
      aria-hidden="true"
    >
      <path d="M2 22V4a2 2 0 0 1 2-2h18" stroke="currentColor" strokeWidth="2.2" />
      <path d="M7 18V8a1 1 0 0 1 1-1h10" stroke="#142D55" strokeWidth="1" strokeOpacity="0.45" />
      <rect x="4.5" y="4.5" width="4.5" height="4.5" fill="currentColor" />
      <circle cx="15" cy="15" r="1.4" fill="#142D55" fillOpacity="0.35" />
    </svg>
  );
}

function OfficialGoldSeal({ isInternship }: { isInternship: boolean }) {
  return (
    <div className="relative flex flex-col items-center justify-center select-none" aria-label="Official PrepLens Seal">
      <svg viewBox="0 0 120 120" className="w-24 h-24 drop-shadow-sm">
        <defs>
          <radialGradient id="goldFoil" cx="35%" cy="30%" r="75%">
            <stop offset="0%" stopColor="#F8E7A6" />
            <stop offset="42%" stopColor="#D4AF37" />
            <stop offset="78%" stopColor="#B68B22" />
            <stop offset="100%" stopColor="#8C6512" />
          </radialGradient>
          <radialGradient id="navyInner" cx="40%" cy="35%" r="70%">
            <stop offset="0%" stopColor="#1E4078" />
            <stop offset="100%" stopColor="#0F2342" />
          </radialGradient>
        </defs>

        {/* Ribbons */}
        <path d="M40 88 L32 117 L46 109 L54 118 L56 90 Z" fill={isInternship ? '#0F766E' : '#1D4ED8'} opacity="0.92" />
        <path d="M80 88 L88 117 L74 109 L66 118 L64 90 Z" fill={isInternship ? '#0B5B55' : '#142D55'} opacity="0.92" />

        {/* Serrated Gold Foil Outer Rosette */}
        <polygon
          fill="url(#goldFoil)"
          stroke="#8C6512"
          strokeWidth="0.9"
          points={Array.from({ length: 36 }, (_, i) => {
            const angle = (i * 10 * Math.PI) / 180;
            const r = i % 2 === 0 ? 45 : 40.5;
            return `${(60 + r * Math.cos(angle)).toFixed(2)},${(54 + r * Math.sin(angle)).toFixed(2)}`;
          }).join(' ')}
        />

        {/* Gold Ring */}
        <circle cx="60" cy="54" r="35" fill="none" stroke="#FFF4CC" strokeWidth="1" strokeOpacity="0.8" />
        {/* Deep Navy Core */}
        <circle cx="60" cy="54" r="30.5" fill="url(#navyInner)" stroke="#E6C667" strokeWidth="1.2" />
        <circle cx="60" cy="54" r="26.5" fill="none" stroke="#E6C667" strokeWidth="0.7" strokeDasharray="2 2" />

        <text
          x="60"
          y="41"
          textAnchor="middle"
          fill="#F8E7A6"
          fontSize="6.3"
          fontWeight="700"
          letterSpacing="1.6"
          fontFamily="Inter, sans-serif"
        >
          PREPLENS
        </text>
        <text
          x="60"
          y="55"
          textAnchor="middle"
          fill="#FFFFFF"
          fontSize="7.4"
          fontWeight="800"
          letterSpacing="1.1"
          fontFamily="Inter, sans-serif"
        >
          VERIFIED
        </text>
        <text
          x="60"
          y="66.5"
          textAnchor="middle"
          fill="#E6C667"
          fontSize="5.4"
          fontWeight="700"
          letterSpacing="1.1"
          fontFamily="Inter, sans-serif"
        >
          {isInternship ? 'INTERNSHIP' : 'CREDENTIAL'}
        </text>
        <text x="60" y="75.5" textAnchor="middle" fill="#F8E7A6" fontSize="6.5" fontFamily="serif">
          ★ ★ ★
        </text>
      </svg>
    </div>
  );
}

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
    return <DetailStudySkeleton fullscreen />;
  }

  if (!cert) {
    return (
      <div className="min-h-screen bg-[#EEF2F7] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white border border-slate-200 rounded-2xl p-8 text-center shadow-sm space-y-3">
          <p className="text-lg font-bold text-[#142D55]">Certificate Not Found</p>
          <p className="text-sm text-slate-500">
            This credential does not exist or you do not have access to view it.
          </p>
          <Link
            to="/certificates"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#142D55] text-white text-xs font-semibold"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Credentials
          </Link>
        </div>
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

  const shortSerial = `${isInternship ? 'PL-INT' : 'PL-DEV'}-${String(cert.id || '')
    .replace(/-/g, '')
    .slice(0, 8)
    .toUpperCase()}`;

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
          @page {
            size: A4 landscape;
            margin: 0;
          }
          html, body {
            background: #FCFBF7 !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          body * {
            visibility: hidden;
          }
          #cert-print-area, #cert-print-area * {
            visibility: visible;
          }
          #cert-print-area {
            position: fixed;
            inset: 0;
            width: 100vw;
            height: 100vh;
            max-width: none !important;
            margin: 0 !important;
            box-shadow: none !important;
          }
          .no-print {
            display: none !important;
          }
        }
      `}</style>

      <div className="min-h-[100dvh] bg-[#ECEFF4] py-4 sm:py-7 px-3 sm:px-6 print:p-0 print:bg-[#FCFBF7]">
        {/* Top Action Bar */}
        <div className="no-print max-w-[980px] mx-auto mb-4 sm:mb-5 bg-white/90 backdrop-blur border border-slate-200/90 rounded-2xl px-3.5 sm:px-5 py-3 shadow-xs flex flex-wrap items-center justify-between gap-2.5 sm:gap-3">
          <div className="flex flex-wrap items-center gap-2 sm:gap-3 text-xs sm:text-sm text-slate-600">
            <Link
              to="/certificates"
              className="min-h-[40px] inline-flex items-center gap-1.5 text-[#142D55] font-bold hover:text-blue-700 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Credentials
            </Link>
            <span className="text-slate-300">|</span>
            <span className="inline-flex items-center gap-1.5 text-emerald-700 font-semibold">
              <ShieldCheck className="w-4 h-4" />
              Authentic Credential
            </span>
            <code className="font-mono text-[11px] bg-slate-100 border border-slate-200 text-slate-700 px-2 py-0.5 rounded-md">
              {shortSerial}
            </code>
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
            <Link
              to={`/verify/${cert.id}`}
              target="_blank"
              className="min-h-[44px] sm:min-h-0 flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 bg-slate-50 border border-slate-200 hover:bg-slate-100 text-slate-700 px-3.5 py-2 rounded-xl font-semibold text-xs transition-all"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Public Verify
            </Link>
            <button
              type="button"
              onClick={handleCopyVerifyUrl}
              className="min-h-[44px] sm:min-h-0 flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 px-3.5 py-2 rounded-xl font-semibold text-xs shadow-2xs transition-all cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? 'Copied' : 'Copy Verify URL'}
            </button>
            <button
              type="button"
              onClick={handlePrint}
              className="min-h-[44px] sm:min-h-0 w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-[#142D55] hover:bg-[#1C3C6E] text-white px-4 py-2 rounded-xl font-bold text-xs shadow-sm transition-all cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Download / Print PDF
            </button>
          </div>
        </div>

        {/* Official Diploma Sheet */}
        <div
          id="cert-print-area"
          ref={certRef}
          className="relative w-full max-w-[980px] mx-auto bg-[#FCFBF7] shadow-[0_24px_60px_-15px_rgba(15,35,66,0.18)] p-3 sm:p-4 print:shadow-none"
        >
          {/* Subtle Archival Parchment Micro-Texture */}
          <div
            className="pointer-events-none absolute inset-0 opacity-[0.35]"
            style={{
              backgroundImage:
                'radial-gradient(rgba(20,45,85,0.06) 0.75px, transparent 0.75px)',
              backgroundSize: '14px 14px',
            }}
          />

          {/* Outer Heavy Navy Frame */}
          <div className="relative border-[2.5px] border-[#142D55] p-1.5 bg-[#FCFBF7]">
            {/* Gold Foil Inlay Frame */}
            <div className="relative border-[1.5px] border-[#C59B38] p-1">
              {/* Inner Architectural Hairline */}
              <div className="relative border border-[#142D55]/25 px-3.5 sm:px-12 pt-5 sm:pt-7 pb-5 sm:pb-6 overflow-hidden">
                <CornerOrnament position="tl" />
                <CornerOrnament position="tr" />
                <CornerOrnament position="bl" />
                <CornerOrnament position="br" />

                {/* Subtle Central Crest Watermark */}
                <svg
                  viewBox="0 0 260 260"
                  className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[210px] h-[210px] sm:w-[310px] sm:h-[310px] text-[#142D55] opacity-[0.035]"
                  fill="none"
                  aria-hidden="true"
                >
                  <circle cx="130" cy="130" r="118" stroke="currentColor" strokeWidth="2.5" />
                  <circle cx="130" cy="130" r="102" stroke="currentColor" strokeWidth="1.2" strokeDasharray="4 4" />
                  <circle cx="130" cy="130" r="78" stroke="currentColor" strokeWidth="2" />
                  <text
                    x="130"
                    y="124"
                    textAnchor="middle"
                    fill="currentColor"
                    fontSize="24"
                    fontWeight="800"
                    letterSpacing="6"
                    fontFamily="Inter, sans-serif"
                  >
                    PREPLENS
                  </text>
                  <text
                    x="130"
                    y="148"
                    textAnchor="middle"
                    fill="currentColor"
                    fontSize="10"
                    fontWeight="700"
                    letterSpacing="4"
                    fontFamily="Inter, sans-serif"
                  >
                    OFFICIAL REGISTRY
                  </text>
                </svg>

                {/* Header Lockup */}
                <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#C59B38]/35">
                  <div className="flex items-center gap-3.5">
                    <div className="w-12 h-12 rounded-full p-0.5 bg-gradient-to-br from-[#C59B38] to-[#142D55] shadow-xs shrink-0">
                      <img
                        src="/preplens-logo.jpg"
                        alt="PrepLens Logo"
                        className="w-full h-full object-cover rounded-full bg-white"
                      />
                    </div>
                    <div>
                      <p className="text-base font-extrabold tracking-[0.26em] text-[#142D55] uppercase font-sans leading-none">
                        PrepLens
                      </p>
                      <p className="text-[10px] font-semibold tracking-[0.2em] text-slate-500 uppercase font-sans mt-1.5">
                        {isInternship
                          ? 'Virtual Internship & Engineering Audit'
                          : 'Developer Engineering Academy'}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
                    <span className="font-mono text-[10px] font-semibold tracking-wider text-slate-500 bg-white/80 border border-slate-200 px-2.5 py-1 rounded-md">
                      NO. {shortSerial}
                    </span>
                    <div
                      className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 border font-sans ${
                        isInternship
                          ? 'bg-emerald-50/90 border-emerald-300 text-emerald-800'
                          : 'bg-[#142D55]/5 border-[#C59B38]/60 text-[#142D55]'
                      }`}
                    >
                      <ShieldCheck
                        className={`w-3.5 h-3.5 ${isInternship ? 'text-emerald-700' : 'text-[#9A721E]'}`}
                      />
                      <span className="text-[10px] font-extrabold uppercase tracking-[0.18em]">
                        {isInternship ? 'Internship Verified' : 'Academy Certified'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Title Hierarchy */}
                <div className="relative text-center mt-6 mb-5">
                  <p className="text-[10px] font-sans font-bold tracking-[0.38em] text-[#9A721E] uppercase mb-1.5">
                    Official Proof-of-Work Credential
                  </p>
                  <h1 className="font-serif text-3xl sm:text-[42px] font-bold tracking-[0.14em] text-[#142D55] uppercase leading-tight">
                    Certificate
                  </h1>
                  <div className="flex items-center justify-center gap-3 max-w-xl mx-auto mt-2">
                    <div className="flex-1 h-px bg-gradient-to-r from-transparent via-[#C59B38]/70 to-[#C59B38]" />
                    <span className="text-[10px] text-[#C59B38]">◆</span>
                    <p className="font-sans text-[11px] sm:text-xs font-bold tracking-[0.32em] text-slate-700 uppercase">
                      {isInternship ? 'Of Virtual Internship Experience' : 'Of Course Completion'}
                    </p>
                    <span className="text-[10px] text-[#C59B38]">◆</span>
                    <div className="flex-1 h-px bg-gradient-to-l from-transparent via-[#C59B38]/70 to-[#C59B38]" />
                  </div>
                </div>

                {/* Recipient & Citation */}
                <div className="relative text-center space-y-3">
                  <p className="font-serif italic text-sm sm:text-[15px] text-slate-600">
                    This official credential is proudly conferred upon
                  </p>

                  <div className="pt-1 pb-2">
                    <h2 className="font-serif text-3xl sm:text-[44px] font-bold text-[#0F2342] capitalize tracking-wide leading-tight">
                      {userName}
                    </h2>
                    <div className="mt-2.5 flex items-center justify-center gap-2 max-w-xs mx-auto">
                      <div className="flex-1 h-[1.5px] bg-gradient-to-r from-transparent to-[#C59B38]" />
                      <span className="text-[9px] text-[#142D55]">◆</span>
                      <div className="flex-1 h-[1.5px] bg-gradient-to-l from-transparent to-[#C59B38]" />
                    </div>
                  </div>

                  <p className="font-sans text-xs sm:text-[13.5px] text-slate-600 max-w-2xl mx-auto leading-relaxed">
                    {isInternship
                      ? 'in recognition of successfully completing the industry-aligned Virtual Internship, passing all technical rigor evaluations, and shipping an admin-audited production capstone under'
                      : 'in recognition of successfully mastering all technical modules, passing every engineering practice assessment, and completing the verified capstone deliverables for'}
                  </p>

                  {/* Centered Executive Track Plaque */}
                  <div className="pt-2 pb-1">
                    <div className="relative max-w-2xl mx-auto rounded-xl bg-white/95 border border-[#C59B38]/55 px-6 sm:px-8 py-4 shadow-[0_6px_22px_rgba(20,45,85,0.06)] overflow-hidden">
                      <div
                        className="absolute top-0 left-0 right-0 h-1"
                        style={{
                          background: isInternship
                            ? 'linear-gradient(90deg, #0F766E, #C59B38, #142D55)'
                            : 'linear-gradient(90deg, #142D55, #C59B38, #1D4ED8)',
                        }}
                      />
                      <p
                        className={`font-sans text-[10px] font-extrabold tracking-[0.26em] uppercase ${
                          isInternship ? 'text-emerald-700' : 'text-[#9A721E]'
                        }`}
                      >
                        {isInternship ? 'Virtual Internship Track' : 'Official Master Track'}
                      </p>
                      <h3 className="font-serif text-lg sm:text-[22px] font-bold text-[#0F2342] leading-snug mt-1">
                        {cert.course.title}
                      </h3>

                      {cert.projectTitle && (
                        <div className="mt-3 pt-2.5 border-t border-slate-100 space-y-2">
                          <p className="font-sans text-xs text-slate-600">
                            Verified Capstone:{' '}
                            <span className="font-semibold text-[#142D55]">{cert.projectTitle}</span>
                          </p>

                          {(cert.projectRepoUrl || cert.projectDeployUrl) && (
                            <div className="flex flex-wrap items-center justify-center gap-2.5 pt-0.5">
                              {cert.projectRepoUrl && (
                                <a
                                  href={cert.projectRepoUrl}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-50 border border-slate-200 hover:border-[#142D55]/40 text-[11px] font-semibold text-[#142D55] transition-colors"
                                >
                                  <Code2 className="w-3 h-3 text-[#142D55]" />
                                  GitHub Code Audited
                                  <ExternalLink className="w-2.5 h-2.5 opacity-70" />
                                </a>
                              )}
                              {cert.projectDeployUrl && (
                                <a
                                  href={cert.projectDeployUrl}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 hover:border-emerald-400 text-[11px] font-semibold text-emerald-800 transition-colors"
                                >
                                  <Globe className="w-3 h-3 text-emerald-700" />
                                  Live Deployment Verified
                                  <ExternalLink className="w-2.5 h-2.5 opacity-70" />
                                </a>
                              )}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Authoritative 4-Column Footer */}
                <div className="relative mt-6 sm:mt-7 pt-5 border-t border-[#142D55]/15 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6 items-end">
                  {/* Date of Issue */}
                  <div className="text-center pb-1">
                    <p className="font-serif text-sm sm:text-[15px] font-bold text-[#142D55] mb-2">
                      {issuedDate}
                    </p>
                    <div className="w-36 mx-auto h-px bg-[#142D55]/35 mb-1.5" />
                    <p className="font-sans text-[9.5px] font-bold tracking-[0.2em] text-slate-500 uppercase">
                      Date of Issue
                    </p>
                  </div>

                  {/* Official Gold Seal */}
                  <div className="flex justify-center">
                    <OfficialGoldSeal isInternship={isInternship} />
                  </div>

                  {/* Founder Signature (Clean Transparent Ink) */}
                  <div className="text-center pb-1">
                    <div className="h-14 flex items-end justify-center mb-0.5">
                      <img
                        src={SIGNATURE_URL}
                        alt="Authorized Signature"
                        className="h-14 w-40 object-contain select-none"
                      />
                    </div>
                    <div className="w-40 mx-auto h-px bg-[#142D55]/35 mb-1.5" />
                    <p className="font-sans text-[10.5px] font-extrabold tracking-[0.14em] text-[#142D55] uppercase">
                      Rupesh Vishwakarma
                    </p>
                    <p className="font-sans text-[9px] font-semibold tracking-[0.12em] text-slate-500 uppercase mt-0.5">
                      Founder &amp; Lead Architect
                    </p>
                  </div>

                  {/* QR Verification Block */}
                  <div className="flex flex-col items-center pb-0.5">
                    <div className="p-1.5 bg-white border border-[#C59B38]/60 rounded-lg shadow-2xs">
                      <QRCodeSVG
                        value={verifyUrl}
                        size={66}
                        level="M"
                        fgColor="#142D55"
                        bgColor="#FFFFFF"
                      />
                    </div>
                    <span className="font-sans text-[8.5px] font-extrabold text-[#142D55]/75 uppercase tracking-[0.18em] mt-1.5">
                      Scan to Verify
                    </span>
                  </div>
                </div>

                {/* Bottom Security & Verification Metadata Strip */}
                <div className="relative mt-5 pt-2.5 border-t border-dashed border-slate-200/90 text-center">
                  <p className="font-mono text-[9.5px] text-slate-400 tracking-wider break-all">
                    CREDENTIAL ID: {cert.id} &nbsp;•&nbsp; VERIFY ONLINE: {verifyUrl}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
