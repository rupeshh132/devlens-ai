import React, { useState, useEffect } from 'react';
import { PageHeader } from '../../components/layout/PageHeader';
import { RoadmapView } from '../../features/roadmap/components/RoadmapView';
import { getLatestRoadmap } from '../../features/roadmap/api/roadmapApi';
import type { Roadmap } from '../../features/roadmap/types';
import { DashboardWorkspaceSkeleton } from '@/components/ui/PageSkeletons';

export const RoadmapPage: React.FC = () => {
  const [roadmap, setRoadmap] = useState<Roadmap | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchLatestRoadmap = async () => {
      try {
        const data = await getLatestRoadmap();
        setRoadmap(data);
      } catch {
        console.log('No existing roadmap found');
      } finally {
        setIsLoading(false);
      }
    };
    fetchLatestRoadmap();
  }, []);

  const handleRoadmapGenerated = (newRoadmap: Roadmap) => {
    setRoadmap(newRoadmap);
  };

  return (
    <div className="space-y-10">
      <PageHeader 
        title="Dynamic Roadmap" 
        description="Your personalized step-by-step learning journey to bridge skill gaps and master your target role."
      />

      {isLoading ? (
        <DashboardWorkspaceSkeleton statCount={3} />
      ) : (
        <div className="max-w-4xl mx-auto space-y-10">
          <RoadmapView initialRoadmap={roadmap} onRoadmapGenerated={handleRoadmapGenerated} />
        </div>
      )}
    </div>
  );
};
