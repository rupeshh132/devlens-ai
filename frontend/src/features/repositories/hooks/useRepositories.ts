import { useQuery } from '@tanstack/react-query';
import { repositoryApi } from '../services/repository.api';

export const useRepositories = () => {
  return useQuery({
    queryKey: ['repositories'],
    queryFn: () => repositoryApi.getRepositories(),
    refetchInterval: (query) => {
      const repos = query.state.data;
      return Array.isArray(repos) && repos.some((r) => r.status === 'Analyzing') ? 3000 : false;
    },
  });
};
