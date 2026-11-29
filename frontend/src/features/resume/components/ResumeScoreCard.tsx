import React from 'react';
import type { Resume } from '../types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../../components/ui/card';
import { CheckCircle, AlertTriangle, Lightbulb, GitBranch } from 'lucide-react';
import { Progress } from '../../../components/ui/progress';
import { Link } from 'react-router-dom';

interface ResumeScoreCardProps {
  resume: Resume;
}

export const ResumeScoreCard: React.FC<ResumeScoreCardProps> = ({ resume }) => {
  const getScoreColor = (score: number) => {
    if (score >= 80) return 'text-green-500';
    if (score >= 60) return 'text-amber-500';
    return 'text-red-500';
  };

  let suggestions: string[] = [];
  try {
    if (resume.suggestions) {
      const parsed = JSON.parse(resume.suggestions);
      if (Array.isArray(parsed)) {
        suggestions = parsed.map((item) => String(item));
      }
    }
  } catch {
    suggestions = [];
  }

  const hasGithubCrossRef = Boolean(resume.githubLanguages && resume.verifiedSkillsMatch != null);
  const progressValue = hasGithubCrossRef
    ? Math.round(resume.verifiedSkillsMatch || 0)
    : Math.round(resume.atsScore || 0);
  const matchLabel = hasGithubCrossRef
    ? progressValue >= 75
      ? `Strong (${progressValue}%)`
      : progressValue >= 45
        ? `Moderate (${progressValue}%)`
        : `Low (${progressValue}%)`
    : `${progressValue}/100`;

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Resume Analysis Results</CardTitle>
          <CardDescription>File: {resume.fileName}</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col md:flex-row items-center md:items-start gap-8">
            {/* Score Circle */}
            <div className="flex flex-col items-center justify-center p-6 bg-card rounded-full w-48 h-48 border-8 border-border relative">
              <span className="text-sm font-semibold tracking-wider uppercase text-muted-foreground mb-1">ATS Score</span>
              <span className={`text-6xl font-black tracking-tighter ${getScoreColor(resume.atsScore || 0)}`}>
                {resume.atsScore || 0}
              </span>
              <span className="text-xs font-bold text-muted-foreground mt-1">/ 100</span>
            </div>

            {/* Overview */}
            <div className="flex-1 space-y-4">
              <h3 className="text-lg font-medium">Quick Overview</h3>
              {hasGithubCrossRef ? (
                <p className="text-sm text-muted-foreground">
                  Cross-referenced against your connected repositories (<span className="font-semibold text-foreground">{resume.githubLanguages}</span>).
                  {resume.atsScore && resume.atsScore >= 80
                    ? ' Your resume structure and keywords align well with your active codebase stack.'
                    : ' Consider highlighting more quantified impact from these repositories.'}
                </p>
              ) : (
                <p className="text-sm text-muted-foreground">
                  ATS readability and keyword analysis complete.{' '}
                  <Link to="/repositories" className="text-primary font-medium hover:underline inline-flex items-center gap-1">
                    <GitBranch className="w-3.5 h-3.5" />
                    Connect a repository
                  </Link>{' '}
                  to cross-reference your resume skills against actual project languages.
                </p>
              )}

              <div className="space-y-2 mt-4">
                <div className="flex items-center justify-between text-sm">
                  <span className="flex items-center">
                    <CheckCircle className="w-4 h-4 text-emerald-500 mr-2" />
                    {hasGithubCrossRef ? 'GitHub Stack Match' : 'ATS Readiness'}
                  </span>
                  <span className="font-medium">{matchLabel}</span>
                </div>
                <Progress value={progressValue} className="h-2" indicatorClassName="bg-emerald-500" />
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {suggestions.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Lightbulb className="w-5 h-5 mr-2 text-yellow-500" />
              AI Suggestions for Improvement
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-3">
              {suggestions.map((suggestion, idx) => (
                <li key={idx} className="flex items-start bg-amber-500/10 p-4 rounded-xl border border-amber-500/20">
                  <AlertTriangle className="w-5 h-5 text-amber-600 mr-3 flex-shrink-0 mt-0.5" />
                  <span className="text-sm font-medium text-foreground">{suggestion}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}
    </div>
  );
};
