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
