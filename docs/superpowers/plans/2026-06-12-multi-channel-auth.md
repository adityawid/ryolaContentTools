# Multi-Channel Auth Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Support multiple YouTube channels from one Google account by storing per-channel OAuth tokens.

**Architecture:** Replace single-token storage with a `Record<string, TokenData>` map keyed by channel ID. Each OAuth login adds a new channel token without overwriting existing ones. Data fetching creates per-channel API clients using the matching token.

**Tech Stack:** electron-store, YouTube Data/Analytics API v3/v2, zustand

---

## File Structure

| File | Change | Responsibility |
|------|--------|----------------|
| `packages/youtube-engine/src/token-store.ts` | Modify | Multi-token CRUD: `loadAllTokens`, `saveTokenForChannel`, `removeTokenForChannel`, `clearAllTokens` |
| `apps/desktop/src/main/main.ts` | Modify | Per-channel token lookup, per-channel API clients |
| `apps/desktop/src/preload/index.ts` | Modify | Bridge `youtube:get-channels` IPC |
| `apps/desktop/src/renderer/types/electron.d.ts` | Modify | Add `youtubeGetChannels` type |
| `apps/desktop/src/renderer/store/useStore.ts` | Modify | `addChannels` action, loaded-channels tracking |
| `apps/desktop/src/renderer/components/AuthSection.tsx` | Modify | "Tambah Channel" button when connected |
| `apps/desktop/src/renderer/App.tsx` | Modify | Load saved channels on startup |

---

### Task 1: Multi-Token Store

**Files:**
- Modify: `packages/youtube-engine/src/token-store.ts`

- [ ] **Step 1: Replace single-token store with multi-token map**

Replace the entire file content:

```typescript
import type { TokenData } from './types';

const TOKEN_KEY = 'youtube-tokens';
const EXPIRY_BUFFER_MS = 5 * 60 * 1000;

export function isTokenExpired(expiryDate: number): boolean {
  return Date.now() >= expiryDate - EXPIRY_BUFFER_MS;
}

export function tokenNeedsRefresh(token: TokenData | null): boolean {
  if (!token) return true;
  return isTokenExpired(token.expiryDate);
}

function deserializeToken(raw: string): TokenData {
  return JSON.parse(raw) as TokenData;
}

function deserializeTokenMap(raw: string): Record<string, TokenData> {
  try {
    const parsed = JSON.parse(raw);
    if (typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed)) {
      return parsed as Record<string, TokenData>;
    }
  } catch { /* fall through */ }
  return {};
}

function serializeTokenMap(map: Record<string, TokenData>): string {
  return JSON.stringify(map);
}

export function loadAllTokens(
  getStoreValue: (key: string) => string | undefined,
): Record<string, TokenData> {
  const raw = getStoreValue(TOKEN_KEY);
  if (!raw) return {};
  return deserializeTokenMap(raw);
}

export function loadToken(
  getStoreValue: (key: string) => string | undefined,
  channelId: string,
): TokenData | null {
  const map = loadAllTokens(getStoreValue);
  return map[channelId] ?? null;
}

export function saveTokenForChannel(
  setStoreValue: (key: string, value: string) => void,
  getStoreValue: (key: string) => string | undefined,
  channelId: string,
  token: TokenData,
): void {
  const map = loadAllTokens(getStoreValue);
  map[channelId] = token;
  setStoreValue(TOKEN_KEY, serializeTokenMap(map));
}

export function removeTokenForChannel(
  setStoreValue: (key: string, value: string) => void,
  getStoreValue: (key: string) => string | undefined,
  channelId: string,
): void {
  const map = loadAllTokens(getStoreValue);
  delete map[channelId];
  setStoreValue(TOKEN_KEY, serializeTokenMap(map));
}

export function clearAllTokens(
  deleteStoreValue: (key: string) => void,
): void {
  deleteStoreValue(TOKEN_KEY);
}

export function getChannelIds(
  getStoreValue: (key: string) => string | undefined,
): string[] {
  return Object.keys(loadAllTokens(getStoreValue));
}
```

