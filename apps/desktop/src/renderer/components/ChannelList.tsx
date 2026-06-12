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
