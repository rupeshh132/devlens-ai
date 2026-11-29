import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../../components/ui/card';
import { Button } from '../../../components/ui/button';
import { Input } from '../../../components/ui/input';
import { Progress } from '../../../components/ui/progress';
import { generateRoadmap, updateMilestoneStatus } from '../api/roadmapApi';
import type { Roadmap, RoadmapData, Milestone } from '../types';
import { Loader2, Map as MapIcon, CheckCircle, Circle, Clock, ExternalLink, Info } from 'lucide-react';
import { getApiErrorMessage } from '../../../utils/apiError';
import { toast } from 'sonner';

import { useQueryClient } from '@tanstack/react-query';

const PRESET_ROADMAP_ROLES = [
  'Senior React Developer',
  'Backend Java Engineer',
  'Full Stack Engineer',
  'DevOps & Cloud Engineer',
  'AI / ML Engineer',
];

interface RoadmapViewProps {
  initialRoadmap: Roadmap | null;
  onRoadmapGenerated: (roadmap: Roadmap) => void;
}

export const RoadmapView: React.FC<RoadmapViewProps> = ({ initialRoadmap, onRoadmapGenerated }) => {
  const [searchParams] = useSearchParams();
  const roleParam = searchParams.get('role')?.trim() || '';
  const [isGenerating, setIsGenerating] = useState(false);
  const [updatingIndex, setUpdatingIndex] = useState<number | null>(null);
  const [title, setTitle] = useState(roleParam || initialRoadmap?.title || 'Senior React Developer');
  const [error, setError] = useState<string | null>(null);
  const queryClient = useQueryClient();

  useEffect(() => {
    if (roleParam) {
      setTitle(roleParam);
    } else if (initialRoadmap?.title) {
      setTitle(initialRoadmap.title);
    }
  }, [roleParam, initialRoadmap?.title]);

  const handleGenerate = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const cleanTitle = title.trim();
    if (!cleanTitle) return;
    try {
      setIsGenerating(true);
      setError(null);
      const data = await generateRoadmap({ title: cleanTitle });
      onRoadmapGenerated(data);
      queryClient.invalidateQueries({ queryKey: ['currentUser'] });
    } catch (err: unknown) {
      setError(getApiErrorMessage(err, 'Failed to generate roadmap. Please try again in a moment.'));
    } finally {
      setIsGenerating(false);
    }
  };

  const handleCycleStatus = async (index: number, currentStatus: Milestone['status']) => {
    if (!initialRoadmap?.id) return;
    const safeStatus: Milestone['status'] =
      currentStatus === 'pending' || currentStatus === 'in_progress' || currentStatus === 'completed'
        ? currentStatus
        : 'pending';
    const nextStatus: Milestone['status'] =
      safeStatus === 'pending'
        ? 'in_progress'
        : safeStatus === 'in_progress'
          ? 'completed'
          : 'pending';

    setUpdatingIndex(index);
    try {
      const updated = await updateMilestoneStatus(initialRoadmap.id, index, nextStatus);
      onRoadmapGenerated(updated);
      queryClient.invalidateQueries({ queryKey: ['currentUser'] });
      toast.success(
        nextStatus === 'completed'
          ? 'Milestone completed! (+5 XP)'
          : nextStatus === 'in_progress'
            ? 'Milestone marked in progress'
            : 'Milestone reset to pending'
      );
    } catch (err: unknown) {
      toast.error(getApiErrorMessage(err, 'Failed to update milestone status'));
    } finally {
      setUpdatingIndex(null);
    }
  };

  const parseRoadmap = (roadmap: Roadmap | null): RoadmapData | null => {
    if (!roadmap || !roadmap.roadmapData) return null;
    try {
      const cleaned = roadmap.roadmapData
        .replace(/^```json\s*/i, '')
        .replace(/^```\s*/i, '')
        .replace(/```$/i, '')
        .trim();
      const parsed = JSON.parse(cleaned) as Partial<RoadmapData>;
      const rawMilestones = Array.isArray(parsed?.milestones) ? parsed.milestones : [];
      const milestones: Milestone[] = rawMilestones.map((m, idx) => {
        const status: Milestone['status'] =
          m?.status === 'pending' || m?.status === 'in_progress' || m?.status === 'completed'
            ? m.status
            : 'pending';
        return {
          title: typeof m?.title === 'string' && m.title.trim() ? m.title : `Milestone ${idx + 1}`,
          description: typeof m?.description === 'string' ? m.description : '',
          estimatedTime:
            typeof m?.estimatedTime === 'string' && m.estimatedTime.trim() ? m.estimatedTime : 'Flexible',
          resources: Array.isArray(m?.resources)
            ? m.resources.filter((r): r is string => typeof r === 'string' && r.trim().length > 0)
            : [],
          status,
        };
      });
      return {
        milestones,
        isTemplateFallback: Boolean(parsed?.isTemplateFallback),
      };
    } catch {
      return null;
    }
  };

  const getResourceUrl = (resource: string): string => {
    const urlMatch = resource.match(/https?:\/\/\S+/i);
    if (urlMatch) {
      return urlMatch[0].replace(/[),.;:'"!?]+$/g, '');
    }
    return `https://www.google.com/search?q=${encodeURIComponent(resource)}`;
  };

  const data = parseRoadmap(initialRoadmap);
  const completedCount = data?.milestones?.filter((m) => m.status === 'completed').length || 0;
  const totalMilestones = data?.milestones?.length || 0;
  const progressPercent = totalMilestones > 0 ? Math.round((completedCount / totalMilestones) * 100) : 0;

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MapIcon className="h-5 w-5 text-primary" />
            Generate Dynamic Roadmap
          </CardTitle>
          <CardDescription>
            AI will create a step-by-step learning roadmap tailored to your role, resume, connected repos, and skill gaps.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <form onSubmit={handleGenerate} className="flex flex-col sm:flex-row gap-3">
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Senior React Developer"
              className="flex-1"
            />
            <Button type="submit" disabled={isGenerating || !title.trim()} className="w-full sm:w-auto shrink-0">
              {isGenerating ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : null}
              {initialRoadmap ? 'Regenerate Roadmap' : 'Generate Roadmap'}
            </Button>
          </form>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-muted-foreground mr-1">Popular targets:</span>
            {PRESET_ROADMAP_ROLES.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setTitle(preset)}
                className="text-xs px-2.5 py-1 rounded-full bg-secondary hover:bg-secondary/80 text-secondary-foreground border border-border transition-colors"
              >
                {preset}
              </button>
            ))}
          </div>
          {error && <p className="text-destructive mt-2 text-sm">{error}</p>}
        </CardContent>
      </Card>

      {data && data.isTemplateFallback && (
        <div className="flex items-start gap-2.5 rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-800 dark:text-amber-300">
          <Info className="h-4 w-4 mt-0.5 shrink-0" />
          <span>
            AI generation was temporarily unavailable, so a curated starter roadmap for{' '}
            <strong>{initialRoadmap?.title || title}</strong> is shown below. Click{' '}
            <strong>Regenerate Roadmap</strong> anytime to generate a personalized AI plan.
          </span>
        </div>
      )}

      {data && data.milestones && data.milestones.length > 0 && (
        <div className="space-y-4">
          <Card className="border-border/60 bg-card/60">
            <CardContent className="py-4">
              <div className="flex items-center justify-between text-sm mb-2">
                <span className="font-semibold text-foreground">
                  Roadmap Progress ({completedCount} of {totalMilestones} milestones completed)
                </span>
                <span className="font-bold text-primary">{progressPercent}%</span>
              </div>
              <Progress value={progressPercent} className="h-2" />
            </CardContent>
          </Card>

          <div className="relative border-l-2 border-border ml-4 md:ml-6 space-y-8 mt-6">
            {data.milestones.map((milestone: Milestone, index: number) => (
              <div key={index} className="relative pl-8">
                <button
                  type="button"
                  onClick={() => handleCycleStatus(index, milestone.status)}
                  disabled={updatingIndex === index}
                  title="Click to toggle status (Pending -> In Progress -> Completed)"
                  className="absolute -left-[21px] top-1 bg-background p-1 rounded-full hover:scale-110 transition-transform focus:outline-none focus:ring-2 focus:ring-primary"
                >
                  {updatingIndex === index ? (
                    <Loader2 className="h-8 w-8 text-primary animate-spin bg-background rounded-full" />
                  ) : milestone.status === 'completed' ? (
                    <CheckCircle className="h-8 w-8 text-emerald-500 bg-background rounded-full" />
                  ) : milestone.status === 'in_progress' ? (
                    <Clock className="h-8 w-8 text-primary bg-background rounded-full" />
                  ) : (
                    <Circle className="h-8 w-8 text-muted-foreground bg-background rounded-full" />
                  )}
                </button>
                <Card className="hover:border-primary/50 transition-colors border-border bg-card">
                  <CardHeader>
                    <div className="flex flex-wrap justify-between items-start gap-2">
                      <CardTitle className="text-2xl font-bold tracking-tight">{milestone.title}</CardTitle>
                      <div className="flex items-center gap-2">
                        <Button
                          size="sm"
                          variant={milestone.status === 'completed' ? 'primary' : 'outline'}
                          onClick={() => handleCycleStatus(index, milestone.status)}
                          disabled={updatingIndex === index}
                          className="h-7 text-xs capitalize"
                        >
                          {milestone.status.replace('_', ' ')}
                        </Button>
                        <span className="px-3 py-1 bg-secondary text-secondary-foreground text-xs rounded-full font-semibold border border-border/50 uppercase tracking-wider">
                          {milestone.estimatedTime}
                        </span>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <p className="text-muted-foreground">{milestone.description}</p>
                    
                    {milestone.resources && milestone.resources.length > 0 && (
                      <div className="mt-4 space-y-2">
                        <h4 className="text-sm font-semibold">Suggested Resources:</h4>
                        <ul className="space-y-1.5">
                          {milestone.resources.map((res, idx) => (
                            <li key={idx}>
                              <a
                                href={getResourceUrl(res)}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-sm text-primary hover:underline inline-flex items-center gap-1.5"
                              >
                                {res} <ExternalLink className="h-3.5 w-3.5" />
                              </a>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