- [ ] **Step 2: Rebuild to verify no build errors**

```bash
cd /home/ryola/PROJECT/RYL/rylyoutubetools/apps/desktop && npx vite build 2>&1 | tail -5
```

Expected: builds without errors (though main.ts will have import errors since we haven't updated it yet — that's Task 2).

- [ ] **Step 3: Commit**

```bash
git add packages/youtube-engine/src/token-store.ts
git commit -m "feat: multi-token store for per-channel auth"
```

---

### Task 2: Per-Channel Token Lookup in Main Process

**Files:**
- Modify: `apps/desktop/src/main/main.ts`

- [ ] **Step 1: Update imports**

Replace line 7:
```typescript
import { buildOAuthUrl, exchangeCodeForTokens, parseAuthCodeFromUrl, createApiClient, createDataApiClient, createAnalyticsApiClient, loadToken, saveToken, clearToken, tokenNeedsRefresh, refreshAccessToken } from '@spectrum/youtube-engine';
```
with:
```typescript
import { buildOAuthUrl, exchangeCodeForTokens, parseAuthCodeFromUrl, createApiClient, createDataApiClient, createAnalyticsApiClient, loadAllTokens, saveTokenForChannel, removeTokenForChannel, clearAllTokens, tokenNeedsRefresh, refreshAccessToken, getChannelIds } from '@spectrum/youtube-engine';
```

- [ ] **Step 2: Replace `getAccessTokenOrThrow` with `getAccessTokenForChannelOrThrow`**

Replace lines 31-37:
```typescript
function getAccessTokenOrThrow(): string {
  const token = loadToken((key) => secureStore.get(key) as string | undefined);
  if (!token || tokenNeedsRefresh(token)) {
    throw { code: 'AUTH_REQUIRED', message: 'Authentication required', status: 401 };
  }
  return token.accessToken;
}
```
with:
```typescript
function getAccessTokenForChannelOrThrow(channelId: string): string {
  const tokens = loadAllTokens((key) => secureStore.get(key) as string | undefined);
  const token = tokens[channelId];
  if (!token || tokenNeedsRefresh(token)) {
    throw { code: 'AUTH_REQUIRED', message: `Authentication required for channel ${channelId}`, status: 401 };
  }
  return token.accessToken;
}

function createYoutubeClientsForChannel(channelId: string) {
  const apiClient = createApiClient({
    fetch: (...args: Parameters<typeof fetch>) => fetch(...args),
    getAccessToken: () => getAccessTokenForChannelOrThrow(channelId),
  });
  return {
    dataApi: createDataApiClient(apiClient),
    analyticsApi: createAnalyticsApiClient(apiClient),
    rawClient: apiClient,
  };
}
```

- [ ] **Step 3: Update `youtube:auth-start` to save token per channel**

Replace lines 128-141 (the token save and resolve block inside `will-redirect`):
```typescript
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
```
with:
```typescript
        const tokens = await exchangeCodeForTokens(OAUTH_CONFIG, code);
        const tokenData = {
          accessToken: tokens.accessToken,
          refreshToken: tokens.refreshToken,
          expiryDate: Date.now() + tokens.expiresIn * 1000,
        };

        const tempClient = createApiClient({
          fetch: (...args: Parameters<typeof fetch>) => fetch(...args),
          getAccessToken: () => tokenData.accessToken,
        });
        const tempDataApi = createDataApiClient(tempClient);
        const channels = await tempDataApi.fetchMyChannels();

        for (const ch of channels) {
          saveTokenForChannel(
            (key, value) => secureStore.set(key, value),
            (key) => secureStore.get(key) as string | undefined,
            ch.id,
            tokenData,
          );
        }

        resolve({
          userEmail: 'connected@google.com',
          userName: 'YouTube Creator',
          channels,
        });
```

