import { useMutation, useQueryClient } from '@tanstack/react-query';
import { authApi } from '../services/auth.api';
import { clearAllAuthSessionStorage } from '../../../lib/learn-api';

export const useLogout = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => authApi.logout(),
    onSettled: () => {
      clearAllAuthSessionStorage();
      queryClient.setQueryData(['currentUser'], null);
      queryClient.clear();
      window.location.replace('/login');
    },
  });
};
