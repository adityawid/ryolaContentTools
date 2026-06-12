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
      if (!window.electronAPI) return;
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
