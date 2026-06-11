# Dashboard Multi-Channel — Design Spec

**Date:** 2026-06-11  
**Product:** Spectrum Studio  
**Feature:** YouTube Multi-Channel Analytics Dashboard  
**Status:** Design Approved — Ready for Implementation Plan

---

## Overview

Add a "Dashboard" tab to Spectrum Studio that lets creators monitor multiple YouTube channels from a single dashboard. Users authenticate once via Google OAuth, select channels they own, and view comprehensive analytics (views, watch time, subscribers, revenue, impressions, CTR, average view duration) across all channels with comparison tables and per-channel drill-down.

---

## Goals

- Single OAuth login for all owned channels; no repeated login/logout
- Aggregated overview across all selected channels
- Per-channel detailed metrics with time-series charts
- Flexible time range: presets (7, 28, 90, 365 days) + custom range
- Follows existing app conventions (dark theme, Tailwind, Zustand, component patterns)

---

## Architecture

### New Package: `@spectrum/youtube-engine`

```
packages/youtube-engine/
├── src/
│   ├── index.ts              # barrel export
│   ├── types.ts              # ChannelInfo, MetricSummary, ChannelMetrics, AuthState, TimeRange
│   ├── oauth.ts              # OAuth 2.0 flow (build auth URL, exchange code for token)
│   ├── data-api.ts           # YouTube Data API v3 (channels list, subscriber count, view count)
│   ├── analytics-api.ts      # YouTube Analytics API (watch time, revenue, impressions, CTR, AVD)
│   ├── token-store.ts        # Token persistence via Electron IPC (electron-store)
│   └── api-client.ts         # Fetch wrapper with retry, rate limit, and auto token refresh
├── package.json
└── tsconfig.json
```

**Key principle:** All YouTube API calls and token handling happen in the Electron main process via IPC handlers. The renderer never sees raw tokens. Only sanitized metric data is sent across the IPC bridge.

### New Electron IPC Handlers (main process)

| Channel | Direction | Purpose |
|---|---|---|
| `youtube:auth-start` | renderer → main | Open Google OAuth in BrowserWindow |
| `youtube:auth-callback` | main → renderer | Auth complete, returns user info |
| `youtube:auth-status` | renderer → main | Check if valid token exists |
| `youtube:auth-logout` | renderer → main | Clear stored tokens |
| `youtube:fetch-channels` | renderer → main | Fetch user's YouTube channels |
| `youtube:fetch-overview` | renderer → main | Fetch aggregate analytics for all channels |
| `youtube:fetch-channel-detail` | renderer → main | Fetch detailed analytics for one channel |
| `store:secure-get` | internal (main) | Read from electron-store (encrypted) |
| `store:secure-set` | internal (main) | Write to electron-store (encrypted) |

### New Dependencies

- `electron-store` — encrypted local token storage in main process
- `recharts` — chart library for React (lightweight, composable, works with Tailwind)
- `date-fns` — date range calculation utilities

### Zustand Store — New `dashboard` Slice

```ts
dashboard: {
  // Auth
  authStatus: 'disconnected' | 'connecting' | 'connected'
  userEmail: string | null
  userName: string | null

  // Channel selection
  channels: ChannelInfo[]
  selectedChannelId: string | null   // null = overview mode

  // Time range
  timeRange: TimeRange               // { preset: '7d'|'28d'|'90d'|'365d'|'custom', start?, end? }

  // Data
  overview: MetricSummary | null
  channelMetrics: Record<string, ChannelMetrics>

  // UI state
  viewMode: 'overview' | 'detail'
  loading: boolean
  error: string | null

  // Actions
  setAuthStatus, setUser, addChannel, removeChannel,
  selectChannel, setTimeRange, setOverview, setChannelMetrics,
  setViewMode, setLoading, setError
}
```

### TabBar

Add `'dashboard'` to the tabs constant array. New entry: `{ id: 'dashboard', label: 'Dashboard' }`.

