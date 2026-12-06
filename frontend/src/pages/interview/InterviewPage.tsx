import React, { useState, useEffect } from 'react';
import { PageHeader } from '../../components/layout/PageHeader';
import { InterviewSimulator } from '../../features/interview/components/InterviewSimulator';
import { getLatestInterview } from '../../features/interview/api/interviewApi';
import type { InterviewSession } from '../../features/interview/types';
import { DashboardWorkspaceSkeleton } from '@/components/ui/PageSkeletons';

export const InterviewPage: React.FC = () => {
  const [session, setSession] = useState<InterviewSession | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchLatestSession = async () => {
      try {
        const data = await getLatestInterview();
        setSession(data);
      } catch {
        console.log('No existing interview session found');
      } finally {
        setIsLoading(false);
      }
    };
    fetchLatestSession();
  }, []);

  const handleSessionGenerated = (newSession: InterviewSession) => {
    setSession(newSession);
  };

  return (
    <div className="space-y-4 pb-24">
      <PageHeader 
        title="Mock Interview" 
        description="Practice with curated role interviews & LeetCode-style DSA test series tailored to your goals."
        className="pb-2"
      />

      {isLoading ? (
        <DashboardWorkspaceSkeleton statCount={3} />
      ) : (
        <InterviewSimulator 
          initialSession={session} 
          onSessionGenerated={handleSessionGenerated} 
        />
      )}
    </div>
  );
};
