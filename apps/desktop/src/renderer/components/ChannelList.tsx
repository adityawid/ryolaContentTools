import { useStore } from '../store/useStore';

export function ChannelList() {
  const channels = useStore((s) => s.dashboard.channels);
  const selectedChannelId = useStore((s) => s.dashboard.selectedChannelId);
  const selectChannel = useStore((s) => s.selectChannel);
  const removeChannel = useStore((s) => s.removeChannel);

  async function handleDisconnect(channelId: string) {
    if (!window.electronAPI) return;
    await window.electronAPI.youtubeAuthLogoutChannel(channelId);
    removeChannel(channelId);
  }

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
          <div
            key={ch.id}
            className={`group flex items-center rounded-lg ${
              selectedChannelId === ch.id
                ? 'border-l-[3px] border-accent bg-zinc-700'
                : 'bg-zinc-800'
            }`}
          >
            <button
              onClick={() => selectChannel(ch.id)}
              className="flex-1 px-3 py-2 text-left text-xs min-w-0"
            >
              <span className={`truncate block ${selectedChannelId === ch.id ? 'text-white' : 'text-zinc-400 hover:text-zinc-200'}`}>
                {ch.title}
              </span>
              <span className="text-[10px] text-zinc-500">
                {ch.subscriberCount.toLocaleString()} subs
              </span>
            </button>
            <button
              onClick={(e) => { e.stopPropagation(); handleDisconnect(ch.id); }}
              className="mr-2 shrink-0 p-0.5 text-zinc-600 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-opacity"
              title="Disconnect channel"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="3 6 5 6 21 6" />
                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                <line x1="10" y1="11" x2="10" y2="17" />
                <line x1="14" y1="11" x2="14" y2="17" />
              </svg>
            </button>
          </div>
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
