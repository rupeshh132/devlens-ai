import { useState } from 'react';
import { TrendingUp, RotateCcw } from 'lucide-react';

export interface ScoreTrendPoint {
  attemptId?: string;
  testId?: string;
  title?: string;
  testType?: string;
  score?: number;
  maxMarks?: number;
  percentage?: number;
  accuracy?: number;
  attemptNumber?: number;
  submittedAt?: string;
}

interface ScoreTrendChartProps {
  points: ScoreTrendPoint[];
  onRetake?: (testId: string) => void;
}

export function ScoreTrendChart({ points, onRetake }: ScoreTrendChartProps) {
  const [activeIdx, setActiveIdx] = useState<number>(() => Math.max(0, points.length - 1));
  if (!points || points.length === 0) return null;

  const safeIdx = Math.min(Math.max(0, activeIdx), points.length - 1);
  const activePoint = points[safeIdx];

  const firstPct = Number(points[0]?.percentage ?? 0);
  const latestPct = Number(points[points.length - 1]?.percentage ?? 0);
  const deltaOverall = Math.round((latestPct - firstPct) * 10) / 10;
  const peakPct = Math.max(...points.map((p) => Number(p.percentage ?? 0)));

  const width = 620;
  const height = 165;
  const padX = 34;
  const padY = 18;
  const plotW = width - padX * 2;
  const plotH = height - padY * 2;

  const getX = (i: number) =>
    points.length === 1 ? padX + plotW / 2 : padX + (i / (points.length - 1)) * plotW;
  const getY = (val: number) => {
    const clamped = Math.min(100, Math.max(0, val));
    return padY + plotH - (clamped / 100) * plotH;
  };

  const scorePoly = points
    .map((p, i) => `${getX(i).toFixed(1)},${getY(Number(p.percentage ?? 0)).toFixed(1)}`)
    .join(' ');
  const accPoly = points
    .map((p, i) => `${getX(i).toFixed(1)},${getY(Number(p.accuracy ?? 0)).toFixed(1)}`)
    .join(' ');

  return (
    <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
            <TrendingUp className="w-3.5 h-3.5 text-indigo-600" />
            Attempt Score & Accuracy Curve (Last {points.length})
          </h4>
          <p className="text-[11px] text-slate-500 mt-0.5">
            Track mock progression & accuracy across retakes and custom drills.
          </p>
        </div>
        <div className="flex items-center gap-2 text-[11px] font-bold">
          <span className="px-2.5 py-1 rounded-full bg-white border border-slate-200 text-slate-700">
            Peak: {peakPct.toFixed(1)}%
          </span>
          {points.length > 1 && (
            <span
              className={`px-2.5 py-1 rounded-full border ${
                deltaOverall >= 0
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                  : 'bg-rose-50 border-rose-200 text-rose-700'
              }`}
            >
              {deltaOverall >= 0 ? `+${deltaOverall}%` : `${deltaOverall}%`} vs 1st
            </span>
          )}
        </div>
      </div>

      {/* SVG Progression Graph */}
      <div className="bg-white rounded-xl border border-slate-200/80 p-3">
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-40 overflow-visible" role="img" aria-label="Attempt score progression chart">
          {[0, 25, 50, 75, 100].map((tick) => {
            const y = getY(tick);
            return (
              <g key={tick}>
                <line x1={padX} y1={y} x2={width - padX} y2={y} stroke="#e2e8f0" strokeDasharray="3 3" strokeWidth="1" />
                <text x={padX - 6} y={y + 3} textAnchor="end" fontSize="9" fill="#94a3b8" fontWeight="600">
                  {tick}%
                </text>
              </g>
            );
          })}

          {points.length > 1 && (
            <>
              <polyline fill="none" stroke="#10b981" strokeWidth="2" strokeDasharray="4 3" points={accPoly} />
              <polyline fill="none" stroke="#4f46e5" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" points={scorePoly} />
            </>
          )}

          {points.map((p, i) => {
            const cx = getX(i);
            const cyScore = getY(Number(p.percentage ?? 0));
            const cyAcc = getY(Number(p.accuracy ?? 0));
            const selected = i === safeIdx;
            return (
              <g key={p.attemptId || i} className="cursor-pointer" onClick={() => setActiveIdx(i)}>
                <circle cx={cx} cy={cyAcc} r={selected ? 4 : 3} fill="#10b981" stroke="#ffffff" strokeWidth="1.5" />
                <circle
                  cx={cx}
                  cy={cyScore}
                  r={selected ? 6 : 4}
                  fill={selected ? '#4338ca' : '#6366f1'}
                  stroke="#ffffff"
                  strokeWidth="2"
                />
                <text x={cx} y={height - 2} textAnchor="middle" fontSize="9" fill="#64748b" fontWeight="700">
                  #{i + 1}
                </text>
              </g>
            );
          })}
        </svg>

        <div className="flex items-center justify-between gap-3 pt-2 border-t border-slate-100 text-[11px]">
          <div className="flex items-center gap-3 text-slate-600 font-semibold">
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-indigo-600 inline-block" /> Score %
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block" /> Accuracy %
            </span>
          </div>

          <div className="flex items-center gap-2 min-w-0">
            <span className="truncate font-bold text-slate-800 max-w-[230px]">
              {activePoint.title || `Attempt #${safeIdx + 1}`}:{' '}
              <span className="text-indigo-700">{Number(activePoint.percentage ?? 0).toFixed(1)}%</span>
              {' • '}
              <span className="text-emerald-700">{Number(activePoint.accuracy ?? 0).toFixed(0)}% acc</span>
            </span>
            {activePoint.testId && onRetake && (
              <button
                type="button"
                onClick={() => onRetake(activePoint.testId!)}
                className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold border border-indigo-200 transition-colors"
              >
                <RotateCcw className="w-3 h-3" /> Retake
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
