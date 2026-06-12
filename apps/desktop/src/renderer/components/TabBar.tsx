import { useStore } from '../store/useStore';
import type { TabId } from '../store/useStore';

const TABS: { id: TabId; label: string }[] = [
  { id: 'spectrum', label: 'Spectrum' },
  { id: 'mix-audio', label: 'Mix Audio' },
  { id: 'dashboard', label: 'Dashboard' },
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
