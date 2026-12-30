import axios from 'axios';

// Ensure base URL cleanly resolves to /api/v1/learn
const rawApiUrl = import.meta.env.VITE_API_URL || 'http://localhost:8081/api/v1';
const baseUrlClean = rawApiUrl.replace(/\/+$/, '');
const learnBaseUrl = baseUrlClean.endsWith('/learn')
  ? baseUrlClean
  : baseUrlClean.endsWith('/api/v1')
  ? `${baseUrlClean}/learn`
  : `${baseUrlClean}/api/v1/learn`;

export const learnApi = axios.create({
  baseURL: learnBaseUrl,
  timeout: 25000,
  headers: {
    'Content-Type': 'application/json',
  },
});

learnApi.interceptors.request.use((config) => {
  const token =
    localStorage.getItem('learn_token') ||
    localStorage.getItem('token') ||
    localStorage.getItem('preplens_access_token') ||
    sessionStorage.getItem('token');

  if (token && config.headers) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Shared deduplicated profile cache to prevent concurrent/repeated /profile storms across layout & pages
const PROFILE_CACHE_TTL_MS = 30_000;
let cachedProfileData: any = null;
let cachedProfileExpiresAt = 0;
let cachedProfileToken: string | null = null;
let inFlightProfilePromise: Promise<any> | null = null;

const PROFILE_SNAPSHOT_KEY = 'learn_profile_snapshot_v1';

export function getLearnAuthToken(): string | null {
  if (typeof window === 'undefined') return null;
  return (
    localStorage.getItem('learn_token') ||
    localStorage.getItem('token') ||
    localStorage.getItem('preplens_access_token') ||
    sessionStorage.getItem('token')
  );
}

export function readCachedLearnProfileSnapshot(): any | null {
  try {
    const token = getLearnAuthToken();
    if (!token) return null;
    const raw = localStorage.getItem(PROFILE_SNAPSHOT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && parsed.token === token && parsed.data) {
      return parsed.data;
    }
  } catch {
    // ignore corrupted snapshot
  }
  return null;
}

export function invalidateLearnProfileCache() {
  cachedProfileData = null;
  cachedProfileExpiresAt = 0;
  cachedProfileToken = null;
  inFlightProfilePromise = null;
  if (typeof window !== 'undefined') {
    localStorage.removeItem(PROFILE_SNAPSHOT_KEY);
  }
}

export interface LearnSubscriptionStatus {
  isPaid: boolean;
  isExpired: boolean;
  planName: string;
  previousPlan: string | null;
  subscribedUntil: string | null;
}

export function resolveLearnSubscriptionStatus(data: any): LearnSubscriptionStatus {
  const rawPlan =
    typeof data?.subscriptionPlan === 'string' && data.subscriptionPlan.trim()
      ? data.subscriptionPlan.trim()
      : 'FREE';
  const hasNonFreeName = rawPlan.toUpperCase() !== 'FREE';
  const subscribedUntil =
    typeof data?.subscribedUntil === 'string' && data.subscribedUntil.trim()
      ? data.subscribedUntil.trim()
      : null;

  const untilMs = subscribedUntil ? new Date(subscribedUntil).getTime() : null;
  const hasValidExpiry =
    untilMs !== null
      ? !Number.isNaN(untilMs) && untilMs > Date.now()
      : rawPlan.toUpperCase() === 'LIFETIME';

  const backendPaidFlag = data?.paidUser ?? data?.isPaidUser;
  const isPaid =
    typeof backendPaidFlag === 'boolean'
      ? backendPaidFlag
      : hasNonFreeName && hasValidExpiry;

  const isExpired =
    !isPaid &&
    hasNonFreeName &&
    (untilMs === null || Number.isNaN(untilMs) || untilMs <= Date.now());

  return {
    isPaid,
    isExpired,
    planName: isPaid ? rawPlan : 'FREE',
    previousPlan: isPaid ? null : hasNonFreeName ? rawPlan : null,
    subscribedUntil,
  };
}

export function readLocalLearnSubscriptionStatus(): LearnSubscriptionStatus {
  if (typeof window === 'undefined') {
    return { isPaid: false, isExpired: false, planName: 'FREE', previousPlan: null, subscribedUntil: null };
  }
  const snapshot = readCachedLearnProfileSnapshot();
  if (snapshot) {
    return resolveLearnSubscriptionStatus(snapshot);
  }
  return resolveLearnSubscriptionStatus({
    subscriptionPlan: localStorage.getItem('learn_subscription_plan') || 'FREE',
    subscribedUntil: localStorage.getItem('learn_subscribed_until') || null,
  });
}

export function syncLearnSubscriptionStorage(status: LearnSubscriptionStatus) {
  if (typeof window === 'undefined') return;
  localStorage.setItem('learn_subscription_plan', status.isPaid ? status.planName : 'FREE');
  if (status.subscribedUntil) {
    localStorage.setItem('learn_subscribed_until', status.subscribedUntil);
  } else {
    localStorage.removeItem('learn_subscribed_until');
  }
}

export function clearLearnSubscriptionStorage() {
  invalidateLearnProfileCache();
  if (typeof window === 'undefined') return;
  localStorage.removeItem('learn_subscription_plan');
  localStorage.removeItem('learn_subscribed_until');
}

const AUTH_LOCAL_STORAGE_KEYS = [
  'learn_token',
  'token',
  'preplens_access_token',
  'learn_user_email',
  'learn_user_name',
  'learn_user_phone',
  'learn_study_plan',
  'learn_exam_goal',
  'learn_target_exam_date',
  'learn_subscription_plan',
  'learn_subscribed_until',
  'dismissed_phone_banner',
  'preplens_active_focus_session',
  'preplens_user',
  'user',
] as const;

export function clearAllAuthSessionStorage() {
  clearLearnSubscriptionStorage();
  if (typeof window === 'undefined') return;
  AUTH_LOCAL_STORAGE_KEYS.forEach((key) => {
    try {
      localStorage.removeItem(key);
    } catch {
      // ignore
    }
  });
  try {
    sessionStorage.removeItem('token');
    sessionStorage.removeItem('learn_token');
  } catch {
    // ignore
  }
}

export async function fetchLearnProfileCached(forceRefresh = false): Promise<any> {
  const token =
    localStorage.getItem('learn_token') ||
    localStorage.getItem('token') ||
    localStorage.getItem('preplens_access_token') ||
    sessionStorage.getItem('token');

  if (!token) {
    invalidateLearnProfileCache();
    return null;
  }

  if (cachedProfileToken !== token) {
    invalidateLearnProfileCache();
    cachedProfileToken = token;
  }

  if (!forceRefresh && cachedProfileData && Date.now() < cachedProfileExpiresAt) {
    return cachedProfileData;
  }

  if (inFlightProfilePromise) {
    return inFlightProfilePromise;
  }

  inFlightProfilePromise = learnApi
    .get('/profile')
    .then((res) => {
      cachedProfileData = res.data;
      cachedProfileExpiresAt = Date.now() + PROFILE_CACHE_TTL_MS;
      try {
        localStorage.setItem(PROFILE_SNAPSHOT_KEY, JSON.stringify({ token, data: res.data }));
      } catch {
        // ignore storage quota errors
      }
      return res.data;
    })
    .finally(() => {
      inFlightProfilePromise = null;
    });

  return inFlightProfilePromise;
}
