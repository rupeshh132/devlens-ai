/* eslint-disable @typescript-eslint/no-explicit-any */
import { api } from '../../../lib/api';
import type { RepositoryDetails, RepositoryStatus } from '../types';

export interface CreateRepositoryPayload {
  name: string;
  owner: string;
  url: string;
  branch: string;
  visibility: 'PUBLIC' | 'PRIVATE';
  provider: 'GITHUB';
}

export interface UpdateRepositoryPayload {
  name?: string;
  branch?: string;
  visibility?: 'PUBLIC' | 'PRIVATE';
  status?: 'ACTIVE' | 'INACTIVE' | 'DELETED';
}

const formatDate = (isoString: string | null | undefined): string => {
  if (!isoString) return 'N/A';
  try {
    return new Date(isoString).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return 'N/A';
  }
};

const deriveRepositoryStatus = (raw: any): RepositoryStatus => {
  const backendRepoStatus: string = raw.status || 'ACTIVE';
  if (backendRepoStatus === 'DELETED') return 'Critical';

  const jobStatus: string | null | undefined = raw.lastAnalysisStatus;
  if (jobStatus === 'QUEUED' || jobStatus === 'IN_PROGRESS') return 'Analyzing';
  if (jobStatus === 'FAILED') return 'Critical';
  if (jobStatus === 'CANCELLED') return 'Warning';
  if (jobStatus === 'COMPLETED') {
    const score = raw.lastAnalysisScore;
    if (score == null) return 'Healthy';
    if (score >= 80) return 'Healthy';
    if (score >= 50) return 'Warning';
    return 'Critical';
  }
  if (!raw.lastAnalyzedAt) return 'Pending';
  return backendRepoStatus === 'INACTIVE' ? 'Warning' : 'Healthy';
};

const mapBackendToFrontend = (data: unknown): RepositoryDetails => {
  const raw = data as any;

  return {
    id: raw.id,
    name: raw.name,
    owner: raw.owner,
    visibility: raw.visibility === 'PUBLIC' ? 'Public' : 'Private',
    provider: raw.provider === 'LOCAL' ? 'LOCAL' : 'GITHUB',
    language: raw.language || 'Unknown',
    stars: raw.stars ?? 0,
    lastUpdated: formatDate(raw.updatedAt),
    lastAnalysis: formatDate(raw.lastAnalyzedAt),
    score: raw.lastAnalysisScore ?? 0,
    status: deriveRepositoryStatus(raw),
    description: raw.description || '',
    branches: raw.branches ?? 1,
    isFavorite: raw.isFavorite ?? false,
    url: raw.url,
    branch: raw.branch,
  };
};

export const repositoryApi = {
  getRepositories: async (): Promise<RepositoryDetails[]> => {
    const { data } = await api.get('/repositories');
    const items = data.content || data.data?.content || data.data || (Array.isArray(data) ? data : []);
    return items.map(mapBackendToFrontend);
  },

  getRepository: async (id: string): Promise<RepositoryDetails> => {
    const { data } = await api.get(`/repositories/${id}`);
    return mapBackendToFrontend(data.data || data);
  },

  createRepository: async (payload: CreateRepositoryPayload): Promise<RepositoryDetails> => {
    const { data } = await api.post('/repositories', payload);
    return mapBackendToFrontend(data.data || data);
  },

  uploadArchive: async (file: File, name?: string): Promise<RepositoryDetails> => {
    const formData = new FormData();
    formData.append('file', file);
    if (name && name.trim()) {
      formData.append('name', name.trim());
    }
    const { data } = await api.post('/repositories/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return mapBackendToFrontend(data.data || data);
  },

  updateRepository: async (id: string, payload: UpdateRepositoryPayload): Promise<RepositoryDetails> => {
    const { data } = await api.put(`/repositories/${id}`, payload);
    return mapBackendToFrontend(data.data || data);
  },

  deleteRepository: async (id: string): Promise<void> => {
    await api.delete(`/repositories/${id}`);
  },

  syncRepository: async (id: string): Promise<RepositoryDetails> => {
    const { data } = await api.post(`/repositories/${id}/sync`);
    return mapBackendToFrontend(data.data || data);
  }
};
