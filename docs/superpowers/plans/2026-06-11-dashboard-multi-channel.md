# Dashboard Multi-Channel Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a YouTube multi-channel analytics dashboard tab to Spectrum Studio with OAuth authentication, channel comparison, and per-channel drill-down charts.

**Architecture:** New package `@spectrum/youtube-engine` handles OAuth and YouTube API logic in the Electron main process. A new Zustand `dashboard` slice manages state in the renderer. New React components (`DashboardSidebar`, `DashboardView`, and sub-components) render the dashboard UI as a new tab alongside Spectrum and Mix Audio. All API calls happen in main process via IPC; tokens are stored encrypted via `electron-store`.

**Tech Stack:** React 18, TypeScript 5, Zustand 4, Tailwind CSS 3, Electron 31, Recharts 2, electron-store 10, date-fns 3

---

### Task 1: Scaffold `@spectrum/youtube-engine` package

**Files:**
- Create: `packages/youtube-engine/package.json`
- Create: `packages/youtube-engine/tsconfig.json`

- [ ] **Step 1: Create package.json**

```json
{
  "name": "@spectrum/youtube-engine",
  "version": "1.0.0",
  "private": true,
  "main": "./src/index.ts",
  "types": "./src/index.ts",
  "scripts": {
    "typecheck": "tsc --noEmit",
    "clean": "rm -rf dist",
    "test": "vitest run"
  },
  "dependencies": {
    "@spectrum/shared": "workspace:*"
  },
  "devDependencies": {
    "typescript": "^5.5.2",
    "vitest": "^1.6.0",
    "electron-store": "^10.0.0"
  }
}
```

- [ ] **Step 2: Create tsconfig.json**

```json
{
  "extends": "../../tsconfig.base.json",
  "compilerOptions": {
    "outDir": "dist",
    "rootDir": "src"
  },
  "include": ["src"]
}
```

- [ ] **Step 3: Install dependencies**

Run: `cd /home/ryola/PROJECT/RYL/rylyoutubetools && pnpm install`
Expected: installs new package and links workspace dependencies

- [ ] **Step 4: Commit**

```bash
git add packages/youtube-engine/package.json packages/youtube-engine/tsconfig.json pnpm-lock.yaml
git commit -m "feat: scaffold @spectrum/youtube-engine package"
```

---

### Task 2: Define YouTube types

**Files:**
- Create: `packages/youtube-engine/src/types.ts`

- [ ] **Step 1: Write the types file**

```ts
export interface ChannelInfo {
  id: string;
  title: string;
  thumbnail: string;
  subscriberCount: number;
  viewCount: number;
  videoCount: number;
}

export interface MetricSummary {
  totalViews: number;
  totalWatchTimeMinutes: number;
  totalSubscribersGained: number;
  totalSubscribersLost: number;
  netSubscribers: number;
  estimatedRevenue: number;
  totalImpressions: number;
  averageCTR: number;
  averageViewDuration: number;
}

export interface ChannelMetrics extends MetricSummary {
  channelId: string;
  dailyMetrics: DailyMetric[];
}

export interface DailyMetric {
  date: string;
  views: number;
  watchTimeMinutes: number;
  subscribersGained: number;
  subscribersLost: number;
  estimatedRevenue: number;
  impressions: number;
  ctr: number;
  averageViewDuration: number;
}

export type TimeRangePreset = '7d' | '28d' | '90d' | '365d' | 'custom';

export interface TimeRange {
  preset: TimeRangePreset;
  startDate: string | null;
  endDate: string | null;
}

export interface TokenData {
  accessToken: string;
  refreshToken: string;
  expiryDate: number;
}

export type AuthStatus = 'disconnected' | 'connecting' | 'connected';

export interface UserInfo {
  email: string;
  name: string;
  picture: string;
}

export interface YouTubeError {
  code: string;
  message: string;
  status: number;
}

export interface DashboardState {
  authStatus: AuthStatus;
  userEmail: string | null;
  userName: string | null;
  channels: ChannelInfo[];
  selectedChannelId: string | null;
  timeRange: TimeRange;
  overview: MetricSummary | null;
  channelMetrics: Record<string, ChannelMetrics>;
  viewMode: 'overview' | 'detail';
  loading: boolean;
  error: string | null;
}
```

- [ ] **Step 2: Commit**

```bash
git add packages/youtube-engine/src/types.ts
git commit -m "feat: add YouTube dashboard type definitions"
```

---

### Task 3: Create barrel export index

**Files:**
- Create: `packages/youtube-engine/src/index.ts`

- [ ] **Step 1: Write barrel export**

```ts
export * from './types';
```

- [ ] **Step 2: Commit**

```bash
git add packages/youtube-engine/src/index.ts
git commit -m "feat: add youtube-engine barrel export"
```

---

### Task 4: Implement token store

**Files:**
- Create: `packages/youtube-engine/src/token-store.ts`
- Create: `packages/youtube-engine/tests/token-store.test.ts`

- [ ] **Step 1: Write failing token store test**

Create `packages/youtube-engine/tests/token-store.test.ts`:

```ts
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

const mockStore = {
  get: vi.fn(),
  set: vi.fn(),
  delete: vi.fn(),
};

vi.mock('electron', () => ({
  app: {
    getPath: () => '/fake/path',
  },
}));

// We test the pure functions since electron-store needs IPC in real Electron
// The actual module uses electron-store; we test the logic layer
import {
  isTokenExpired,
  tokenNeedsRefresh,
  serializeToken,
  deserializeToken,
} from '../src/token-store';

describe('isTokenExpired', () => {
  it('returns true if expiryDate is in the past', () => {
    expect(isTokenExpired(Date.now() - 1000)).toBe(true);
  });

  it('returns false if expiryDate is in the future', () => {
    expect(isTokenExpired(Date.now() + 3600000)).toBe(false);
  });

  it('returns true if expiryDate is within 5 minute buffer', () => {
    expect(isTokenExpired(Date.now() + 200000)).toBe(true);
  });
});

describe('tokenNeedsRefresh', () => {
  it('returns true if no token data', () => {
    expect(tokenNeedsRefresh(null)).toBe(true);
  });

  it('returns true if token expired', () => {
    expect(tokenNeedsRefresh({ accessToken: 'x', refreshToken: 'y', expiryDate: Date.now() - 1 }))
      .toBe(true);
  });

  it('returns false if token valid', () => {
    expect(tokenNeedsRefresh({ accessToken: 'x', refreshToken: 'y', expiryDate: Date.now() + 3600000 }))
      .toBe(false);
  });
});

describe('serializeToken / deserializeToken', () => {
  it('round-trips token data', () => {
    const token = {
      accessToken: 'ya29.test',
      refreshToken: '1//test',
      expiryDate: Date.now() + 3600000,
    };
    const serialized = serializeToken(token);
    expect(deserializeToken(serialized)).toEqual(token);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd /home/ryola/PROJECT/RYL/rylyoutubetools/packages/youtube-engine && npx vitest run tests/token-store.test.ts`
Expected: FAIL — module not found

- [ ] **Step 3: Implement token store**

Create `packages/youtube-engine/src/token-store.ts`:

```ts
import type { TokenData } from './types';

const TOKEN_KEY = 'youtube-token';
const EXPIRY_BUFFER_MS = 5 * 60 * 1000;

export function isTokenExpired(expiryDate: number): boolean {
  return Date.now() >= expiryDate - EXPIRY_BUFFER_MS;
}

export function tokenNeedsRefresh(token: TokenData | null): boolean {
  if (!token) return true;
  return isTokenExpired(token.expiryDate);
}

export function serializeToken(token: TokenData): string {
  return JSON.stringify(token);
}

export function deserializeToken(raw: string): TokenData {
  return JSON.parse(raw) as TokenData;
}

export function loadToken(getStoreValue: (key: string) => string | undefined): TokenData | null {
  const raw = getStoreValue(TOKEN_KEY);
  if (!raw) return null;
  try {
    return deserializeToken(raw);
  } catch {
    return null;
  }
}

export function saveToken(
  setStoreValue: (key: string, value: string) => void,
  token: TokenData,
): void {
  setStoreValue(TOKEN_KEY, serializeToken(token));
}

export function clearToken(deleteStoreValue: (key: string) => void): void {
  deleteStoreValue(TOKEN_KEY);
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `cd /home/ryola/PROJECT/RYL/rylyoutubetools/packages/youtube-engine && npx vitest run tests/token-store.test.ts`
Expected: PASS (4 tests)

- [ ] **Step 5: Commit**

```bash
git add packages/youtube-engine/src/token-store.ts packages/youtube-engine/tests/token-store.test.ts
git commit -m "feat: implement token store with expiry logic"
```

---

### Task 5: Implement API client (fetch wrapper with retry + token refresh)

**Files:**
- Create: `packages/youtube-engine/src/api-client.ts`
- Create: `packages/youtube-engine/tests/api-client.test.ts`

- [ ] **Step 1: Write failing API client test**

Create `packages/youtube-engine/tests/api-client.test.ts`:

```ts
import { describe, it, expect, vi } from 'vitest';
import { createApiClient } from '../src/api-client';

