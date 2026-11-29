/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable react-hooks/set-state-in-effect */
import { useQueryClient } from '@tanstack/react-query';
import { useState, useEffect } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import { AnalysisOverview } from '@/features/analysis/components/AnalysisOverview';
import { FindingsExplorer } from '@/features/analysis/components/FindingsExplorer';
import { AnalyticsSection } from '@/features/analysis/components/AnalyticsSection';
import { RecommendationsPanel } from '@/features/analysis/components/RecommendationsPanel';
import { AnalysisHistory } from '@/features/analysis/components/AnalysisHistory';
import { ReportPreview } from '@/features/analysis/components/ReportPreview';
import { CompareAnalyses } from '@/features/analysis/components/CompareAnalyses';
import { AnalysisProgress } from '@/features/analysis/components/AnalysisProgress';
import { useAnalysis } from '@/features/analysis/hooks/useAnalysis';
import { useStartAnalysis } from '@/features/analysis/hooks/useStartAnalysis';
import { useAnalysisStream } from '@/features/analysis/hooks/useAnalysisStream';
import { useCancelAnalysis } from '@/features/analysis/hooks/useCancelAnalysis';
import { useAnalysisHistory } from '@/features/analysis/hooks/useAnalysisHistory';
import { useExportPdf } from '@/features/analysis/hooks/useExportPdf';
import { useRepositories } from '@/features/repositories/hooks/useRepositories';
import { Button } from '@/components/ui/button';
import { FolderGit2 } from 'lucide-react';

import type { Progress as AnalysisProgressType } from '@/features/analysis/types/analysis';
import { toast } from 'sonner';
import { motion } from 'framer-motion';

export function AnalysisDashboard() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { data: repositories = [], isLoading: reposLoading } = useRepositories();

  const paramRepoId = searchParams.get('repoId');
  const activeRepo = repositories.find((r) => r.id === paramRepoId) || repositories[0];
  const repositoryId = activeRepo?.id || '';

  const [jobId, setJobId] = useState<string | undefined>(searchParams.get('jobId') || undefined);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const { history } = useAnalysisHistory(repositoryId);
  const effectiveJobId = jobId || history?.[0]?.id || '';

  const { analysis, isLoading, error } = useAnalysis(effectiveJobId);
  const { progress, isConnectionClosed } = useAnalysisStream(jobId);

  const startMutation = useStartAnalysis();
  const cancelMutation = useCancelAnalysis();
  const exportPdfMutation = useExportPdf();
  const queryClient = useQueryClient();

  useEffect(() => {
    if (isConnectionClosed && progress) {
      setIsAnalyzing(false);
      if (progress.status === 'COMPLETED') {
        toast.success('Analysis completed successfully!');
        queryClient.invalidateQueries({ queryKey: ['currentUser'] });
        queryClient.invalidateQueries({ queryKey: ['analysis', effectiveJobId] });
        queryClient.invalidateQueries({ queryKey: ['dashboard-summary'] });
      } else if (progress.status === 'FAILED') {
        toast.error(`Analysis failed: ${progress.message || 'Unknown error'}`);
      }
    }
  }, [isConnectionClosed, progress?.status, progress, queryClient, effectiveJobId]);

  const handleAnalyze = async () => {
    if (!repositoryId) {
      toast.error('Please add or upload a repository first.');
      navigate('/repositories');
      return;
    }
    try {
      setIsAnalyzing(true);
      const res = await startMutation.mutateAsync(repositoryId);
      setJobId(res.id);
    } catch {
      setIsAnalyzing(false);
    }
  };

  const handleCancel = async () => {
    if (jobId) {
      try {
        await cancelMutation.mutateAsync(jobId);
        setIsAnalyzing(false);
      } catch {
        // error handled in hook
      }
    }
  };

  const handleDownloadReport = async () => {
    if (!analysis?.id) return;
    try {
      await exportPdfMutation.mutateAsync(analysis.id);
      toast.success('Report downloaded successfully');
    } catch {
      toast.error('Failed to download report');
    }
  };

  if (reposLoading || (effectiveJobId && isLoading && !isAnalyzing)) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-indigo-500"></div>
      </div>
    );
  }

  if (!repositoryId) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center space-y-4">
        <FolderGit2 className="h-12 w-12 text-muted-foreground" />
        <h2 className="text-2xl font-bold text-foreground">No Repositories Connected</h2>
        <p className="text-muted-foreground max-w-md">
          Connect a GitHub repository or upload a local .zip archive first to view code analysis reports.
        </p>
        <Button asChild>
          <Link to="/repositories">Go to Repositories</Link>
        </Button>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-950/50 border border-red-900 rounded-lg p-6 text-center max-w-lg mx-auto mt-12">
        <h3 className="text-xl font-semibold text-red-200 mb-2">Error Loading Dashboard</h3>
        <p className="text-red-300/80 mb-4">{error.message}</p>
        <button 
          onClick={() => window.location.reload()}
          className="px-4 py-2 bg-red-900/50 hover:bg-red-900 text-red-100 rounded transition-colors"
        >
          Try Again
        </button>
      </div>
    );
  }

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      className="container mx-auto px-4 py-8 max-w-7xl"
    >
      {isAnalyzing ? (
        <AnalysisProgress 
          progress={progress as AnalysisProgressType} 
          startedAt={analysis?.startedAt || new Date().toISOString()} 
          onCancel={handleCancel}
          onRetry={handleAnalyze}
          queuePosition={progress?.status === 'QUEUED' ? 1 : 0}
        />
      ) : (
        <div className="space-y-8">
          <AnalysisOverview 
            analysis={analysis}
            repositoryName={activeRepo?.name}
            branch={activeRepo?.branch || 'main'}
            progress={progress as AnalysisProgressType}
            onAnalyze={handleAnalyze}
            onCancel={handleCancel}
            onDownloadReport={handleDownloadReport}
            onViewReport={() => analysis?.id ? navigate(`/analysis/${analysis.id}`) : toast.info('No report available yet')}
            onViewHistory={() => document.getElementById('analysis-history')?.scrollIntoView({ behavior: 'smooth' })}
            isAnalyzing={isAnalyzing}
          />
          {analysis && analysis.findings && analysis.findings.length > 0 && (
            <>
              <FindingsExplorer findings={analysis.findings} />
              <AnalyticsSection analysis={analysis} history={history} />
            </>
          )}

          {analysis && analysis.recommendations && analysis.recommendations.length > 0 && (
            <RecommendationsPanel recommendations={analysis.recommendations} />
          )}

          {analysis && (
            <div id="analysis-history" className="space-y-8">
              <AnalysisHistory initialHistory={history} />
              <ReportPreview analysis={analysis} />
              <CompareAnalyses baseAnalysis={analysis as any} targetAnalysis={analysis as any} history={history} />
            </div>
          )}
        </div>
      )}
    </motion.div>
  );
}
