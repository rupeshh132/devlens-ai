import { useMutation, useQueryClient } from '@tanstack/react-query';
import { authApi } from '../services/auth.api';
import { clearLearnSubscriptionStorage } from '../../../lib/learn-api';

export const useLogout = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => authApi.logout(),
    onSettled: () => {
      clearLearnSubscriptionStorage();
      localStorage.removeItem('preplens_access_token');
      localStorage.removeItem('learn_study_plan');
      localStorage.removeItem('learn_exam_goal');
      queryClient.setQueryData(['currentUser'], null);
      queryClient.clear();
      window.location.href = '/login';
    },
  });
};
