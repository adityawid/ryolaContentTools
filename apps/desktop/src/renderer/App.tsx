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
