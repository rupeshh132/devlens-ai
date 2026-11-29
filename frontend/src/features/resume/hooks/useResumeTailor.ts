import { useState } from 'react';
import { api } from '../../../lib/api';

export interface TailoredResume {
  matchScore: number;
  jobTitle: string;
  tailoredSummary: string;
  keySkills: string[];
  experiences: {
    company: string;
    role: string;
    duration: string;
    bullets: string[];
  }[];
  educations: {
    degree: string;
    institution: string;
    year: string;
  }[];
  missingKeywords: string[];
}

export function useResumeTailor() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tailored, setTailored] = useState<TailoredResume | null>(null);

  const tailor = async (jobDescription: string, file?: File | null) => {
    setLoading(true);
    setError(null);
    setTailored(null);

    try {
      const formData = new FormData();
      formData.append('jobDescription', jobDescription);
      if (file) {
        formData.append('file', file);
      }

      const response = await api.post<{ result: string }>('/resumes/tailor', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      const rawResult = (response.data.result || '')
        .replace(/^```json\s*/i, '')
        .replace(/^```\s*/i, '')
        .replace(/```$/i, '')
        .trim();
      const rawParsed = JSON.parse(rawResult) as Partial<TailoredResume>;
      const parsed: TailoredResume = {
        matchScore: typeof rawParsed.matchScore === 'number' ? rawParsed.matchScore : 0,
        jobTitle: rawParsed.jobTitle || 'Target Role',
        tailoredSummary: rawParsed.tailoredSummary || '',
        keySkills: Array.isArray(rawParsed.keySkills) ? rawParsed.keySkills : [],
        experiences: Array.isArray(rawParsed.experiences)
          ? rawParsed.experiences.map((exp) => ({
              company: exp.company || '',
              role: exp.role || '',
              duration: exp.duration || '',
              bullets: Array.isArray(exp.bullets) ? exp.bullets : [],
            }))
          : [],
        educations: Array.isArray(rawParsed.educations) ? rawParsed.educations : [],
        missingKeywords: Array.isArray(rawParsed.missingKeywords) ? rawParsed.missingKeywords : [],
      };
      setTailored(parsed);
    } catch (err: any) {
      if (err?.response?.status === 429) {
        setError('AI rate limit reached. Please try again in a few minutes.');
      } else {
        setError(err?.response?.data?.error || err?.response?.data?.message || 'Something went wrong. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  return { tailor, loading, error, tailored, setTailored };
}
