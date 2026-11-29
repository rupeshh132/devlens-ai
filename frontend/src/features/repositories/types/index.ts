export type RepositoryVisibility = 'Public' | 'Private';
export type RepositoryStatus = 'Healthy' | 'Warning' | 'Critical' | 'Analyzing' | 'Pending';
export type RepositoryProvider = 'GITHUB' | 'LOCAL';

export interface RepositoryDetails {
  id: string;
  name: string;
  owner: string;
  visibility: RepositoryVisibility;
  provider?: RepositoryProvider;
  language: string;
  stars: number;
  lastUpdated: string;
  lastAnalysis: string;
  score: number;
  status: RepositoryStatus;
  description: string;
  branches: number;
  isFavorite: boolean;
  url?: string;
  branch?: string;
}

export interface CommitInfo {
  id: string;
  message: string;
  author: string;
  date: string;
}