- [ ] **Step 4: Update `youtube:auth-status` to check any token**

Replace lines 161-168:
```typescript
ipcMain.handle('youtube:auth-status', async () => {
  try {
    getAccessTokenOrThrow();
    return true;
  } catch {
    return false;
  }
});
```
with:
```typescript
ipcMain.handle('youtube:auth-status', async () => {
  const channelIds = getChannelIds((key) => secureStore.get(key) as string | undefined);
  return channelIds.length > 0;
});
```

- [ ] **Step 5: Add `youtube:get-channels` handler**

Replace lines 170-173 (the `youtube:auth-logout` block):
```typescript
ipcMain.handle('youtube:auth-logout', async () => {
  clearToken((key) => secureStore.delete(key));
  return true;
});
```
with:
```typescript
ipcMain.handle('youtube:auth-logout', async () => {
  clearAllTokens((key) => secureStore.delete(key));
  return true;
});

ipcMain.handle('youtube:get-channels', async () => {
  const channelIds = getChannelIds((key) => secureStore.get(key) as string | undefined);
  if (channelIds.length === 0) return [];
  const tokens = loadAllTokens((key) => secureStore.get(key) as string | undefined);
  const allChannels: unknown[] = [];
  for (const chId of channelIds) {
    const token = tokens[chId];
    if (!token || tokenNeedsRefresh(token)) continue;
    try {
      const { dataApi } = createYoutubeClientsForChannel(chId);
      const channels = await dataApi.fetchMyChannels();
      allChannels.push(...channels);
    } catch {
      // skip expired tokens
    }
  }
  return allChannels;
});
```

- [ ] **Step 6: Update `youtube:fetch-overview` for per-channel tokens**

Replace lines 180-186:
```typescript
ipcMain.handle('youtube:fetch-overview', async (_event, channelIds: string[], dateRange: { startDate: string; endDate: string }) => {
  const { analyticsApi } = createYoutubeClients();
  const results = await Promise.all(
    channelIds.map((id) => analyticsApi.fetchChannelMetrics(id, dateRange)),
  );
  return results;
});
```
with:
```typescript
ipcMain.handle('youtube:fetch-overview', async (_event, channelIds: string[], dateRange: { startDate: string; endDate: string }) => {
  const results = await Promise.all(
    channelIds.map(async (id) => {
      const { analyticsApi } = createYoutubeClientsForChannel(id);
      return analyticsApi.fetchChannelMetrics(id, dateRange);
    }),
  );
  return results;
});
```

- [ ] **Step 7: Update `youtube:fetch-channel-detail` for per-channel tokens**

Replace lines 188-191:
```typescript
ipcMain.handle('youtube:fetch-channel-detail', async (_event, channelId: string, dateRange: { startDate: string; endDate: string }) => {
  const { analyticsApi } = createYoutubeClients();
  return analyticsApi.fetchDailyMetrics(channelId, dateRange);
});
```
with:
```typescript
ipcMain.handle('youtube:fetch-channel-detail', async (_event, channelId: string, dateRange: { startDate: string; endDate: string }) => {
  const { analyticsApi } = createYoutubeClientsForChannel(channelId);
  return analyticsApi.fetchDailyMetrics(channelId, dateRange);
});
```

- [ ] **Step 8: Remove old `createYoutubeClients` function**

