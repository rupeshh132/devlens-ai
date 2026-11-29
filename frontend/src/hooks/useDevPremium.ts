import { useState, useEffect } from 'react';
import { api } from '../lib/api';
import { storage } from '../features/auth/utils/storage';

interface DevPremiumStatus {
  isDevPro: boolean;
  plan: string;
  loading: boolean;
}

export function useDevPremium(): DevPremiumStatus {
  const [status, setStatus] = useState<DevPremiumStatus>({
    isDevPro: false,
    plan: 'FREE',
    loading: true,
  });

  useEffect(() => {
    const token = storage.getToken('access_token');
    if (!token) {
      setStatus({ isDevPro: false, plan: 'FREE', loading: false });
      return;
    }

    api
      .get('/users/me')
      .then((res) => {
        const user = res.data?.data || res.data || {};
        const plan: string = user.subscriptionPlan || user.plan || 'FREE';
        const isAdmin = String(user.role || '').toUpperCase() === 'ADMIN';
        const isDevPro = isAdmin || plan.toUpperCase().includes('PRO');
        setStatus({ isDevPro, plan: isDevPro ? (isAdmin ? 'ADMIN_PRO' : plan) : 'FREE', loading: false });
      })
      .catch(() => {
        setStatus({ isDevPro: false, plan: 'FREE', loading: false });
      });
  }, []);

  return status;
}
