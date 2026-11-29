export interface Vulnerability {
  id: string;
  filePath: string;
  lineNumber: number;
  severity: 'HIGH' | 'MEDIUM' | 'LOW' | 'INFO';
  description: string;
  suggestedFix: string;
}

export interface AnalysisReport {
  jobId: string;
  repositoryId?: string;
  repositoryName?: string;
  branch?: string;
  status?: string;
  errorMessage?: string;
  score: number | null;
  summary: string | null;
  commitSha?: string | null;
  totalFiles?: number | null;
  totalLines?: number | null;
  aiTokensUsed?: number | null;
  analysisMode?: string | null;
  vulnerabilities: Vulnerability[];
}
