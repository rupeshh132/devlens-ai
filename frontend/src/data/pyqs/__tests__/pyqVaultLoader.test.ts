import { describe, it, expect } from 'vitest';
import { loadPyqVault, normalizeSubjectKey } from '../pyqVaultLoader';

describe('pyqVaultLoader subject-split optimization', () => {
  it('normalizes subject aliases consistently', () => {
    expect(normalizeSubjectKey('ALL')).toBe('ALL');
    expect(normalizeSubjectKey('Mathematics')).toBe('mathematics');
    expect(normalizeSubjectKey('Botany')).toBe('biology');
    expect(normalizeSubjectKey('Zoology')).toBe('biology');
    expect(normalizeSubjectKey('Social Science')).toBe('social science');
    expect(normalizeSubjectKey('English Core')).toBe('english');
  });

  it('loads only the requested subject chunk for Class 10 Science', async () => {
    const papers = await loadPyqVault('Class 10', 'Science');
    expect(papers.length).toBeGreaterThanOrEqual(15);
    expect(papers.every((p) => p.subject.toLowerCase().includes('science'))).toBe(true);
  }, 20000);

  it('excludes Biology and English when loading JEE Mains vault', async () => {
    const papers = await loadPyqVault('JEE Mains', 'ALL');
    expect(papers.length).toBeGreaterThan(0);
    const subjects = new Set(papers.map((p) => p.subject));
    expect(subjects.has('Biology')).toBe(false);
    expect(subjects.has('English')).toBe(false);
    expect(subjects.has('English Core')).toBe(false);
  }, 20000);

  it('excludes Mathematics and English when loading NEET UG vault', async () => {
    const papers = await loadPyqVault('NEET UG', 'ALL');
    expect(papers.length).toBeGreaterThan(0);
    const subjects = new Set(papers.map((p) => p.subject));
    expect(subjects.has('Mathematics')).toBe(false);
    expect(subjects.has('English')).toBe(false);
    expect(subjects.has('English Core')).toBe(false);
  }, 20000);
});