### New Renderer Components

```
apps/desktop/src/renderer/components/
├── DashboardSidebar.tsx     # Left sidebar for dashboard tab
├── DashboardView.tsx        # Right side main content (routes overview vs detail)
├── AuthSection.tsx          # Google login button / connected user info
├── ChannelList.tsx          # List of channels with selection
├── ChannelItem.tsx          # Single channel row in sidebar
├── TimeRangeSelector.tsx    # Preset buttons + custom date picker
├── OverviewCards.tsx        # 4 metric summary cards (views, watch time, subs, revenue)
├── ComparisonTable.tsx      # Side-by-side channel comparison table
├── ChannelDetail.tsx        # Per-channel drill-down view
├── MetricCard.tsx           # Reusable metric display card
├── DashboardChart.tsx       # Time-series chart wrapper (recharts)
└── AddChannelDialog.tsx     # Modal: OAuth flow + channel picker
```

---

## Data Flow

### Authentication Flow

```
1. User clicks "Login with Google"
2. Renderer sends IPC: 'youtube:auth-start'
3. Main process opens BrowserWindow to Google OAuth consent URL
4. User approves → Google redirects to localhost callback
5. Main process captures auth code, exchanges for access + refresh tokens
6. Tokens stored in electron-store (encrypted)
7. Main process fetches user's YouTube channels via Data API
8. Main process sends IPC reply to renderer: { user, channels }
9. Renderer updates Zustand: authStatus='connected', user set, channels populated
```

### Data Fetching Flow

```
1. User selects time range and/or channel
2. Renderer calls Zustand action → sets loading=true
3. If overview mode: renderer sends IPC 'youtube:fetch-overview'
   If detail mode: renderer sends IPC 'youtube:fetch-channel-detail'
4. Main process handler:
   a. Checks token validity, refreshes if expired
   b. Calls YouTube Analytics API with channel IDs + date range
   c. Returns sanitized MetricSummary / ChannelMetrics
5. Renderer updates Zustand with data, sets loading=false
6. DashboardView re-renders with charts and tables
```

### Error Recovery Flow

```
API call fails:
  → Token expired? Auto-refresh and retry
  → Quota exceeded? Show "quota" error message
  → Network error? Show "offline" state + cached last-known data
  → Partial failure? Show available data, mark failed channels with warning icon
```

---

## UI Layout

### Overview Mode (default)

```
┌──────────────────────────────────────────────────────────┐
│ Header: Spectrum Studio                                   │
├──────────────────────────────────────────────────────────┤
│ TabBar: Spectrum | Mix Audio | [Dashboard]               │
├───────────────┬──────────────────────────────────────────┤
│ Sidebar (w-72)│  Dashboard View                           │
│               │                                          │
│ [User Info]   │  ┌─────────┬─────────┬─────────┬──────┐  │
│               │  │ Views   │ WatchT  │  Subs   │ Rev  │  │
│ [Time Range]  │  └─────────┴─────────┴─────────┴──────┘  │
│  7H 28H 90H   │                                          │
│  365H Custom  │  ┌────────────────────────────────────┐  │
│               │  │  Comparison Table (all channels)   │  │
│ [Channels (3)]│  │  Channel │ Views│ WT │ Subs│ Rev  │  │
│  ▪ RYL Music  │  └────────────────────────────────────┘  │
│  ▪ RYL Gaming │                                          │
│  ▪ RYL Vlog   │  ┌────────────────────────────────────┐  │
│               │  │  Chart: Views over time            │  │
│ [+ Add Ch.]   │  └────────────────────────────────────┘  │
└───────────────┴──────────────────────────────────────────┘
```

### Detail Mode (channel selected)

