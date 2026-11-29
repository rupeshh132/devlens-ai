import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../../components/ui/card';
import { Button } from '../../../components/ui/button';
import { Progress } from '../../../components/ui/progress';
import { generateSkillGapAnalysis } from '../api/skillgapApi';
import type { SkillGapAnalysis, GapReport } from '../types';
import { Loader2, Briefcase, CheckCircle2, AlertCircle, Lightbulb, ArrowRight, Info } from 'lucide-react';
import { Input } from '../../../components/ui/input';
import { getApiErrorMessage } from '../../../utils/apiError';
import { useQueryClient } from '@tanstack/react-query';

const ROLE_PRESETS = [
  'Java Backend Engineer',
  'Frontend React Developer',
  'Full Stack Engineer',
  'DevOps & Cloud Engineer',
];

interface SkillGapDashboardProps {
  initialAnalysis: SkillGapAnalysis | null;
  onAnalysisGenerated: (analysis: SkillGapAnalysis) => void;
}

export const SkillGapDashboard: React.FC<SkillGapDashboardProps> = ({ initialAnalysis, onAnalysisGenerated }) => {
  const [isGenerating, setIsGenerating] = useState(false);
  const [targetRole, setTargetRole] = useState(initialAnalysis?.targetRole || '');
  const [error, setError] = useState<string | null>(null);
  const queryClient = useQueryClient();

  useEffect(() => {
    if (initialAnalysis?.targetRole) {
      setTargetRole(initialAnalysis.targetRole);
    }
  }, [initialAnalysis?.id, initialAnalysis?.targetRole]);

  const handleGenerate = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!targetRole.trim()) return;
    try {
      setIsGenerating(true);
      setError(null);
      const data = await generateSkillGapAnalysis({ targetRole: targetRole.trim() });
      onAnalysisGenerated(data);
      queryClient.invalidateQueries({ queryKey: ['currentUser'] });
    } catch (err: unknown) {
      setError(getApiErrorMessage(err, 'Failed to generate analysis. Please try again.'));
    } finally {
      setIsGenerating(false);
    }
  };

  const parseReport = (analysis: SkillGapAnalysis | null): GapReport | null => {
    if (!analysis || !analysis.gapReport) return null;
    try {
      const cleaned = analysis.gapReport
        .replace(/^```json\s*/i, '')
        .replace(/^```\s*/i, '')
        .replace(/```$/i, '')
        .trim();
      const parsed = JSON.parse(cleaned) as Partial<GapReport>;
      return {
        overallMatchPercentage: typeof parsed.overallMatchPercentage === 'number' ? parsed.overallMatchPercentage : 0,
        matchedSkills: Array.isArray(parsed.matchedSkills) ? parsed.matchedSkills : [],
        missingSkills: Array.isArray(parsed.missingSkills) ? parsed.missingSkills : [],
        projectIdeas: Array.isArray(parsed.projectIdeas) ? parsed.projectIdeas : [],
        recommendations: Array.isArray(parsed.recommendations) ? parsed.recommendations : [],
        isTemplateFallback: Boolean(parsed.isTemplateFallback),
        usedSource: parsed.usedSource,
      };
    } catch {
      return null;
    }
  };

  const report = parseReport(initialAnalysis);

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Briefcase className="h-5 w-5 text-primary" />
            Target Role Setup
          </CardTitle>
          <CardDescription>
            Enter the job role you want to prepare for. AI evaluates your latest resume and connected repositories against this role.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <form onSubmit={handleGenerate} className="flex flex-col sm:flex-row gap-3">
            <Input 
              value={targetRole}
              onChange={(e) => setTargetRole(e.target.value)}
              placeholder="e.g. Senior Frontend Engineer"
              className="flex-1 w-full"
            />
            <Button type="submit" disabled={isGenerating || !targetRole.trim()} className="w-full sm:w-auto">
              {isGenerating ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : null}
              {initialAnalysis ? 'Regenerate Analysis' : 'Analyze Skill Gap'}
            </Button>
          </form>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-muted-foreground font-medium">Quick roles:</span>
            {ROLE_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setTargetRole(preset)}
                className="text-xs px-2.5 py-1 rounded-full border border-border bg-muted/40 hover:bg-muted text-foreground transition-colors"
              >
                {preset}
              </button>
            ))}
          </div>

          {error && <p className="text-destructive mt-2 text-sm">{error}</p>}
        </CardContent>
      </Card>

      {report && report.isTemplateFallback && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm">
          <div className="flex items-start sm:items-center gap-2.5 text-amber-900 dark:text-amber-200">
            <Info className="h-4 w-4 text-amber-600 shrink-0 mt-0.5 sm:mt-0" />
            <span>
              Showing a baseline role template. Upload a resume or connect a repository for a personalized AI gap report.
            </span>
          </div>
          <Link to="/resume" className="text-xs font-semibold text-primary hover:underline whitespace-nowrap">
            Upload Resume →
          </Link>
        </div>
      )}

      {report && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Overall Match</CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col items-center justify-center py-6 space-y-6">
                <div className="text-7xl font-black tracking-tighter text-primary">
                  {report.overallMatchPercentage}%
                </div>
                <Progress value={report.overallMatchPercentage} className="w-full h-2" />
                <p className="text-muted-foreground text-center text-sm font-medium">
                  Based on alignment for <span className="text-foreground font-semibold">{initialAnalysis?.targetRole}</span>
                  {report.usedSource && report.usedSource !== 'template'
                    ? ` (from ${report.usedSource.replaceAll('_', ' ')})`
                    : ''}.
                </p>
                <Button asChild variant="outline" size="sm">
                  <Link to={initialAnalysis?.targetRole ? `/roadmap?role=${encodeURIComponent(initialAnalysis.targetRole)}` : '/roadmap'}>
                    Generate Learning Roadmap <ArrowRight className="ml-2 h-4 w-4" />
                  </Link>
                </Button>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Skill Alignment</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-6">
                  <div>
                    <h4 className="font-semibold text-foreground flex items-center gap-2 mb-3">
                      <CheckCircle2 className="h-4 w-4 text-primary" />
                      Matched Skills
                    </h4>
                    <div className="flex flex-wrap gap-2">
                      {report.matchedSkills.map((skill, idx) => (
                        <span key={`${skill}-${idx}`} className="px-3 py-1 bg-secondary text-secondary-foreground text-xs font-medium rounded-full border border-border">
                          {skill}
                        </span>
                      ))}
                      {report.matchedSkills.length === 0 && <span className="text-muted-foreground text-sm">No significant matches found.</span>}
                    </div>
                  </div>
                  
                  <div>
                    <h4 className="font-semibold text-foreground flex items-center gap-2 mb-3 mt-6">
                      <AlertCircle className="h-4 w-4 text-primary" />
                      Missing Skills to Acquire
                    </h4>
                    <div className="flex flex-wrap gap-2">
                      {report.missingSkills.map((skill, idx) => (
                        <span key={`${skill}-${idx}`} className="px-3 py-1 bg-primary/10 text-primary text-xs font-semibold rounded-full border border-primary/20">
                          {skill}
                        </span>
                      ))}
                      {report.missingSkills.length === 0 && <span className="text-muted-foreground text-sm">No significant gaps found.</span>}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {report.recommendations.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Lightbulb className="h-5 w-5 text-amber-500" />
                  Actionable Recommendations
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2.5">
                  {report.recommendations.map((rec, idx) => (
                    <li key={idx} className="flex items-start gap-2.5 text-sm text-muted-foreground">
                      <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
                      <span>{rec}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </div>
  );
};