Delete lines 39-49 (the `createYoutubeClients` function — it's been replaced by `createYoutubeClientsForChannel`):
```typescript
function createYoutubeClients() {
  const apiClient = createApiClient({
    fetch: (...args: Parameters<typeof fetch>) => fetch(...args),
    getAccessToken: getAccessTokenOrThrow,
  });
  return {
    dataApi: createDataApiClient(apiClient),
    analyticsApi: createAnalyticsApiClient(apiClient),
    rawClient: apiClient,
  };
}
```

- [ ] **Step 9: Remove old `youtube:fetch-channels` handler**

Delete lines 175-178:
```typescript
ipcMain.handle('youtube:fetch-channels', async () => {
  const { dataApi } = createYoutubeClients();
  return dataApi.fetchMyChannels();
});
```

- [ ] **Step 10: Rebuild and verify**

```bash
cd /home/ryola/PROJECT/RYL/rylyoutubetools/apps/desktop && npx vite build 2>&1 | tail -5
```

Expected: builds without errors.

- [ ] **Step 11: Commit**

```bash
git add apps/desktop/src/main/main.ts
git commit -m "feat: per-channel token lookup and multi-channel IPC handlers"
```

---

### Task 3: Preload Bridge and Type Declarations

**Files:**
- Modify: `apps/desktop/src/preload/index.ts`
- Modify: `apps/desktop/src/renderer/types/electron.d.ts`

- [ ] **Step 1: Add `youtubeGetChannels` to preload**

In `apps/desktop/src/preload/index.ts`, replace line 11:
```typescript
  youtubeFetchChannels: () => ipcRenderer.invoke('youtube:fetch-channels'),
```
with:
```typescript
  youtubeGetChannels: () => ipcRenderer.invoke('youtube:get-channels'),
```

- [ ] **Step 2: Add `youtubeGetChannels` to type declaration**

In `apps/desktop/src/renderer/types/electron.d.ts`, replace line 15:
```typescript
      youtubeFetchChannels: () => Promise<ChannelInfo[]>;
```
with:
```typescript
      youtubeGetChannels: () => Promise<ChannelInfo[]>;
```

- [ ] **Step 3: Rebuild and verify**

```bash
cd /home/ryola/PROJECT/RYL/rylyoutubetools/apps/desktop && npx vite build 2>&1 | tail -5
```

Expected: builds without errors.

- [ ] **Step 4: Commit**

```bash
git add apps/desktop/src/preload/index.ts apps/desktop/src/renderer/types/electron.d.ts
git commit -m "feat: add youtubeGetChannels bridge and type"
```

---

### Task 4: Renderer Store — Add Channels Tracking

**Files:**
- Modify: `apps/desktop/src/renderer/store/useStore.ts`

- [ ] **Step 1: Add `addChannels` action to store**

After line 54 (`selectChannel`) in the Store interface, add:
```typescript
  addChannels: (channels: ChannelInfo[]) => void;
```

- [ ] **Step 2: Implement `addChannels` in create store**

After the `selectChannel` implementation (around line 268), add:
```typescript
  addChannels: (newChannels) =>
    set((state) => {
      const existingIds = new Set(state.dashboard.channels.map((c) => c.id));
      const merged = [
        ...state.dashboard.channels,
        ...newChannels.filter((c) => !existingIds.has(c.id)),
      ];
      return { dashboard: { ...state.dashboard, channels: merged } };
    }),
```

- [ ] **Step 3: Commit**

```bash
git add apps/desktop/src/renderer/store/useStore.ts
git commit -m "feat: addChannels action for merging multi-channel auth"
```

---

### Task 5: AuthSection — Tambah Channel Button

**Files:**
- Modify: `apps/desktop/src/renderer/components/AuthSection.tsx`

- [ ] **Step 1: Rewrite `AuthSection.tsx`**

Replace the entire file content (current file is 74 lines):

```typescript
import { useStore } from '../store/useStore';

export function AuthSection() {
  const authStatus = useStore((s) => s.dashboard.authStatus);
  const userEmail = useStore((s) => s.dashboard.userEmail);
  const setDashboard = useStore((s) => s.setDashboard);
  const setDashboardError = useStore((s) => s.setDashboardError);
  const addChannels = useStore((s) => s.addChannels);

  async function doAuth() {
    if (!window.electronAPI) {
      setDashboardError('electronAPI tidak tersedia. Jalankan aplikasi melalui Electron (npm run dev), bukan browser.');
      return;
    }
    setDashboard({ authStatus: 'connecting', error: null });
    try {
      const result = await window.electronAPI.youtubeAuthStart();
      addChannels(result.channels);
      setDashboard({
        authStatus: 'connected',
        userEmail: result.userEmail,
        userName: result.userName,
      });
    } catch (err: any) {
      setDashboardError(err?.message || 'Login gagal');
      setDashboard({ authStatus: authStatus === 'connected' ? 'connected' : 'disconnected' });
    }
  }

  async function handleLogout() {
    if (!window.electronAPI) return;
    await window.electronAPI.youtubeAuthLogout();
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
        <button
          onClick={doAuth}
          className="mt-2 w-full rounded-lg border border-zinc-700 px-3 py-1.5 text-[10px] text-zinc-400 hover:border-accent hover:text-accent"
        >
          + Tambah Channel
        </button>
      </div>
    );
  }

  return (
    <button
      onClick={doAuth}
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
git commit -m "feat: tambah channel button on connected state"
```

---

### Task 6: App.tsx — Load Saved Channels on Startup

**Files:**
- Modify: `apps/desktop/src/renderer/App.tsx`

- [ ] **Step 1: Update startup auth check to restore saved channels**

Replace the entire `App.tsx` content:

```typescript
import { useEffect } from 'react';
import { useStore } from './store/useStore';
import { TabBar } from './components/TabBar';
import { SpectrumSidebar } from './components/SpectrumSidebar';
import { MixAudioSidebar } from './components/MixAudioSidebar';
import { DashboardSidebar } from './components/DashboardSidebar';
import { DashboardView } from './components/DashboardView';
import { PreviewCanvas } from './components/PreviewCanvas';

function App() {
  const activeTab = useStore((s) => s.activeTab);
  const setDashboard = useStore((s) => s.setDashboard);
  const addChannels = useStore((s) => s.addChannels);

  useEffect(() => {
    async function checkAuth() {
      if (!window.electronAPI) {
        console.warn('[ERROR] electronAPI not available - preload script may have failed');
        return;
      }
      try {
        const savedChannels = await window.electronAPI.youtubeGetChannels();
        if (savedChannels.length > 0) {
          addChannels(savedChannels);
          setDashboard({ authStatus: 'connected' });
        }
      } catch {
        // not authenticated, remain disconnected
      }
    }
    checkAuth();
  }, []);

  return (
    <div className="flex h-screen flex-col">
      <header className="flex h-12 items-center justify-between border-b border-zinc-800 px-4">
        <div className="flex items-center gap-3">
          <h1 className="text-sm font-semibold text-zinc-400">Spectrum Studio</h1>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[10px] text-zinc-700">v1.0 MVP</span>
        </div>
      </header>
      <TabBar />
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
    </div>
  );
}

export default App;
```

- [ ] **Step 2: Rebuild and verify**

```bash
cd /home/ryola/PROJECT/RYL/rylyoutubetools/apps/desktop && npx vite build 2>&1 | tail -5
```

Expected: builds without errors.

- [ ] **Step 3: Commit**

```bash
git add apps/desktop/src/renderer/App.tsx
git commit -m "feat: restore saved channels from multi-token store on startup"
```

---

### Task 7: Final Verification

- [ ] **Step 1: Full rebuild**

```bash
cd /home/ryola/PROJECT/RYL/rylyoutubetools/apps/desktop && npx vite build 2>&1 | tail -10
```

- [ ] **Step 2: Verify build output exists**

```bash
ls -la dist-electron/main.js dist-electron/index.js dist/index.html
```

- [ ] **Step 3: End-to-end test instructions**

Run `npm run dev`, then:
1. Click "Login with Google" → OAuth → select channel A → channel A appears
2. Click "+ Tambah Channel" → OAuth → select channel B → both channels appear
3. Dashboard shows metrics for all channels
4. Click "Semua Channel" → overview aggregates all channels
5. Click individual channel → detail view for that channel
