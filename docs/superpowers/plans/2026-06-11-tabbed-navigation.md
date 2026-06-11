# Tabbed Navigation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the single-sidebar layout with a tabbed navigation system where each tab shows its own sidebar and main content area.

**Architecture:** Add a `TabBar` component below the header. Each tab maps to a route-like state in Zustand. The `App.tsx` layout renders the active tab's sidebar and content. The "Spectrum" tab keeps the current sidebar. The "Mix Audio" tab gets a new sidebar with audio mixing controls.

**Tech Stack:** React, Zustand, TailwindCSS (existing)

---

## File Map

| File | Action | Purpose |
|------|--------|---------|
| `apps/desktop/src/renderer/store/useStore.ts` | Modify | Add `activeTab` state + `setActiveTab` action |
| `apps/desktop/src/renderer/components/TabBar.tsx` | Create | Horizontal tab bar component |
| `apps/desktop/src/renderer/components/SpectrumSidebar.tsx` | Create | Rename current Sidebar content to Spectrum tab |
| `apps/desktop/src/renderer/components/MixAudioSidebar.tsx` | Create | New sidebar for Mix Audio tab |
| `apps/desktop/src/renderer/components/MixAudioPanel.tsx` | Create | Audio mixing controls (trim, normalize, volume per-track) |
| `apps/desktop/src/renderer/App.tsx` | Modify | Render TabBar + conditional sidebar based on active tab |
| `apps/desktop/src/renderer/components/Sidebar.tsx` | Delete | Replaced by SpectrumSidebar + MixAudioSidebar |

---

### Task 1: Add Active Tab State to Store

**Files:**
- Modify: `apps/desktop/src/renderer/store/useStore.ts`

- [ ] **Step 1: Add tab type and state to the store**

Open `apps/desktop/src/renderer/store/useStore.ts`. Add a `TabId` type and the `activeTab` state slice:

```typescript
// Add near the top, after existing type imports
export type TabId = 'spectrum' | 'mix-audio';
```

Add to the `State` interface:

```typescript
activeTab: TabId;
```

Add default value in `create()`:

```typescript
activeTab: 'spectrum',
```

Add action to the `Actions` interface:

```typescript
setActiveTab: (tab: TabId) => void;
```

Add action implementation:

```typescript
setActiveTab: (tab) => set({ activeTab: tab }),
```

- [ ] **Step 2: Verify store compiles**

Run: `pnpm typecheck` from the desktop app directory. Expected: no errors related to store.

---

### Task 2: Create TabBar Component

**Files:**
- Create: `apps/desktop/src/renderer/components/TabBar.tsx`

- [ ] **Step 1: Create TabBar component**

```tsx
import { useStore, TabId } from '../store/useStore';

const TABS: { id: TabId; label: string }[] = [
  { id: 'spectrum', label: 'Spectrum' },
  { id: 'mix-audio', label: 'Mix Audio' },
];

export function TabBar() {
  const activeTab = useStore((s) => s.activeTab);
  const setActiveTab = useStore((s) => s.setActiveTab);

  return (
    <div className="flex border-b border-zinc-800 bg-zinc-900">
      {TABS.map((tab) => (
        <button
          key={tab.id}
          onClick={() => setActiveTab(tab.id)}
          className={`px-4 py-2 text-xs font-medium transition-colors ${
            activeTab === tab.id
              ? 'border-b-2 border-accent text-white'
              : 'text-zinc-500 hover:text-zinc-300'
          }`}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}
```

- [ ] **Step 2: Verify TabBar renders**

Run: `pnpm dev` and check the tab bar appears below the header. Expected: "Spectrum" and "Mix Audio" tabs visible.

---

### Task 3: Create SpectrumSidebar (Extract from Sidebar)

**Files:**
- Create: `apps/desktop/src/renderer/components/SpectrumSidebar.tsx`

- [ ] **Step 1: Create SpectrumSidebar with current sidebar content**

```tsx
import { PlaybackControls } from './PlaybackControls';
import { EqualizerPanel } from './EqualizerPanel';
import { VisualizerPanel } from './VisualizerPanel';
import { TemplatePanel } from './TemplatePanel';
import { ProjectActions } from './ProjectActions';
import { ExportPanel } from './ExportPanel';

export function SpectrumSidebar() {
  return (
    <aside className="flex w-72 flex-col overflow-y-auto border-r border-zinc-800">
      <div className="flex-1 space-y-6 p-4">
        <div>
          <h2 className="mb-2 text-xs font-semibold uppercase tracking-wider text-zinc-500">
            Project
          </h2>
          <ProjectActions />
        </div>
        <PlaybackControls />
        <EqualizerPanel />
        <VisualizerPanel />
        <TemplatePanel />
      </div>
      <div className="border-t border-zinc-800 p-4">
        <ExportPanel />
      </div>
    </aside>
  );
}
```

- [ ] **Step 2: Update App.tsx to import SpectrumSidebar instead of Sidebar**

Open `apps/desktop/src/renderer/App.tsx`:

```tsx
import { SpectrumSidebar } from './components/SpectrumSidebar';
import { PreviewCanvas } from './components/PreviewCanvas';

function App() {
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
        <SpectrumSidebar />
        <PreviewCanvas />
      </main>
    </div>
  );
}

export default App;
```

- [ ] **Step 3: Verify Spectrum tab works identically to before**

Run: `pnpm dev`. Expected: same layout as before, Spectrum tab is active by default.

---

### Task 4: Create MixAudioPanel

**Files:**
- Create: `apps/desktop/src/renderer/components/MixAudioPanel.tsx`

- [ ] **Step 1: Create MixAudioPanel component**

