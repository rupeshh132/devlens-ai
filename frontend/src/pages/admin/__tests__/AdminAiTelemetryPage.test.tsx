import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { AdminAiTelemetryPage } from '../AdminAiTelemetryPage';

const mockGet = vi.fn();
const mockPut = vi.fn();
const mockPost = vi.fn();
const mockPatch = vi.fn();

vi.mock('../../../lib/api', () => ({
  api: {
    get: (...args: unknown[]) => mockGet(...args),
    put: (...args: unknown[]) => mockPut(...args),
    post: (...args: unknown[]) => mockPost(...args),
    patch: (...args: unknown[]) => mockPatch(...args),
  },
}));

vi.mock('sonner', () => ({
  toast: {
    error: vi.fn(),
    success: vi.fn(),
  },
}));

const sampleStats = {
  totalQueries: 12,
  todayQueries: 3,
  totalPromptTokens: 3200,
  totalCompletionTokens: 1300,
  totalTokens: 4500,
  totalCostUsd: 0.0145,
  totalCostInr: 1.25,
  avgLatencyMs: 640,
  successRatePercent: 91.7,
  killswitchActive: false,
  freeDoubtsDailyLimit: 5,
  proDoubtsDailyLimit: 100,
  dailyXpCap: 1500,
  topTopics: [{ topic: 'Electricity', count: 5 }],
  modelBreakdown: [{ model: 'openai/gpt-oss-20b', count: 10 }],
  availableTopics: ['Electricity'],
  platformTotalCostUsd: 0.025,
  platformTodayCostUsd: 0.008,
  dailyBudgetUsd: 10,
  budgetUsedPercent: 0.1,
  cacheHitRatePercent: 33.3,
  savedTokensFromCache: 1800,
  featureCostBreakdown: [
    { feature: 'AI Doubt Solver', calls: 9, cacheHits: 3, totalTokens: 4500, costUsd: 0.0145 },
  ],
};

const sampleDoubtPage = {
  content: [
    {
      id: 'd-1',
      userId: 'u-12345678',
      userEmail: 'student@preplens.in',
      topic: 'Electricity',
      questionText: "What is Ohm's Law?",
      aiResponse: 'V = IR',
      model: 'openai/gpt-oss-20b',
      promptTokens: 120,
      completionTokens: 50,
      totalTokens: 170,
      estimatedCostUsd: 0.0001,
      estimatedCostInr: 0.01,
      latencyMs: 320,
      status: 'SUCCESS',
      isFlagged: false,
      flagReason: null,
      createdAt: '2026-12-07T07:00:00Z',
    },
  ],
  totalPages: 1,
  totalElements: 1,
};

describe('AdminAiTelemetryPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('shows explicit error banner instead of fake zeros when /stats fails, then recovers on Retry', async () => {
    mockGet.mockImplementation((url: string) => {
      if (url === '/learn/admin/ai/stats') {
        return Promise.reject(new Error('500 Internal Server Error'));
      }
      if (url === '/learn/admin/ai/doubts') {
        return Promise.resolve({ data: sampleDoubtPage });
      }
      return Promise.resolve({ data: {} });
    });

    render(<AdminAiTelemetryPage />);

    await waitFor(() => {
      expect(screen.getByText('AI Telemetry Stats Unavailable')).toBeInTheDocument();
    });

    // Must not render broken "($ USD)" without a value or fake 0 solved count
    expect(screen.getByText('($0.0000 USD)')).toBeInTheDocument();
    expect(screen.getByText('Stats unavailable')).toBeInTheDocument();
    expect(screen.getByText("What is Ohm's Law?")).toBeInTheDocument();

    // Ensure /doubts was fetched only once on mount (no duplicate debounce hit)
    const doubtCalls = mockGet.mock.calls.filter(([u]) => u === '/learn/admin/ai/doubts');
    expect(doubtCalls.length).toBe(1);

    // Now simulate backend recovery and click Retry Stats
    mockGet.mockImplementation((url: string) => {
      if (url === '/learn/admin/ai/stats') return Promise.resolve({ data: sampleStats });
      if (url === '/learn/admin/ai/doubts') return Promise.resolve({ data: sampleDoubtPage });
      return Promise.resolve({ data: {} });
    });

    fireEvent.click(screen.getByRole('button', { name: 'Retry Stats' }));

    await waitFor(() => {
      expect(screen.queryByText('AI Telemetry Stats Unavailable')).not.toBeInTheDocument();
      expect(screen.getByText('12')).toBeInTheDocument();
      expect(screen.getByText('₹1.25')).toBeInTheDocument();
      expect(screen.getByText('($0.0145 USD)')).toBeInTheDocument();
      expect(screen.getByText(/Cache Hit Rate: 33\.3%/)).toBeInTheDocument();
    });
  });
});
