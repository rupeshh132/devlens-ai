import { describe, it, expect, beforeEach } from 'vitest';
import { getQuestionForDate, normalizeTargetClass } from '../dailyQuestionService';
import { getStreakData, getStreakStorageKey, getTodayDateString } from '../lockerStorage';

describe('dailyQuestionService & lockerStorage streak guardrails', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('normalizes grade and competitive exam strings deterministically', () => {
    expect(normalizeTargetClass('Class 9')).toBe('Class 9');
    expect(normalizeTargetClass('9th Foundation')).toBe('Class 9');
    expect(normalizeTargetClass('matric')).toBe('Class 10');
    expect(normalizeTargetClass('JEE Mains 2026')).toBe('JEE Mains');
    expect(normalizeTargetClass('IIT JEE Advanced')).toBe('JEE Advanced');
    expect(normalizeTargetClass('NEET UG Medical')).toBe('NEET UG');
    expect(normalizeTargetClass(undefined)).toBe('Class 11');
  });

  it('returns deterministic daily questions per date and class track', () => {
    const qDay1 = getQuestionForDate('2026-12-07', 'Class 10');
    const qDay1Repeat = getQuestionForDate('2026-12-07', 'Class 10');
    const qDay2 = getQuestionForDate('2026-12-08', 'Class 10');

    expect(qDay1.id).toBe(qDay1Repeat.id);
    expect(qDay1.id).not.toBe(qDay2.id);
  });

  it('never marks solvedToday true unless lastSolvedDate equals today', () => {
    const fresh = getStreakData();
    expect(fresh.streak).toBe(0);
    expect(fresh.solvedToday).toBe(false);

    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(2, '0')}-${String(yesterday.getDate()).padStart(2, '0')}`;

    localStorage.setItem(
      getStreakStorageKey(),
      JSON.stringify({
        streak: 4,
        longestStreak: 4,
        lastSolvedDate: yesterdayStr,
        totalSolved: 4,
        activityHistory: { [yesterdayStr]: { date: yesterdayStr, status: 'SOLVED', xpEarned: 25 } },
      })
    );

    const nextDayState = getStreakData();
    expect(nextDayState.streak).toBe(4);
    expect(nextDayState.solvedToday).toBe(false);

    const todayStr = getTodayDateString();
    localStorage.setItem(
      getStreakStorageKey(),
      JSON.stringify({
        streak: 5,
        longestStreak: 5,
        lastSolvedDate: todayStr,
        totalSolved: 5,
        activityHistory: { [todayStr]: { date: todayStr, status: 'SOLVED', xpEarned: 25 } },
      })
    );
    expect(getStreakData().solvedToday).toBe(true);
  });

  it('isolates streak storage keys per authenticated student email', () => {
    localStorage.setItem('learn_user_email', 'Alice@Example.com');
    const aliceKey = getStreakStorageKey();

    localStorage.setItem('learn_user_email', 'bob@example.com');
    const bobKey = getStreakStorageKey();

    expect(aliceKey).toBe('preplens_pyq_streak_alice@example.com');
    expect(bobKey).toBe('preplens_pyq_streak_bob@example.com');
    expect(aliceKey).not.toBe(bobKey);
  });
});