```tsx
import { useState, useCallback } from 'react';
import { useStore } from '../store/useStore';

interface AudioTrack {
  id: string;
  name: string;
  volume: number;
  muted: boolean;
}

export function MixAudioPanel() {
  const [tracks, setTracks] = useState<AudioTrack[]>([]);
  const audioFile = useStore((s) => s.audioFile);

  const handleAddTrack = useCallback(async () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'audio/*';
    input.onchange = async (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file) return;
      setTracks((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          name: file.name.replace(/\.[^.]+$/, ''),
          volume: 100,
          muted: false,
        },
      ]);
    };
    input.click();
  }, []);

  const updateTrack = useCallback((id: string, updates: Partial<AudioTrack>) => {
    setTracks((prev) =>
      prev.map((t) => (t.id === id ? { ...t, ...updates } : t))
    );
  }, []);

  const removeTrack = useCallback((id: string) => {
    setTracks((prev) => prev.filter((t) => t.id !== id));
  }, []);

  return (
    <div className="space-y-4">
      <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
        Mix Audio
      </h2>

      {tracks.length === 0 ? (
        <div className="rounded border border-dashed border-zinc-700 p-6 text-center">
          <p className="text-xs text-zinc-500">No tracks loaded</p>
          <p className="mt-1 text-[10px] text-zinc-600">
            Add audio files to start mixing
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {tracks.map((track) => (
            <div
              key={track.id}
              className="rounded bg-zinc-800/50 p-3 space-y-2"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs text-zinc-300 truncate">
                  {track.name}
                </span>
                <button
                  onClick={() => removeTrack(track.id)}
                  className="text-zinc-600 hover:text-red-400 text-[10px]"
                >
                  Remove
                </button>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] text-zinc-500 w-8">Vol</span>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={track.volume}
                  onChange={(e) =>
                    updateTrack(track.id, { volume: Number(e.target.value) })
                  }
                  className="flex-1 h-1 accent-accent"
                />
                <span className="text-[10px] text-zinc-400 w-8 text-right">
                  {track.volume}%
                </span>
              </div>
              <div className="flex gap-1">
                <button
                  onClick={() =>
                    updateTrack(track.id, { muted: !track.muted })
                  }
                  className={`rounded px-2 py-0.5 text-[10px] transition-colors ${
                    track.muted
                      ? 'bg-red-900/50 text-red-400'
                      : 'bg-zinc-700 text-zinc-400 hover:bg-zinc-600'
                  }`}
                >
                  {track.muted ? 'Muted' : 'Mute'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <button
        onClick={handleAddTrack}
        className="w-full rounded border border-dashed border-zinc-700 px-3 py-2 text-xs text-zinc-400 transition-colors hover:border-accent hover:text-accent"
      >
        + Add Track
      </button>
    </div>
  );
}
```

- [ ] **Step 2: Verify MixAudioPanel renders**

Temporarily add MixAudioPanel to App.tsx to test. Expected: "Mix Audio" section with add track button and empty state.

---

### Task 5: Create MixAudioSidebar

**Files:**
- Create: `apps/desktop/src/renderer/components/MixAudioSidebar.tsx`

- [ ] **Step 1: Create MixAudioSidebar**

```tsx
import { MixAudioPanel } from './MixAudioPanel';

export function MixAudioSidebar() {
  return (
    <aside className="flex w-72 flex-col overflow-y-auto border-r border-zinc-800">
      <div className="flex-1 space-y-6 p-4">
        <MixAudioPanel />
      </div>
    </aside>
  );
}
```

---

### Task 6: Wire Tab Navigation in App.tsx

**Files:**
- Modify: `apps/desktop/src/renderer/App.tsx`

- [ ] **Step 1: Update App.tsx with conditional sidebar rendering**

```tsx
import { useStore } from './store/useStore';
import { TabBar } from './components/TabBar';
import { SpectrumSidebar } from './components/SpectrumSidebar';
import { MixAudioSidebar } from './components/MixAudioSidebar';
import { PreviewCanvas } from './components/PreviewCanvas';

function App() {
  const activeTab = useStore((s) => s.activeTab);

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
        {activeTab === 'spectrum' && <SpectrumSidebar />}
        {activeTab === 'mix-audio' && <MixAudioSidebar />}
        <PreviewCanvas />
      </main>
    </div>
  );
}

export default App;
```

- [ ] **Step 2: Verify tab switching works**

Run: `pnpm dev`. Expected:
- Click "Spectrum" → current sidebar with all panels
- Click "Mix Audio" → new sidebar with MixAudioPanel
- PreviewCanvas stays visible in both tabs

---

### Task 7: Delete Old Sidebar.tsx

**Files:**
- Delete: `apps/desktop/src/renderer/components/Sidebar.tsx`

- [ ] **Step 1: Remove Sidebar.tsx**

```bash
rm apps/desktop/src/renderer/components/Sidebar.tsx
```

- [ ] **Step 2: Verify no import errors**

Run: `pnpm typecheck`. Expected: no errors referencing Sidebar.

---

### Task 8: Final Verification

- [ ] **Step 1: Run all checks**

```bash
pnpm typecheck
pnpm lint
```

Expected: no errors.

- [ ] **Step 2: Manual test**

Run: `pnpm dev`. Test:
1. Spectrum tab loads by default with all panels
2. Mix Audio tab shows empty state + Add Track button
3. Adding tracks shows track cards with volume sliders
4. Mute/unmute works
5. Removing tracks works
6. PreviewCanvas renders in both tabs
7. Audio playback still works in Spectrum tab

- [ ] **Step 3: Commit**

```bash
git add -A
git commit -m "feat: add tabbed navigation with Spectrum and Mix Audio tabs"
```
