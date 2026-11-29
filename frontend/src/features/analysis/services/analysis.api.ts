import { api } from '../../../lib/api';
import type { Analysis, AnalysisHistoryItem, AnalysisStatus, Finding, Score, Severity } from '../types/analysis';

const mapBackendStatus = (status: string): AnalysisStatus => {
  switch (status) {
    case 'QUEUED':
    case 'PENDING':
      return 'QUEUED';
    case 'IN_PROGRESS':
      return 'STATIC_ANALYSIS';
    case 'COMPLETED':
      return 'COMPLETED';
    case 'FAILED':
      return 'FAILED';
    case 'CANCELLED':
      return 'CANCELLED';
    default:
      return 'IDLE';
  }
};

const normalizeSeverity = (sev: string): Severity => {
  switch ((sev || '').toUpperCase()) {
    case 'CRITICAL':
      return 'CRITICAL';
    case 'HIGH':
      return 'HIGH';
    case 'MEDIUM':
      return 'MEDIUM';
    case 'LOW':
      return 'LOW';
    default:
      return 'INFO';
  }
};

const mapDetailedReportToAnalysis = (data: any): Analysis => {
  const vulns: any[] = Array.isArray(data.vulnerabilities) ? data.vulnerabilities : [];
  const findings: Finding[] = vulns.map((v, idx) => {
    const severity = normalizeSeverity(v.severity);
    const desc: string = v.description || 'Code issue detected';
    const isSecurity = desc.includes('HARDCODED_SECRET') || severity === 'HIGH' || severity === 'CRITICAL';
    return {
      id: v.id || `finding-${idx}`,
      category: isSecurity ? 'SECURITY' : 'CODE_QUALITY',
      severity,
      priority: severity === 'HIGH' || severity === 'CRITICAL' ? 'MUST_FIX' : severity === 'MEDIUM' ? 'SHOULD_FIX' : 'NICE_TO_HAVE',
      title: v.filePath ? `${v.filePath}${v.lineNumber ? `:${v.lineNumber}` : ''}` : 'Code Finding',
      description: desc,
      filePath: v.filePath || 'Unknown',
      lineNumber: v.lineNumber || undefined,
      confidence: 0.9,
      recommendations: v.suggestedFix
        ? [{ id: `rec-${v.id || idx}`, description: v.suggestedFix }]
        : [],
    };
  });

  const overallScore = typeof data.score === 'number' ? data.score : 0;
  const highCount = findings.filter((f) => f.severity === 'HIGH' || f.severity === 'CRITICAL').length;
  const securityScore = Math.max(20, Math.round(overallScore - highCount * 3));
  const scores: Score[] =
    data.score != null
      ? [
          { category: 'SECURITY', score: securityScore },
          { category: 'CODE_QUALITY', score: Math.round(overallScore) },
        ]
      : [];

  return {
    id: data.jobId || data.id,
    repositoryId: data.repositoryId || '',
    branch: data.branch || 'main',
    commitHash: data.commitSha ? String(data.commitSha).slice(0, 7) : 'HEAD',
    status: mapBackendStatus(data.status),
    overallScore,
    scores,
    findings,
    recommendations: [],
    errorMessage: data.errorMessage,
    metrics:
      data.totalFiles != null || data.totalLines != null
        ? {
            linesOfCode: Number(data.totalLines || 0),
            files: Number(data.totalFiles || 0),
            dependencies: 0,
            languages: {},
            frameworks: [],
            technicalDebt: `${findings.length} issues`,
          }
        : undefined,
    startedAt: data.startedAt || new Date().toISOString(),
    completedAt: data.completedAt,
  };
};

const mapBackendToAnalysis = (data: any): Analysis => {
  return {
    scores: [],
    findings: [],
    recommendations: [],
    overallScore: typeof data.score === 'number' ? data.score : 0,
    commitHash: data.commitSha ? String(data.commitSha).slice(0, 7) : 'HEAD',
    branch: data.branch || 'main',
    id: data.id,
    repositoryId: data.repositoryId,
    status: mapBackendStatus(data.status),
    errorMessage: data.errorMessage,
    startedAt: data.startedAt || data.createdAt || new Date().toISOString(),
    completedAt: data.completedAt,
  };
};

const mapBackendToHistory = (data: any): AnalysisHistoryItem => {
  return {
    id: data.id,
    date: data.createdAt || new Date().toISOString(),
    overallScore: typeof data.score === 'number' ? Math.round(data.score) : 0,
    commitHash: data.commitSha ? String(data.commitSha).slice(0, 7) : 'HEAD',
    branch: data.branch || 'main',
    status: mapBackendStatus(data.status),
  };
};

export const analysisApi = {
  startAnalysis: async (repositoryId: string): Promise<Analysis> => {
    const { data } = await api.post('/analyses/start', { repositoryId });
    return mapBackendToAnalysis(data.data || data);
  },

  getAnalysisStatus: async (jobId: string): Promise<Analysis> => {
    const { data } = await api.get(`/analyses/${jobId}/status`);
    return mapBackendToAnalysis(data.data || data);
  },

  getAnalysisResult: async (jobId: string): Promise<Analysis> => {
    const { data } = await api.get(`/analyses/${jobId}/detailed-report`);
    return mapDetailedReportToAnalysis(data.data || data);
  },

  getAnalysisHistory: async (repositoryId: string): Promise<AnalysisHistoryItem[]> => {
    if (!repositoryId) return [];
    const { data } = await api.get(`/repositories/${repositoryId}/analyses`);
    const items = data.data || data || [];
    return items.map(mapBackendToHistory);
  },

  cancelAnalysis: async (jobId: string): Promise<void> => {
    await api.post(`/analyses/${jobId}/cancel`);
  },
};
