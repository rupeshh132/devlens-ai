import React from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from '../../../components/ui/card';
import { Button } from '../../../components/ui/button';
import type { SkillGapAnalysis, GapReport, ProjectIdea } from '../types';
import { Code, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';

interface ProjectRecommenderProps {
  analysis: SkillGapAnalysis | null;
}

export const ProjectRecommender: React.FC<ProjectRecommenderProps> = ({ analysis }) => {
  if (!analysis || !analysis.gapReport) return null;

  let report: Partial<GapReport>;
  try {
    const cleaned = analysis.gapReport
      .replace(/^```json\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/```$/i, '')
      .trim();
    report = JSON.parse(cleaned) as Partial<GapReport>;
  } catch {
    return null;
  }

  const projectIdeas = Array.isArray(report.projectIdeas) ? report.projectIdeas : [];
  if (projectIdeas.length === 0) {
    return null;
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight mb-2">Recommended Projects</h2>
        <p className="text-muted-foreground">
          Build these tailored projects to bridge your skill gaps and improve your resume for the {analysis.targetRole} role.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {projectIdeas.map((project: ProjectIdea, index: number) => (
          <Card key={index} className="flex flex-col h-full hover:border-primary/50 transition-colors">
            <CardHeader>
              <CardTitle className="text-xl leading-tight">{project.title}</CardTitle>
            </CardHeader>
            <CardContent className="flex-1">
              <p className="text-sm text-muted-foreground mb-6">
                {project.description}
              </p>
              
              <div className="space-y-2">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1">
                  <Code className="h-3 w-3" />
                  Targeted Skills
                </h4>
                <div className="flex flex-wrap gap-2">
                  {(Array.isArray(project.skillsTargeted) ? project.skillsTargeted : []).map((skill, sIdx) => (
                    <span key={`${skill}-${sIdx}`} className="px-3 py-1 bg-secondary text-secondary-foreground text-xs font-medium rounded-full border border-border/50">
                      {skill}
                    </span>
                  ))}
                </div>
              </div>
            </CardContent>
            <CardFooter>
              <Button variant="outline" className="w-full group" asChild>
                <Link to={`/roadmap?role=${encodeURIComponent(project.title || analysis.targetRole || '')}`}>
                  Build With Roadmap <ArrowRight className="ml-2 h-4 w-4 group-hover:translate-x-1 transition-transform" />
                </Link>
              </Button>
            </CardFooter>
          </Card>
        ))}
      </div>
    </div>
  );
};
