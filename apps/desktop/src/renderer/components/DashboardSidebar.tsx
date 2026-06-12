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
