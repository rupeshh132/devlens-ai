import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';

export const useRepositoryAnalyses = (repositoryId: string) => {
  return useQuery({
    queryKey: ['repository-analyses', repositoryId],
    queryFn: async () => {
      const { data } = await api.get(`/repositories/${repositoryId}/analyses`);
      return data;
    },
    enabled: !!repositoryId,
    refetchInterval: (query) => {
      const items = query.state.data;
      return Array.isArray(items) &&
        items.some((a: { status?: string }) => a.status === 'QUEUED' || a.status === 'IN_PROGRESS')
        ? 3000
        : false;
    },
  });
};