```
┌───────────────┬──────────────────────────────────────────┐
│ Sidebar       │  ← All Channels   [Channel Name]         │
│ (same)        │                                          │
│               │  ┌─────────┬─────────┬─────────┬──────┐  │
│               │  │ Views   │ WatchT  │  AVD    │ Rev  │  │
│               │  └─────────┴─────────┴─────────┴──────┘  │
│               │                                          │
│               │  ┌──────────────────┐┌─────────────────┐ │
│               │  │ Views per Day    ││ Watch Time/Day  │ │
│               │  │                  ││                 │ │
│               │  └──────────────────┘└─────────────────┘ │
│               │                                          │
│               │  ┌──────────────────┐┌─────────────────┐ │
│               │  │ Subs Gained      ││ Revenue per Day │ │
│               │  │                  ││                 │ │
│               │  └──────────────────┘└─────────────────┘ │
└───────────────┴──────────────────────────────────────────┘
```

---

## Types (in `@spectrum/youtube-engine`)

```ts
interface ChannelInfo {
  id: string
  title: string
  thumbnail: string
  subscriberCount: number
  viewCount: number
  videoCount: number
}

interface MetricSummary {
  totalViews: number
  totalWatchTimeMinutes: number
  totalSubscribersGained: number
  totalSubscribersLost: number
  netSubscribers: number
  estimatedRevenue: number
  totalImpressions: number
  averageCTR: number
  averageViewDuration: number       // in seconds
}

interface ChannelMetrics extends MetricSummary {
  channelId: string
  dailyMetrics: DailyMetric[]       // for time-series charts
}

interface DailyMetric {
  date: string                       // YYYY-MM-DD
  views: number
  watchTimeMinutes: number
  subscribersGained: number
  subscribersLost: number
  estimatedRevenue: number
  impressions: number
  ctr: number
  averageViewDuration: number
}

interface TimeRange {
  preset: '7d' | '28d' | '90d' | '365d' | 'custom'
  startDate: string | null
  endDate: string | null
}

interface TokenData {
  accessToken: string
  refreshToken: string
  expiryDate: number
}
```

---

## Error Handling

| Scenario | Handling |
|---|---|
| OAuth user cancel | Display "Login dibatalkan", retry button |
| OAuth network error | Display "Gagal terhubung ke Google", retry button |
| Token expired | Auto-refresh via refresh token; if refresh fails, prompt re-login |
| Refresh token revoked | Clear stored tokens, prompt re-login |
| API quota exceeded (403) | Display "Quota YouTube habis, reset tengah malam waktu PST" |
| API rate limit (429) | Exponential backoff, max 3 retries |
| Network offline | Show cached last-known data + offline indicator |
| New channel (no analytics) | Display "Belum ada data" not "0" |
| Partial fetch failure | Show successful channel data, mark failed channels with warning icon |

### Prerequisite: Google Cloud Project Setup

User must create a Google Cloud Project with:
- YouTube Data API v3 enabled
- YouTube Analytics API enabled
- OAuth 2.0 consent screen configured (desktop app type)
- OAuth client ID + secret (stored in app config or environment)

No API key needed — all API calls use OAuth access tokens.

---

## Testing Strategy

| Layer | What | How |
|---|---|---|
| `youtube-engine` unit | oauth.ts, data-api.ts, analytics-api.ts, token-store.ts | Vitest with mocked HTTP + mocked electron-store |
| Zustand slice unit | dashboard state transitions, actions | Vitest, direct store manipulation |
| Component tests | DashboardSidebar, MetricCard, OverviewCards, ComparisonTable, ChannelDetail, TimeRangeSelector | Vitest + React Testing Library, mocked IPC |
| Integration test | Full auth → fetch channels → fetch analytics → render charts | Vitest, mocked IPC pipeline |
| Manual E2E | Real Google OAuth + real API calls | Manual QA with test Google account |

---

## Out of Scope

- YouTube channel management beyond analytics (no upload, no comment moderation, no video editing)
- Other platforms (only YouTube)
- Multi-user/multi-account Google (one Google account at a time)
- Export/share analytics reports
- Real-time/streaming data updates
- Mobile or web version
