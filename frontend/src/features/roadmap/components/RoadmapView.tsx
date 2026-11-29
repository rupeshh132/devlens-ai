import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../../components/ui/card';
import { Button } from '../../../components/ui/button';
import { Input } from '../../../components/ui/input';
import { Progress } from '../../../components/ui/progress';
import { generateRoadmap, updateMilestoneStatus } from '../api/roadmapApi';
import type { Roadmap, RoadmapData, Milestone } from '../types';
import { Loader2, Map as MapIcon, CheckCircle, Circle, Clock, ExternalLink } from 'lucide-react';
import { getApiErrorMessage } from '../../../utils/apiError';
import { toast } from 'sonner';

import { useQueryClient } from '@tanstack/react-query';

interface RoadmapViewProps {
  initialRoadmap: Roadmap | null;
  onRoadmapGenerated: (roadmap: Roadmap) => void;
}

export const RoadmapView: React.FC<RoadmapViewProps> = ({ initialRoadmap, onRoadmapGenerated }) => {
  const [isGenerating, setIsGenerating] = useState(false);
  const [updatingIndex, setUpdatingIndex] = useState<number | null>(null);
  const [title, setTitle] = useState(initialRoadmap?.title || 'Senior React Developer');
  const [error, setError] = useState<string | null>(null);
  const queryClient = useQueryClient();

  const handleGenerate = async () => {
    if (!title.trim()) return;
    try {
      setIsGenerating(true);
      setError(null);
      const data = await generateRoadmap({ title });
      onRoadmapGenerated(data);
      queryClient.invalidateQueries({ queryKey: ['currentUser'] });
    } catch (err: unknown) {
      setError(getApiErrorMessage(err, 'Failed to generate roadmap. Ensure you have run a skill gap analysis first.'));
    } finally {
      setIsGenerating(false);
    }
  };

  const handleCycleStatus = async (index: number, currentStatus: Milestone['status']) => {
    if (!initialRoadmap?.id) return;
    const nextStatus: Milestone['status'] =
      currentStatus === 'pending'
        ? 'in_progress'
        : currentStatus === 'in_progress'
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
      const cleaned = roadmap.roadmapData.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
      return JSON.parse(cleaned) as RoadmapData;
    } catch {
      return null;
    }
  };

  const getResourceUrl = (resource: string): string => {
    const urlMatch = resource.match(/https?:\/\/\S+/i);
    if (urlMatch) return urlMatch[0];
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
            AI will create a step-by-step learning roadmap tailored to your role and skill profile.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col sm:flex-row gap-4">
            <Input 
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Master React and Node.js"
              className="max-w-md w-full"
            />
            <Button onClick={handleGenerate} disabled={isGenerating || !title.trim()} className="w-full sm:w-auto">
              {isGenerating ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : null}
              {initialRoadmap ? 'Regenerate Roadmap' : 'Generate Roadmap'}
            </Button>
          </div>
          {error && <p className="text-destructive mt-2 text-sm">{error}</p>}
        </CardContent>
      </Card>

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
