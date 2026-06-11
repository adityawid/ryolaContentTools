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