describe('createApiClient', () => {
  it('makes GET request with Authorization header', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: () => Promise.resolve({ items: [{ id: '1' }] }),
    });

    const client = createApiClient({
      fetch: mockFetch as unknown as typeof fetch,
      getAccessToken: () => 'test-token',
    });

    const result = await client.get('https://youtube.googleapis.com/youtube/v3/channels', {
      part: 'snippet',
    });

    expect(mockFetch).toHaveBeenCalledWith(
      'https://youtube.googleapis.com/youtube/v3/channels?part=snippet',
      expect.objectContaining({
        headers: expect.objectContaining({
          Authorization: 'Bearer test-token',
        }),
      }),
    );
    expect(result).toEqual({ items: [{ id: '1' }] });
  });

  it('throws YouTubeError on non-ok response', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 403,
      json: () => Promise.resolve({ error: { message: 'Quota exceeded' } }),
    });

    const client = createApiClient({
      fetch: mockFetch as unknown as typeof fetch,
      getAccessToken: () => 'test-token',
    });

    await expect(client.get('https://example.com/api')).rejects.toMatchObject({
      status: 403,
      message: 'Quota exceeded',
    });
  });

  it('retries on 429 with exponential backoff', async () => {
    vi.useFakeTimers();

    const mockFetch = vi.fn()
      .mockResolvedValueOnce({
        ok: false,
        status: 429,
        json: () => Promise.resolve({ error: { message: 'Rate limit' } }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: () => Promise.resolve({ items: [] }),
      });

    const client = createApiClient({
      fetch: mockFetch as unknown as typeof fetch,
      getAccessToken: () => 'test-token',
    });

    const promise = client.get('https://example.com/api');
    await vi.runAllTimersAsync();

    await expect(promise).resolves.toEqual({ items: [] });
    expect(mockFetch).toHaveBeenCalledTimes(2);

    vi.useRealTimers();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd /home/ryola/PROJECT/RYL/rylyoutubetools/packages/youtube-engine && npx vitest run tests/api-client.test.ts`
Expected: FAIL — module not found

- [ ] **Step 3: Implement API client**

Create `packages/youtube-engine/src/api-client.ts`:

```ts
import type { YouTubeError } from './types';

const MAX_RETRIES = 3;
const INITIAL_RETRY_DELAY = 1000;

interface ApiClientDeps {
  fetch: typeof fetch;
  getAccessToken: () => string;
}

export function createApiClient(deps: ApiClientDeps) {
  async function request(
    method: string,
    url: string,
    params?: Record<string, string>,
    body?: unknown,
    retryCount = 0,
  ): Promise<unknown> {
    const accessToken = deps.getAccessToken();
    let fullUrl = url;
    if (params) {
      const searchParams = new URLSearchParams(params);
      fullUrl = `${url}?${searchParams.toString()}`;
    }

    const response = await deps.fetch(fullUrl, {
      method,
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: body ? JSON.stringify(body) : undefined,
    });

    if (!response.ok) {
      const errorBody = await response.json().catch(() => ({}));
      const message = errorBody?.error?.message || `HTTP ${response.status}`;

      if (response.status === 429 && retryCount < MAX_RETRIES) {
        const delay = INITIAL_RETRY_DELAY * Math.pow(2, retryCount);
        await new Promise((resolve) => setTimeout(resolve, delay));
        return request(method, url, params, body, retryCount + 1);
      }

      throw {
        code: errorBody?.error?.code || 'UNKNOWN',
        message,
        status: response.status,
      } as YouTubeError;
    }

    return response.json();
  }

  return {
    get: (url: string, params?: Record<string, string>) =>
      request('GET', url, params),
    post: (url: string, body: unknown) =>
      request('POST', url, undefined, body),
  };
}

export type ApiClient = ReturnType<typeof createApiClient>;
```

- [ ] **Step 4: Run test to verify it passes**

Run: `cd /home/ryola/PROJECT/RYL/rylyoutubetools/packages/youtube-engine && npx vitest run tests/api-client.test.ts`
Expected: PASS (3 tests)

- [ ] **Step 5: Commit**

```bash
git add packages/youtube-engine/src/api-client.ts packages/youtube-engine/tests/api-client.test.ts
git commit -m "feat: implement YouTube API client with retry"
```

---

### Task 6: Implement YouTube Data API v3 client

**Files:**
- Create: `packages/youtube-engine/src/data-api.ts`
- Create: `packages/youtube-engine/tests/data-api.test.ts`

- [ ] **Step 1: Write failing Data API test**

Create `packages/youtube-engine/tests/data-api.test.ts`:

```ts
import { describe, it, expect, vi } from 'vitest';
import type { ApiClient } from '../src/api-client';
import { createDataApiClient } from '../src/data-api';

function mockClient(response: unknown): ApiClient {
  return {
    get: vi.fn().mockResolvedValue(response),
    post: vi.fn(),
  };
}

describe('createDataApiClient', () => {
  it('fetchMyChannels returns channel list', async () => {
    const client = mockClient({
      items: [
        {
          id: 'UC123',
          snippet: {
            title: 'My Channel',
            thumbnails: { default: { url: 'https://img/1.jpg' } },
          },
          statistics: {
            subscriberCount: '1000',
            viewCount: '50000',
            videoCount: '25',
          },
        },
      ],
    });

    const api = createDataApiClient(client);
    const channels = await api.fetchMyChannels();

    expect(channels).toEqual([
      {
        id: 'UC123',
        title: 'My Channel',
        thumbnail: 'https://img/1.jpg',
        subscriberCount: 1000,
        viewCount: 50000,
        videoCount: 25,
      },
    ]);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd /home/ryola/PROJECT/RYL/rylyoutubetools/packages/youtube-engine && npx vitest run tests/data-api.test.ts`
Expected: FAIL — module not found

- [ ] **Step 3: Implement Data API client**

Create `packages/youtube-engine/src/data-api.ts`:

```ts
import type { ApiClient } from './api-client';
import type { ChannelInfo } from './types';

const DATA_API_BASE = 'https://youtube.googleapis.com/youtube/v3';

export function createDataApiClient(client: ApiClient) {
  async function fetchMyChannels(): Promise<ChannelInfo[]> {
    const data = (await client.get(`${DATA_API_BASE}/channels`, {
      part: 'snippet,statistics',
      mine: 'true',
      maxResults: '50',
    })) as {
      items?: Array<{
        id: string;
        snippet: {
          title: string;
          thumbnails: { default?: { url: string }; medium?: { url: string }; high?: { url: string } };
        };
        statistics: {
          subscriberCount?: string;
          viewCount?: string;
          videoCount?: string;
        };
      }>;
    };

    if (!data.items) return [];

    return data.items.map((item) => ({
      id: item.id,
      title: item.snippet.title,
      thumbnail:
        item.snippet.thumbnails.default?.url ||
        item.snippet.thumbnails.medium?.url ||
        item.snippet.thumbnails.high?.url ||
        '',
      subscriberCount: parseInt(item.statistics.subscriberCount || '0', 10),
      viewCount: parseInt(item.statistics.viewCount || '0', 10),
      videoCount: parseInt(item.statistics.videoCount || '0', 10),
    }));
  }

  return { fetchMyChannels };
}

export type DataApiClient = ReturnType<typeof createDataApiClient>;
```

- [ ] **Step 4: Run test to verify it passes**

Run: `cd /home/ryola/PROJECT/RYL/rylyoutubetools/packages/youtube-engine && npx vitest run tests/data-api.test.ts`
Expected: PASS (1 test)

- [ ] **Step 5: Commit**

```bash
git add packages/youtube-engine/src/data-api.ts packages/youtube-engine/tests/data-api.test.ts
git commit -m "feat: implement YouTube Data API v3 client"
```

---

### Task 7: Implement YouTube Analytics API client

**Files:**
- Create: `packages/youtube-engine/src/analytics-api.ts`
- Create: `packages/youtube-engine/tests/analytics-api.test.ts`

- [ ] **Step 1: Write failing Analytics API test**

Create `packages/youtube-engine/tests/analytics-api.test.ts`:

```ts
import { describe, it, expect, vi } from 'vitest';
import type { ApiClient } from '../src/api-client';
import { createAnalyticsApiClient } from '../src/analytics-api';

function mockClient(response: unknown): ApiClient {
  return {
    get: vi.fn().mockResolvedValue(response),
    post: vi.fn(),
  };
}

describe('createAnalyticsApiClient', () => {
  const dateRange = { startDate: '2026-05-14', endDate: '2026-06-11' };

  it('fetchChannelMetrics returns structured metrics', async () => {
    const client = mockClient({
      rows: [[5000, 1200, 10, 2, 15.5, 8000, 2.5, 180]],
      columnHeaders: [
        { name: 'views' },
        { name: 'estimatedMinutesWatched' },
        { name: 'subscribersGained' },
        { name: 'subscribersLost' },
        { name: 'estimatedRevenue' },
        { name: 'impressions' },
        { name: 'impressionClickThroughRate' },
        { name: 'averageViewDuration' },
      ],
    });

    const api = createAnalyticsApiClient(client);
    const result = await api.fetchChannelMetrics('UC123', dateRange);

    expect(result).toMatchObject({
      channelId: 'UC123',
      totalViews: 5000,
      totalWatchTimeMinutes: 1200,
      totalSubscribersGained: 10,
      totalSubscribersLost: 2,
      netSubscribers: 8,
      estimatedRevenue: 15.5,
      totalImpressions: 8000,
      averageCTR: 2.5,
      averageViewDuration: 180,
    });
  });

  it('handles empty rows', async () => {
    const client = mockClient({
      rows: [],
      columnHeaders: [],
    });

    const api = createAnalyticsApiClient(client);
    const result = await api.fetchChannelMetrics('UC123', dateRange);

    expect(result.channelId).toBe('UC123');
    expect(result.totalViews).toBe(0);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd /home/ryola/PROJECT/RYL/rylyoutubetools/packages/youtube-engine && npx vitest run tests/analytics-api.test.ts`
Expected: FAIL — module not found

- [ ] **Step 3: Implement Analytics API client**

Create `packages/youtube-engine/src/analytics-api.ts`:

```ts
import type { ApiClient } from './api-client';
import type { ChannelMetrics, DailyMetric } from './types';

const ANALYTICS_API_BASE = 'https://youtubeanalytics.googleapis.com/v2';

interface DateRange {
  startDate: string;
  endDate: string;
}

interface AnalyticsResponse {
  rows?: number[][];
  columnHeaders?: Array<{ name: string }>;
}

export function createAnalyticsApiClient(client: ApiClient) {
  function buildColumnMap(headers: Array<{ name: string }>): Record<string, number> {
    const map: Record<string, number> = {};
    headers.forEach((h, i) => {
      map[h.name] = i;
    });
    return map;
  }

  async function fetchChannelMetrics(
    channelId: string,
    dateRange: DateRange,
  ): Promise<ChannelMetrics> {
    const data = (await client.get(`${ANALYTICS_API_BASE}/reports`, {
      ids: `channel==${channelId}`,
      startDate: dateRange.startDate,
      endDate: dateRange.endDate,
      metrics:
        'views,estimatedMinutesWatched,subscribersGained,subscribersLost,estimatedRevenue,impressions,impressionClickThroughRate,averageViewDuration',
    })) as AnalyticsResponse;

    const rows = data.rows;
    const colMap = buildColumnMap(data.columnHeaders || []);
    const zero = (key: string) => (rows ? rows[0][colMap[key]] ?? 0 : 0);

    const totalSubscribersGained = zero('subscribersGained');
    const totalSubscribersLost = zero('subscribersLost');

    return {
      channelId,
      totalViews: zero('views'),
      totalWatchTimeMinutes: zero('estimatedMinutesWatched'),
      totalSubscribersGained,
      totalSubscribersLost,
      netSubscribers: totalSubscribersGained - totalSubscribersLost,
      estimatedRevenue: zero('estimatedRevenue'),
      totalImpressions: zero('impressions'),
      averageCTR: zero('impressionClickThroughRate'),
      averageViewDuration: zero('averageViewDuration'),
      dailyMetrics: (rows || []).map((row) => ({
        date: dateRange.startDate,
        views: row[colMap['views']] ?? 0,
        watchTimeMinutes: row[colMap['estimatedMinutesWatched']] ?? 0,
        subscribersGained: row[colMap['subscribersGained']] ?? 0,
        subscribersLost: row[colMap['subscribersLost']] ?? 0,
        estimatedRevenue: row[colMap['estimatedRevenue']] ?? 0,
        impressions: row[colMap['impressions']] ?? 0,
        ctr: row[colMap['impressionClickThroughRate']] ?? 0,
        averageViewDuration: row[colMap['averageViewDuration']] ?? 0,
      })),
    };
  }

  async function fetchDailyMetrics(
    channelId: string,
    dateRange: DateRange,
  ): Promise<DailyMetric[]> {
    const data = (await client.get(`${ANALYTICS_API_BASE}/reports`, {
      ids: `channel==${channelId}`,
      startDate: dateRange.startDate,
      endDate: dateRange.endDate,
      metrics:
        'views,estimatedMinutesWatched,subscribersGained,subscribersLost,estimatedRevenue,impressions,impressionClickThroughRate,averageViewDuration',
      dimensions: 'day',
      sort: 'day',
    })) as AnalyticsResponse;

    const colMap = buildColumnMap(data.columnHeaders || []);

    return (data.rows || []).map((row) => ({
      date: row[colMap['day']] ? String(row[colMap['day']]) : '',
      views: row[colMap['views']] ?? 0,
      watchTimeMinutes: row[colMap['estimatedMinutesWatched']] ?? 0,
      subscribersGained: row[colMap['subscribersGained']] ?? 0,
      subscribersLost: row[colMap['subscribersLost']] ?? 0,
      estimatedRevenue: row[colMap['estimatedRevenue']] ?? 0,
      impressions: row[colMap['impressions']] ?? 0,
      ctr: row[colMap['impressionClickThroughRate']] ?? 0,
      averageViewDuration: row[colMap['averageViewDuration']] ?? 0,
    }));
  }

  return { fetchChannelMetrics, fetchDailyMetrics };
}

export type AnalyticsApiClient = ReturnType<typeof createAnalyticsApiClient>;
```

- [ ] **Step 4: Run test to verify it passes**

Run: `cd /home/ryola/PROJECT/RYL/rylyoutubetools/packages/youtube-engine && npx vitest run tests/analytics-api.test.ts`
Expected: PASS (2 tests)

- [ ] **Step 5: Commit**

```bash
git add packages/youtube-engine/src/analytics-api.ts packages/youtube-engine/tests/analytics-api.test.ts
git commit -m "feat: implement YouTube Analytics API client"
```

---

### Task 8: Implement OAuth handler

**Files:**
- Create: `packages/youtube-engine/src/oauth.ts`
- Create: `packages/youtube-engine/tests/oauth.test.ts`

- [ ] **Step 1: Write failing OAuth test**

Create `packages/youtube-engine/tests/oauth.test.ts`:

```ts
import { describe, it, expect, vi } from 'vitest';
import { buildOAuthUrl, parseAuthCodeFromUrl } from '../src/oauth';

describe('buildOAuthUrl', () => {
  it('builds correct Google OAuth URL', () => {
    const url = buildOAuthUrl({
      clientId: 'test-client-id',
      redirectUri: 'http://localhost:3000/callback',
      scopes: ['scope1', 'scope2'],
    });

    const parsed = new URL(url);
    expect(parsed.origin).toBe('https://accounts.google.com');
    expect(parsed.pathname).toBe('/o/oauth2/v2/auth');
    expect(parsed.searchParams.get('client_id')).toBe('test-client-id');
    expect(parsed.searchParams.get('redirect_uri')).toBe('http://localhost:3000/callback');
    expect(parsed.searchParams.get('response_type')).toBe('code');
    expect(parsed.searchParams.get('scope')).toBe('scope1 scope2');
    expect(parsed.searchParams.get('access_type')).toBe('offline');
  });
});

describe('parseAuthCodeFromUrl', () => {
  it('extracts code from redirect URL', () => {
    const result = parseAuthCodeFromUrl('http://localhost:3000/callback?code=auth-code-123&scope=yt');
    expect(result).toBe('auth-code-123');
  });

  it('returns null if no code param', () => {
    const result = parseAuthCodeFromUrl('http://localhost:3000/callback?error=access_denied');
    expect(result).toBeNull();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd /home/ryola/PROJECT/RYL/rylyoutubetools/packages/youtube-engine && npx vitest run tests/oauth.test.ts`
Expected: FAIL — module not found

- [ ] **Step 3: Implement OAuth handler**

Create `packages/youtube-engine/src/oauth.ts`:

```ts
const GOOGLE_AUTH_URL = 'https://accounts.google.com/o/oauth2/v2/auth';
const GOOGLE_TOKEN_URL = 'https://oauth2.googleapis.com/token';

export const YOUTUBE_SCOPES = [
  'https://www.googleapis.com/auth/youtube.readonly',
  'https://www.googleapis.com/auth/yt-analytics.readonly',
  'https://www.googleapis.com/auth/yt-analytics-monetary.readonly',
];

interface OAuthConfig {
  clientId: string;
  redirectUri: string;
  clientSecret: string;
  scopes?: string[];
}

export function buildOAuthUrl(config: OAuthConfig): string {
  const params = new URLSearchParams({
    client_id: config.clientId,
    redirect_uri: config.redirectUri,
    response_type: 'code',
    scope: (config.scopes || YOUTUBE_SCOPES).join(' '),
    access_type: 'offline',
    prompt: 'consent',
  });

  return `${GOOGLE_AUTH_URL}?${params.toString()}`;
}

export function parseAuthCodeFromUrl(url: string): string | null {
  try {
    const parsed = new URL(url);
    return parsed.searchParams.get('code');
  } catch {
    return null;
  }
}

export async function exchangeCodeForTokens(
  config: OAuthConfig,
  code: string,
  fetchFn: typeof fetch = fetch,
): Promise<{
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}> {
  const response = await fetchFn(GOOGLE_TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code,
      client_id: config.clientId,
      client_secret: config.clientSecret,
      redirect_uri: config.redirectUri,
      grant_type: 'authorization_code',
    }).toString(),
  });

  if (!response.ok) {
    const errorBody = await response.json().catch(() => ({}));
    throw new Error(errorBody?.error_description || errorBody?.error || 'Token exchange failed');
  }

  const data = (await response.json()) as {
    access_token: string;
    refresh_token: string;
    expires_in: number;
  };

  return {
    accessToken: data.access_token,
    refreshToken: data.refresh_token,
    expiresIn: data.expires_in,
  };
}

export async function refreshAccessToken(
  config: OAuthConfig,
  refreshToken: string,
  fetchFn: typeof fetch = fetch,
): Promise<{ accessToken: string; expiresIn: number }> {
  const response = await fetchFn(GOOGLE_TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: config.clientId,
      client_secret: config.clientSecret,
      refresh_token: refreshToken,
      grant_type: 'refresh_token',
    }).toString(),
  });

  if (!response.ok) {
    const errorBody = await response.json().catch(() => ({}));
    throw new Error(errorBody?.error_description || errorBody?.error || 'Token refresh failed');
  }

  const data = (await response.json()) as { access_token: string; expires_in: number };

  return {
    accessToken: data.access_token,
    expiresIn: data.expires_in,
  };
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `cd /home/ryola/PROJECT/RYL/rylyoutubetools/packages/youtube-engine && npx vitest run tests/oauth.test.ts`
Expected: PASS (3 tests)

- [ ] **Step 5: Commit**

```bash
git add packages/youtube-engine/src/oauth.ts packages/youtube-engine/tests/oauth.test.ts
git commit -m "feat: implement Google OAuth handler"
```

---

### Task 9: Update barrel export

**Files:**
- Modify: `packages/youtube-engine/src/index.ts`

- [ ] **Step 1: Update barrel export to include all modules**

Edit `packages/youtube-engine/src/index.ts`:

```ts
export * from './types';
export * from './token-store';
export * from './api-client';
export * from './data-api';
export * from './analytics-api';
export * from './oauth';
```

- [ ] **Step 2: Commit**

```bash
git add packages/youtube-engine/src/index.ts
git commit -m "feat: update youtube-engine barrel exports"
```

---

### Task 10: Add youtube-engine dependency to desktop app

**Files:**
- Modify: `apps/desktop/package.json`

- [ ] **Step 1: Add dependencies to desktop package.json**

Add to `dependencies` in `apps/desktop/package.json`:

```json
"@spectrum/youtube-engine": "workspace:*",
"electron-store": "^10.0.0",
"recharts": "^2.12.7",
"date-fns": "^3.6.0"
```

And to `devDependencies`:

```json
"@types/react": "^18.3.3",
```

- [ ] **Step 2: Install**

Run: `cd /home/ryola/PROJECT/RYL/rylyoutubetools && pnpm install`
Expected: installs electron-store, recharts, date-fns

- [ ] **Step 3: Commit**

```bash
git add apps/desktop/package.json pnpm-lock.yaml
git commit -m "feat: add youtube-engine, electron-store, recharts, date-fns deps"
```

---

### Task 11: Add YouTube IPC handlers to Electron main process

**Files:**
- Modify: `apps/desktop/src/main/main.ts`

- [ ] **Step 1: Read current main.ts**

Already done above. The file is at line 65.

- [ ] **Step 2: Add IPC handlers for YouTube auth and API calls**

Add after the existing IPC handlers (after line 65). Insert imports at top and handlers at bottom:

**Add imports at top (after line 3):**

Add these imports:
```ts
import Store from 'electron-store';
import { buildOAuthUrl, exchangeCodeForTokens, parseAuthCodeFromUrl, createApiClient, createDataApiClient, createAnalyticsApiClient, loadToken, saveToken, clearToken, tokenNeedsRefresh, refreshAccessToken } from '@spectrum/youtube-engine';
import http from 'http';
```

**Add store init and OAuth config after the `let mainWindow` line (after line 13):**

```ts
const secureStore = new Store({ encryptionKey: 'spectrum-youtube-store' });

const OAUTH_CONFIG = {
  clientId: process.env.GOOGLE_CLIENT_ID || '',
  clientSecret: process.env.GOOGLE_CLIENT_SECRET || '',
  redirectUri: 'http://localhost:31234/callback',
};

let oauthServer: http.Server | null = null;

function getAccessTokenOrThrow(): string {
  const token = loadToken((key) => secureStore.get(key) as string | undefined);
  if (!token || tokenNeedsRefresh(token)) {
    throw { code: 'AUTH_REQUIRED', message: 'Authentication required', status: 401 };
  }
  return token.accessToken;
}

function createYoutubeClients() {
  const apiClient = createApiClient({
    fetch: (...args) => fetch(...args),
    getAccessToken: getAccessTokenOrThrow,
  });
  return {
    dataApi: createDataApiClient(apiClient),
    analyticsApi: createAnalyticsApiClient(apiClient),
    rawClient: apiClient,
  };
}
```

**Add IPC handlers after existing handlers (after line 65):**

```ts
ipcMain.handle('youtube:auth-start', async () => {
  const authUrl = buildOAuthUrl({
    clientId: OAUTH_CONFIG.clientId,
    redirectUri: OAUTH_CONFIG.redirectUri,
    clientSecret: OAUTH_CONFIG.clientSecret,
  });

  const authWindow = new BrowserWindow({
    width: 800,
    height: 700,
    title: 'Google Login',
  });

  authWindow.loadURL(authUrl);

  return new Promise<{ userEmail: string; userName: string; channels: unknown[] }>((resolve, reject) => {
    authWindow.webContents.on('will-redirect', async (_event, url) => {
      const code = parseAuthCodeFromUrl(url);
      if (!code) return;

      authWindow.close();

      try {
        const tokens = await exchangeCodeForTokens(OAUTH_CONFIG, code);
        const tokenData = {
          accessToken: tokens.accessToken,
          refreshToken: tokens.refreshToken,
          expiryDate: Date.now() + tokens.expiresIn * 1000,
        };
        saveToken(
          (key, value) => secureStore.set(key, value),
          tokenData,
        );

        const { dataApi } = createYoutubeClients();
        const channels = await dataApi.fetchMyChannels();

        resolve({
          userEmail: 'connected@google.com',
          userName: 'YouTube Creator',
          channels,
        });
      } catch (err) {
        reject(err);
      }
    });

    authWindow.on('closed', () => {
      reject(new Error('Login dibatalkan'));
    });
  });
});

ipcMain.handle('youtube:auth-status', async () => {
  try {
    getAccessTokenOrThrow();
    return true;
  } catch {
    return false;
  }
});

ipcMain.handle('youtube:auth-logout', async () => {
  clearToken((key) => secureStore.delete(key));
  return true;
});

ipcMain.handle('youtube:fetch-channels', async () => {
  const { dataApi } = createYoutubeClients();
  return dataApi.fetchMyChannels();
});

ipcMain.handle('youtube:fetch-overview', async (_event, channelIds: string[], dateRange: { startDate: string; endDate: string }) => {
  const { analyticsApi } = createYoutubeClients();
  const results = await Promise.all(
    channelIds.map((id) => analyticsApi.fetchChannelMetrics(id, dateRange)),
  );
  return results;
});

ipcMain.handle('youtube:fetch-channel-detail', async (_event, channelId: string, dateRange: { startDate: string; endDate: string }) => {
  const { analyticsApi } = createYoutubeClients();
  return analyticsApi.fetchDailyMetrics(channelId, dateRange);
});
```

- [ ] **Step 2: Commit**

```bash
git add apps/desktop/src/main/main.ts
git commit -m "feat: add YouTube IPC handlers to main process"
```

---

### Task 12: Add YouTube bridge methods to preload

**Files:**
- Modify: `apps/desktop/src/preload/index.ts`

- [ ] **Step 1: Add YouTube methods to preload**

Edit `apps/desktop/src/preload/index.ts` to add YouTube methods:

```ts
import { contextBridge, ipcRenderer } from 'electron';

contextBridge.exposeInMainWorld('electronAPI', {
  openFileDialog: (options: any) => ipcRenderer.invoke('dialog:openFile', options),
  saveFileDialog: (options: any) => ipcRenderer.invoke('dialog:saveFile', options),
  readFile: (path: string) => ipcRenderer.invoke('fs:readFile', path),
  writeFile: (path: string, data: any) => ipcRenderer.invoke('fs:writeFile', path, data),
  youtubeAuthStart: () => ipcRenderer.invoke('youtube:auth-start'),
  youtubeAuthStatus: () => ipcRenderer.invoke('youtube:auth-status'),
  youtubeAuthLogout: () => ipcRenderer.invoke('youtube:auth-logout'),
  youtubeFetchChannels: () => ipcRenderer.invoke('youtube:fetch-channels'),
  youtubeFetchOverview: (channelIds: string[], dateRange: { startDate: string; endDate: string }) =>
    ipcRenderer.invoke('youtube:fetch-overview', channelIds, dateRange),
  youtubeFetchChannelDetail: (channelId: string, dateRange: { startDate: string; endDate: string }) =>
    ipcRenderer.invoke('youtube:fetch-channel-detail', channelId, dateRange),
});
```

- [ ] **Step 2: Commit**

```bash
git add apps/desktop/src/preload/index.ts
git commit -m "feat: add YouTube IPC bridge to preload"
```

---

### Task 13: Update Electron type declarations

**Files:**
- Modify: `apps/desktop/src/renderer/types/electron.d.ts`

- [ ] **Step 1: Add YouTube methods to Window.electronAPI type**

Edit `apps/desktop/src/renderer/types/electron.d.ts`:

```ts
import type { ChannelInfo, ChannelMetrics, DailyMetric, MetricSummary, TimeRange } from '@spectrum/youtube-engine';

export {};

declare global {
  interface Window {
    electronAPI?: {
      openFileDialog: (options: any) => Promise<{ canceled: boolean; filePaths: string[] }>;
      saveFileDialog: (options: any) => Promise<{ canceled: boolean; filePath?: string }>;
      readFile: (path: string) => Promise<ArrayBuffer>;
      writeFile: (path: string, data: ArrayBuffer) => Promise<boolean>;
      youtubeAuthStart: () => Promise<{ userEmail: string; userName: string; channels: ChannelInfo[] }>;
      youtubeAuthStatus: () => Promise<boolean>;
      youtubeAuthLogout: () => Promise<boolean>;
      youtubeFetchChannels: () => Promise<ChannelInfo[]>;
      youtubeFetchOverview: (channelIds: string[], dateRange: { startDate: string; endDate: string }) => Promise<ChannelMetrics[]>;
      youtubeFetchChannelDetail: (channelId: string, dateRange: { startDate: string; endDate: string }) => Promise<DailyMetric[]>;
    };
  }
}
```

- [ ] **Step 2: Commit**

```bash
git add apps/desktop/src/renderer/types/electron.d.ts
git commit -m "feat: add YouTube API types to electron.d.ts"
```

---

### Task 14: Add dashboard slice to Zustand store

**Files:**
- Modify: `apps/desktop/src/renderer/store/useStore.ts`

- [ ] **Step 1: Extend TabId type and add dashboard state to store**

In `useStore.ts`:

Change line 22:
```ts
export type TabId = 'spectrum' | 'mix-audio' | 'dashboard';
```

Add after imports (after line 19) the youtube-engine import:
```ts
import type { ChannelInfo, MetricSummary, ChannelMetrics, TimeRange, AuthStatus, DailyMetric } from '@spectrum/youtube-engine';
```

Add to `interface Store` the dashboard slice (add after line 35, before `setAudio`):

```ts
  dashboard: {
    authStatus: AuthStatus;
    userEmail: string | null;
    userName: string | null;
    channels: ChannelInfo[];
    selectedChannelId: string | null;
    timeRange: TimeRange;
    overview: MetricSummary | null;
    channelMetrics: Record<string, ChannelMetrics>;
    viewMode: 'overview' | 'detail';
    loading: boolean;
    error: string | null;
  };
  setDashboard: (partial: Partial<Store['dashboard']>) => void;
  setDashboardLoading: (loading: boolean) => void;
  setDashboardError: (error: string | null) => void;
  selectChannel: (channelId: string | null) => void;
  setTimeRange: (timeRange: TimeRange) => void;
```

Add default dashboard state in `defaultState` object (add after line 106, before closing `};`):

```ts
  dashboard: {
    authStatus: 'disconnected' as AuthStatus,
    userEmail: null,
    userName: null,
    channels: [] as ChannelInfo[],
    selectedChannelId: null,
    timeRange: { preset: '28d' as const, startDate: null, endDate: null },
    overview: null,
    channelMetrics: {} as Record<string, ChannelMetrics>,
    viewMode: 'overview' as const,
    loading: false,
    error: null,
  },
```

Add actions after `setActiveTab` (after line 217):

```ts
  setDashboard: (partial) =>
    set((state) => ({ dashboard: { ...state.dashboard, ...partial } })),

  setDashboardLoading: (loading) =>
    set((state) => ({ dashboard: { ...state.dashboard, loading, error: loading ? null : state.dashboard.error } })),

  setDashboardError: (error) =>
    set((state) => ({ dashboard: { ...state.dashboard, error, loading: false } })),

  selectChannel: (channelId) =>
    set((state) => ({
      dashboard: {
        ...state.dashboard,
        selectedChannelId: channelId,
        viewMode: channelId ? 'detail' : 'overview',
      },
    })),

  setTimeRange: (timeRange) =>
    set((state) => ({
      dashboard: { ...state.dashboard, timeRange },
    })),
```

- [ ] **Step 2: Commit**

```bash
git add apps/desktop/src/renderer/store/useStore.ts
git commit -m "feat: add dashboard slice to Zustand store"
```

---

### Task 15: Add Dashboard tab to TabBar

**Files:**
- Modify: `apps/desktop/src/renderer/components/TabBar.tsx`

- [ ] **Step 1: Add dashboard tab**

Edit `TABS` array at line 4 to add dashboard:

```tsx
const TABS: { id: TabId; label: string }[] = [
  { id: 'spectrum', label: 'Spectrum' },
  { id: 'mix-audio', label: 'Mix Audio' },
  { id: 'dashboard', label: 'Dashboard' },
];
```

- [ ] **Step 2: Commit**

```bash
git add apps/desktop/src/renderer/components/TabBar.tsx
git commit -m "feat: add Dashboard tab to TabBar"
```

---

### Task 16: Render DashboardSidebar in App.tsx

**Files:**
- Modify: `apps/desktop/src/renderer/App.tsx`

- [ ] **Step 1: Import DashboardSidebar and add conditional rendering**

Add import (after line 4):
```tsx
import { DashboardSidebar } from './components/DashboardSidebar';
```

Add conditional rendering (after line 23):
```tsx
{activeTab === 'dashboard' && <DashboardSidebar />}
```

- [ ] **Step 2: Commit**

```bash
git add apps/desktop/src/renderer/App.tsx
git commit -m "feat: render DashboardSidebar in App"
```

---

### Task 17: Implement AuthSection component

**Files:**
- Create: `apps/desktop/src/renderer/components/AuthSection.tsx`

- [ ] **Step 1: Write AuthSection component**

```tsx
import { useStore } from '../store/useStore';

export function AuthSection() {
  const authStatus = useStore((s) => s.dashboard.authStatus);
  const userEmail = useStore((s) => s.dashboard.userEmail);
  const setDashboard = useStore((s) => s.setDashboard);
  const setDashboardError = useStore((s) => s.setDashboardError);

  async function handleLogin() {
    setDashboard({ authStatus: 'connecting', error: null });
    try {
      const result = await window.electronAPI!.youtubeAuthStart();
      setDashboard({
        authStatus: 'connected',
        userEmail: result.userEmail,
        userName: result.userName,
        channels: result.channels,
      });
    } catch (err: any) {
      setDashboardError(err?.message || 'Login gagal');
      setDashboard({ authStatus: 'disconnected' });
    }
  }

  async function handleLogout() {
    await window.electronAPI!.youtubeAuthLogout();
    setDashboard({
      authStatus: 'disconnected',
      userEmail: null,
      userName: null,
      channels: [],
      overview: null,
      channelMetrics: {},
      selectedChannelId: null,
      viewMode: 'overview',
    });
  }

  if (authStatus === 'connecting') {
    return (
      <div className="rounded-lg bg-zinc-800 p-3">
        <p className="text-xs text-zinc-400">Menghubungkan ke Google...</p>
      </div>
    );
  }

  if (authStatus === 'connected') {
    return (
      <div className="rounded-lg bg-zinc-800 p-3">
        <div className="flex items-center justify-between">
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold text-zinc-200">{userEmail}</p>
            <p className="text-[10px] text-green-500">Connected</p>
          </div>
          <button
            onClick={handleLogout}
            className="ml-2 shrink-0 text-[10px] text-zinc-500 hover:text-red-400"
          >
            Logout
          </button>
        </div>
      </div>
    );
  }

  return (
    <button
      onClick={handleLogin}
      className="w-full rounded-lg bg-accent px-3 py-2 text-xs font-semibold text-white hover:brightness-110"
    >
      Login with Google
    </button>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add apps/desktop/src/renderer/components/AuthSection.tsx
git commit -m "feat: implement AuthSection component"
```

---

### Task 18: Implement TimeRangeSelector component

**Files:**
- Create: `apps/desktop/src/renderer/components/TimeRangeSelector.tsx`

- [ ] **Step 1: Write TimeRangeSelector component**

```tsx
import { useStore } from '../store/useStore';
import type { TimeRangePreset } from '@spectrum/youtube-engine';

const PRESETS: { id: TimeRangePreset; label: string }[] = [
  { id: '7d', label: '7H' },
  { id: '28d', label: '28H' },
  { id: '90d', label: '90H' },
  { id: '365d', label: '365H' },
];

export function TimeRangeSelector() {
  const timeRange = useStore((s) => s.dashboard.timeRange);
  const setTimeRange = useStore((s) => s.setTimeRange);

  return (
    <div>
      <h3 className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
        Jangka Waktu
      </h3>
      <div className="flex flex-wrap gap-1">
        {PRESETS.map((preset) => (
          <button
            key={preset.id}
            onClick={() => setTimeRange({ preset: preset.id, startDate: null, endDate: null })}
            className={`rounded px-2 py-1 text-[11px] font-medium ${
              timeRange.preset === preset.id
                ? 'bg-accent text-white'
                : 'bg-zinc-800 text-zinc-400 hover:text-zinc-200'
            }`}
          >
            {preset.label}
          </button>
        ))}
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add apps/desktop/src/renderer/components/TimeRangeSelector.tsx
git commit -m "feat: implement TimeRangeSelector component"
```

---

### Task 19: Implement ChannelList component

**Files:**
- Create: `apps/desktop/src/renderer/components/ChannelList.tsx`

- [ ] **Step 1: Write ChannelList component**

```tsx
import { useStore } from '../store/useStore';

export function ChannelList() {
  const channels = useStore((s) => s.dashboard.channels);
  const selectedChannelId = useStore((s) => s.dashboard.selectedChannelId);
  const selectChannel = useStore((s) => s.selectChannel);

  return (
    <div className="flex-1 min-h-0">
      <h3 className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
        Channel Saya ({channels.length})
      </h3>
      <div className="flex flex-col gap-1.5 overflow-y-auto max-h-64">
        <button
          onClick={() => selectChannel(null)}
          className={`rounded-lg px-3 py-2 text-left text-xs ${
            selectedChannelId === null
              ? 'border-l-[3px] border-accent bg-zinc-700 text-white'
              : 'bg-zinc-800 text-zinc-400 hover:text-zinc-200'
          }`}
        >
          Semua Channel
        </button>
        {channels.map((ch) => (
          <button
            key={ch.id}
            onClick={() => selectChannel(ch.id)}
            className={`rounded-lg px-3 py-2 text-left text-xs ${
              selectedChannelId === ch.id
                ? 'border-l-[3px] border-accent bg-zinc-700 text-white'
                : 'bg-zinc-800 text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <span className="truncate block">{ch.title}</span>
            <span className="text-[10px] text-zinc-500">
              {ch.subscriberCount.toLocaleString()} subs
            </span>
          </button>
        ))}
        {channels.length === 0 && (
          <p className="text-[11px] text-zinc-600 px-3">
            Login untuk melihat channel
          </p>
        )}
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add apps/desktop/src/renderer/components/ChannelList.tsx
git commit -m "feat: implement ChannelList component"
```

---

### Task 20: Implement DashboardSidebar

**Files:**
- Create: `apps/desktop/src/renderer/components/DashboardSidebar.tsx`

- [ ] **Step 1: Write DashboardSidebar component**

```tsx
import { AuthSection } from './AuthSection';
import { TimeRangeSelector } from './TimeRangeSelector';
import { ChannelList } from './ChannelList';

export function DashboardSidebar() {
  return (
    <aside className="flex w-72 flex-col overflow-y-auto border-r border-zinc-800">
      <div className="flex-1 space-y-4 p-4">
        <AuthSection />
        <TimeRangeSelector />
        <ChannelList />
      </div>
    </aside>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add apps/desktop/src/renderer/components/DashboardSidebar.tsx
git commit -m "feat: implement DashboardSidebar component"
```

---

### Task 21: Implement MetricCard component

**Files:**
- Create: `apps/desktop/src/renderer/components/MetricCard.tsx`

- [ ] **Step 1: Write MetricCard component**

```tsx
interface MetricCardProps {
  label: string;
  value: string;
  change?: { direction: 'up' | 'down'; text: string } | null;
}

export function MetricCard({ label, value, change }: MetricCardProps) {
  return (
    <div className="rounded-lg bg-zinc-800 p-3.5">
      <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
        {label}
      </p>
      <p className="mt-1 text-xl font-bold text-white">{value}</p>
      {change && (
        <p className={`mt-0.5 text-[11px] ${change.direction === 'up' ? 'text-green-500' : 'text-red-400'}`}>
          {change.direction === 'up' ? '\u2191' : '\u2193'} {change.text}
        </p>
      )}
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add apps/desktop/src/renderer/components/MetricCard.tsx
git commit -m "feat: implement MetricCard component"
```

---

### Task 22: Implement OverviewCards component

**Files:**
- Create: `apps/desktop/src/renderer/components/OverviewCards.tsx`

- [ ] **Step 1: Write OverviewCards component**

```tsx
import { MetricCard } from './MetricCard';
import type { MetricSummary } from '@spectrum/youtube-engine';

interface OverviewCardsProps {
  metrics: MetricSummary | null;
  loading: boolean;
}

function formatNumber(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return n.toLocaleString();
}

function formatDuration(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export function OverviewCards({ metrics, loading }: OverviewCardsProps) {
  if (loading) {
    return (
      <div className="grid grid-cols-4 gap-3">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="rounded-lg bg-zinc-800 p-3.5 animate-pulse">
            <div className="h-3 w-16 rounded bg-zinc-700" />
            <div className="mt-2 h-7 w-20 rounded bg-zinc-700" />
          </div>
        ))}
      </div>
    );
  }

  if (!metrics) return null;

  return (
    <div className="grid grid-cols-4 gap-3">
      <MetricCard label="Total Views" value={formatNumber(metrics.totalViews)} />
      <MetricCard
        label="Watch Time (jam)"
        value={formatNumber(Math.floor(metrics.totalWatchTimeMinutes / 60))}
      />
      <MetricCard label="Subscribers" value={formatNumber(metrics.netSubscribers)} />
      <MetricCard label="Est. Revenue" value={`$${metrics.estimatedRevenue.toLocaleString()}`} />
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add apps/desktop/src/renderer/components/OverviewCards.tsx
git commit -m "feat: implement OverviewCards component"
```

---

### Task 23: Implement ComparisonTable component

**Files:**
- Create: `apps/desktop/src/renderer/components/ComparisonTable.tsx`

- [ ] **Step 1: Write ComparisonTable component**

```tsx
import { useStore } from '../store/useStore';
import type { ChannelMetrics } from '@spectrum/youtube-engine';

function formatNum(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return String(n);
}

interface ComparisonTableProps {
  metrics: ChannelMetrics[];
  loading: boolean;
}

export function ComparisonTable({ metrics, loading }: ComparisonTableProps) {
  const channels = useStore((s) => s.dashboard.channels);
  const selectChannel = useStore((s) => s.selectChannel);

  if (loading) {
    return (
      <div className="rounded-lg bg-zinc-800 p-4">
        <div className="h-4 w-48 rounded bg-zinc-700 mb-3 animate-pulse" />
        <div className="space-y-2">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-8 rounded bg-zinc-700 animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  if (metrics.length === 0) return null;

  return (
    <div className="rounded-lg bg-zinc-800 overflow-hidden">
      <div className="px-4 py-3 border-b border-zinc-700 text-xs font-semibold text-zinc-200">
        Perbandingan Channel
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-zinc-700 text-zinc-500">
              <th className="px-4 py-2 text-left font-medium">Channel</th>
              <th className="px-4 py-2 text-left font-medium">Views</th>
              <th className="px-4 py-2 text-left font-medium">Watch Time</th>
              <th className="px-4 py-2 text-left font-medium">Subs</th>
              <th className="px-4 py-2 text-left font-medium">Revenue</th>
              <th className="px-4 py-2 text-left font-medium">Impressions</th>
              <th className="px-4 py-2 text-left font-medium">CTR</th>
            </tr>
          </thead>
          <tbody>
            {metrics.map((m) => {
              const ch = channels.find((c) => c.id === m.channelId);
              return (
                <tr
                  key={m.channelId}
                  onClick={() => selectChannel(m.channelId)}
                  className="border-b border-zinc-700/50 cursor-pointer hover:bg-zinc-700/50"
                >
                  <td className="px-4 py-2.5 text-zinc-200">{ch?.title || m.channelId}</td>
                  <td className="px-4 py-2.5 text-zinc-300">{formatNum(m.totalViews)}</td>
                  <td className="px-4 py-2.5 text-zinc-300">{formatNum(Math.floor(m.totalWatchTimeMinutes / 60))}j</td>
                  <td className="px-4 py-2.5 text-green-500">+{m.netSubscribers}</td>
                  <td className="px-4 py-2.5 text-zinc-300">${m.estimatedRevenue.toLocaleString()}</td>
                  <td className="px-4 py-2.5 text-zinc-300">{formatNum(m.totalImpressions)}</td>
                  <td className="px-4 py-2.5 text-zinc-300">{m.averageCTR.toFixed(1)}%</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add apps/desktop/src/renderer/components/ComparisonTable.tsx
git commit -m "feat: implement ComparisonTable component"
```

---

### Task 24: Implement DashboardChart component

**Files:**
- Create: `apps/desktop/src/renderer/components/DashboardChart.tsx`

- [ ] **Step 1: Write DashboardChart component**

```tsx
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import type { DailyMetric } from '@spectrum/youtube-engine';

interface DashboardChartProps {
  data: DailyMetric[];
  dataKey: keyof DailyMetric;
  label: string;
  color?: string;
}

export function DashboardChart({
  data,
  dataKey,
  label,
  color = '#6366f1',
}: DashboardChartProps) {
  const chartData = data.map((d) => ({
    ...d,
    date: d.date ? d.date.slice(5) : '',
  }));

  return (
    <div className="rounded-lg bg-zinc-800 p-4">
      <p className="mb-3 text-[11px] text-zinc-400">{label}</p>
      <ResponsiveContainer width="100%" height={180}>
        <BarChart data={chartData}>
          <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
          <XAxis
            dataKey="date"
            tick={{ fontSize: 10, fill: '#71717a' }}
            axisLine={{ stroke: '#27272a' }}
            tickLine={false}
          />
          <YAxis
            tick={{ fontSize: 10, fill: '#71717a' }}
            axisLine={{ stroke: '#27272a' }}
            tickLine={false}
          />
          <Tooltip
            contentStyle={{
              background: '#18181b',
              border: '1px solid #27272a',
              borderRadius: 6,
              fontSize: 12,
            }}
          />
          <Bar dataKey={dataKey} fill={color} radius={[3, 3, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add apps/desktop/src/renderer/components/DashboardChart.tsx
git commit -m "feat: implement DashboardChart component"
```

---

### Task 25: Implement ChannelDetail component

**Files:**
- Create: `apps/desktop/src/renderer/components/ChannelDetail.tsx`

- [ ] **Step 1: Write ChannelDetail component**

```tsx
import { useStore } from '../store/useStore';
import { OverviewCards } from './OverviewCards';
import { DashboardChart } from './DashboardChart';
import type { DailyMetric } from '@spectrum/youtube-engine';
import { useEffect } from 'react';
import { subDays } from 'date-fns';

export function ChannelDetail() {
  const selectedChannelId = useStore((s) => s.dashboard.selectedChannelId);
  const selectChannel = useStore((s) => s.selectChannel);
  const channels = useStore((s) => s.dashboard.channels);
  const channelMetrics = useStore((s) => s.dashboard.channelMetrics);
  const timeRange = useStore((s) => s.dashboard.timeRange);
  const loading = useStore((s) => s.dashboard.loading);
  const setDashboardLoading = useStore((s) => s.setDashboardLoading);
  const setDashboardError = useStore((s) => s.setDashboardError);
  const setDashboard = useStore((s) => s.setDashboard);

  const channel = channels.find((c) => c.id === selectedChannelId);
  const metrics = selectedChannelId ? channelMetrics[selectedChannelId] : undefined;

  useEffect(() => {
    if (!selectedChannelId) return;

    const days = parseInt(timeRange.preset) || 28;
    const endDate = timeRange.endDate || new Date().toISOString().slice(0, 10);
    const startDate = timeRange.startDate || subDays(new Date(), days).toISOString().slice(0, 10);

    async function fetchData() {
      setDashboardLoading(true);
      try {
        const dailyMetrics = await window.electronAPI!.youtubeFetchChannelDetail(
          selectedChannelId!,
          { startDate, endDate },
        );

        const existing = channelMetrics[selectedChannelId!];
        setDashboard({
          channelMetrics: {
            ...channelMetrics,
            [selectedChannelId!]: {
              channelId: selectedChannelId!,
              totalViews: dailyMetrics.reduce((s, d) => s + d.views, 0),
              totalWatchTimeMinutes: dailyMetrics.reduce((s, d) => s + d.watchTimeMinutes, 0),
              totalSubscribersGained: dailyMetrics.reduce((s, d) => s + d.subscribersGained, 0),
              totalSubscribersLost: dailyMetrics.reduce((s, d) => s + d.subscribersLost, 0),
              netSubscribers: dailyMetrics.reduce((s, d) => s + d.subscribersGained - d.subscribersLost, 0),
              estimatedRevenue: dailyMetrics.reduce((s, d) => s + d.estimatedRevenue, 0),
              totalImpressions: dailyMetrics.reduce((s, d) => s + d.impressions, 0),
              averageCTR: dailyMetrics.length
                ? dailyMetrics.reduce((s, d) => s + d.ctr, 0) / dailyMetrics.length
                : 0,
              averageViewDuration: dailyMetrics.length
                ? dailyMetrics.reduce((s, d) => s + d.averageViewDuration, 0) / dailyMetrics.length
                : 0,
              dailyMetrics,
            },
          },
        });
        setDashboardLoading(false);
      } catch (err: any) {
        setDashboardError(err?.message || 'Gagal fetch data channel');
      }
    }

    if (!metrics?.dailyMetrics.length) {
      fetchData();
    }
  }, [selectedChannelId, timeRange]);

  return (
    <div className="flex-1 overflow-y-auto p-5">
      <button
        onClick={() => selectChannel(null)}
        className="mb-4 text-xs text-accent hover:underline"
      >
        &larr; Semua Channel
      </button>

      <h2 className="mb-4 text-sm font-semibold text-white">
        {channel?.title || 'Channel Detail'}
      </h2>

      <div className="mb-5">
        <OverviewCards metrics={metrics || null} loading={loading} />
      </div>

      {metrics?.dailyMetrics && metrics.dailyMetrics.length > 0 && (
        <div className="grid grid-cols-2 gap-3">
          <DashboardChart
            data={metrics.dailyMetrics}
            dataKey="views"
            label="Views per Hari"
            color="#6366f1"
          />
          <DashboardChart
            data={metrics.dailyMetrics}
            dataKey="watchTimeMinutes"
            label="Watch Time per Hari (menit)"
            color="#8b5cf6"
          />
          <DashboardChart
            data={metrics.dailyMetrics}
            dataKey="subscribersGained"
            label="Subscribers Baru per Hari"
            color="#22c55e"
          />
          <DashboardChart
            data={metrics.dailyMetrics}
            dataKey="estimatedRevenue"
            label="Revenue per Hari (USD)"
            color="#f59e0b"
          />
        </div>
      )}
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add apps/desktop/src/renderer/components/ChannelDetail.tsx
git commit -m "feat: implement ChannelDetail component"
```

---

### Task 26: Implement DashboardView component

**Files:**
- Create: `apps/desktop/src/renderer/components/DashboardView.tsx`

- [ ] **Step 1: Write DashboardView component**

```tsx
import { useStore } from '../store/useStore';
import { OverviewCards } from './OverviewCards';
import { ComparisonTable } from './ComparisonTable';
import { ChannelDetail } from './ChannelDetail';
import { useEffect } from 'react';
import { subDays } from 'date-fns';

export function DashboardView() {
  const viewMode = useStore((s) => s.dashboard.viewMode);
  const channels = useStore((s) => s.dashboard.channels);
  const overview = useStore((s) => s.dashboard.overview);
  const channelMetrics = useStore((s) => s.dashboard.channelMetrics);
  const timeRange = useStore((s) => s.dashboard.timeRange);
  const loading = useStore((s) => s.dashboard.loading);
  const setDashboardLoading = useStore((s) => s.setDashboardLoading);
  const setDashboardError = useStore((s) => s.setDashboardError);
  const setDashboard = useStore((s) => s.setDashboard);
  const error = useStore((s) => s.dashboard.error);

  useEffect(() => {
    if (viewMode !== 'overview' || channels.length === 0) return;

    const days = parseInt(timeRange.preset) || 28;
    const endDate = timeRange.endDate || new Date().toISOString().slice(0, 10);
    const startDate = timeRange.startDate || subDays(new Date(), days).toISOString().slice(0, 10);

    async function fetchData() {
      setDashboardLoading(true);
      try {
        const metrics = await window.electronAPI!.youtubeFetchOverview(
          channels.map((c) => c.id),
          { startDate, endDate },
        );

        const metricsMap: Record<string, typeof metrics[0]> = {};
        for (const m of metrics) {
          metricsMap[m.channelId] = m;
        }

        const aggregated = {
          totalViews: metrics.reduce((s, m) => s + m.totalViews, 0),
          totalWatchTimeMinutes: metrics.reduce((s, m) => s + m.totalWatchTimeMinutes, 0),
          totalSubscribersGained: metrics.reduce((s, m) => s + m.totalSubscribersGained, 0),
          totalSubscribersLost: metrics.reduce((s, m) => s + m.totalSubscribersLost, 0),
          netSubscribers: metrics.reduce((s, m) => s + m.netSubscribers, 0),
          estimatedRevenue: metrics.reduce((s, m) => s + m.estimatedRevenue, 0),
          totalImpressions: metrics.reduce((s, m) => s + m.totalImpressions, 0),
          averageCTR: metrics.length
            ? metrics.reduce((s, m) => s + m.averageCTR, 0) / metrics.length
            : 0,
          averageViewDuration: metrics.length
            ? metrics.reduce((s, m) => s + m.averageViewDuration, 0) / metrics.length
            : 0,
        };

        setDashboard({ overview: aggregated, channelMetrics: metricsMap });
        setDashboardLoading(false);
      } catch (err: any) {
        setDashboardError(err?.message || 'Gagal fetch data');
      }
    }

    fetchData();
  }, [viewMode, channels, timeRange]);

  if (viewMode === 'detail') {
    return <ChannelDetail />;
  }

  return (
    <div className="flex-1 overflow-y-auto p-5">
      {error && (
        <div className="mb-4 rounded-lg bg-red-900/30 border border-red-800 px-4 py-3 text-xs text-red-300">
          {error}
        </div>
      )}

      <div className="mb-5">
        <OverviewCards metrics={overview} loading={loading && !overview} />
      </div>

      <ComparisonTable
        metrics={Object.values(channelMetrics)}
        loading={loading && Object.keys(channelMetrics).length === 0}
      />
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add apps/desktop/src/renderer/components/DashboardView.tsx
git commit -m "feat: implement DashboardView component"
```

---

### Task 27: Update App.tsx to render DashboardView

**Files:**
- Modify: `apps/desktop/src/renderer/App.tsx`

- [ ] **Step 1: Import and render DashboardView**

Add import after DashboardSidebar import:
```tsx
import { DashboardView } from './components/DashboardView';
```

Change the current `{activeTab === 'spectrum' && <SpectrumSidebar />}` block to also control the main area when dashboard is active. The full main block becomes:

```tsx
<main className="flex flex-1 overflow-hidden">
  {activeTab === 'spectrum' && (
    <>
      <SpectrumSidebar />
      <PreviewCanvas />
    </>
  )}
  {activeTab === 'mix-audio' && (
    <>
      <MixAudioSidebar />
      <PreviewCanvas />
    </>
  )}
  {activeTab === 'dashboard' && (
    <>
      <DashboardSidebar />
      <DashboardView />
    </>
  )}
</main>
```

- [ ] **Step 2: Commit**

```bash
git add apps/desktop/src/renderer/App.tsx
git commit -m "feat: render DashboardView in App for dashboard tab"
```

---

### Task 28: Check auth status on app startup

**Files:**
- Modify: `apps/desktop/src/renderer/App.tsx`

- [ ] **Step 1: Add auth check useEffect in App.tsx**

Add inside the `App` function, before the return statement:

```tsx
const setDashboard = useStore((s) => s.setDashboard);

useEffect(() => {
  async function checkAuth() {
    try {
      const isAuthed = await window.electronAPI!.youtubeAuthStatus();
      if (isAuthed) {
        setDashboard({ authStatus: 'connected' });
        const channels = await window.electronAPI!.youtubeFetchChannels();
        setDashboard({ channels });
      }
    } catch {
      // not authenticated, remain disconnected
    }
  }
  checkAuth();
}, []);
```

Add the `useEffect` import at top of App.tsx if not already:
```tsx
import { useEffect } from 'react';
```

- [ ] **Step 2: Commit**

```bash
git add apps/desktop/src/renderer/App.tsx
git commit -m "feat: check auth status on app startup"
```

---

### Task 29: Verify typecheck and build

- [ ] **Step 1: Run typecheck**

Run: `cd /home/ryola/PROJECT/RYL/rylyoutubetools && pnpm typecheck`
Expected: PASS — no type errors

- [ ] **Step 2: Run all tests**

Run: `cd /home/ryola/PROJECT/RYL/rylyoutubetools && pnpm test`
Expected: All tests pass

- [ ] **Step 3: Commit any fixes from typecheck/test failures**

```bash
git add -A
git commit -m "fix: resolve typecheck and test issues"
```

---

### Task 30: Add .superpowers to .gitignore

**Files:**
- Modify: `.gitignore`

- [ ] **Step 1: Add .superpowers/ to .gitignore**

Check if `.gitignore` already has `.superpowers`. If not, add:

```
.superpowers/
```

- [ ] **Step 2: Commit**

```bash
git add .gitignore
git commit -m "chore: add .superpowers/ to gitignore"
```

---

### Final verification

- [ ] Run `pnpm typecheck` — zero errors
- [ ] Run `pnpm test` — all tests pass
- [ ] Run `pnpm dev` — app launches, Dashboard tab visible
- [ ] Manual test: login with Google → channels load → metrics display → charts render
