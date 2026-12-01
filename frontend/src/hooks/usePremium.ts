import { useState, useEffect } from 'react';
import {
  fetchLearnProfileCached,
  getLearnAuthToken,
  readLocalLearnSubscriptionStatus,
  resolveLearnSubscriptionStatus,
  syncLearnSubscriptionStorage,
} from '../lib/learn-api';

interface PremiumStatus {
  isPremium: boolean;
  plan: string; // 'FREE' | 'CLASS_9_10' etc.
  subscribedUntil: string | null;
  loading: boolean;
}

export function usePremium(): PremiumStatus {
  const initialLocal = readLocalLearnSubscriptionStatus();
  const hasCachedPlan =
    typeof window !== 'undefined' && localStorage.getItem('learn_subscription_plan') !== null;

  const [status, setStatus] = useState<PremiumStatus>({
    isPremium: initialLocal.isPaid,
    plan: initialLocal.planName,
    subscribedUntil: initialLocal.subscribedUntil,
    // If plan is already cached locally, don't block UI behind a loading spinner while refreshing in background
    loading: !hasCachedPlan,
  });

  useEffect(() => {
    let active = true;
    const token = getLearnAuthToken();
    if (!token) {
      setStatus({ isPremium: false, plan: 'FREE', subscribedUntil: null, loading: false });
      return;
    }

    fetchLearnProfileCached()
      .then((data) => {
        if (!active) return;
        const resolved = resolveLearnSubscriptionStatus(data);
        syncLearnSubscriptionStorage(resolved);
        setStatus({
          isPremium: resolved.isPaid,
          plan: resolved.planName,
          subscribedUntil: resolved.subscribedUntil,
          loading: false,
        });
      })
      .catch(() => {
        if (!active) return;
        const fallback = readLocalLearnSubscriptionStatus();
        setStatus({
          isPremium: fallback.isPaid,
          plan: fallback.planName,
          subscribedUntil: fallback.subscribedUntil,
          loading: false,
        });
      });

    return () => {
      active = false;
    };
  }, []);

  return status;
}
