import { useMutation, useQueryClient } from '@tanstack/react-query';
import { repositoryApi } from '../services/repository.api';
import { toast } from 'sonner';

export const useSyncRepository = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => repositoryApi.syncRepository(id),
    onSuccess: (updatedRepo) => {
      toast.success('Repository metadata synced with GitHub');
      if (updatedRepo?.id) {
        queryClient.setQueryData(['repository', updatedRepo.id], updatedRepo);
      }
      queryClient.invalidateQueries({ queryKey: ['repositories'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-summary'] });
    },
    onError: (error: Error | unknown) => {
      const err = error as { response?: { data?: { message?: string } } };
      toast.error(err.response?.data?.message || 'Failed to sync repository metadata');
    },
  });
};
