import { useStore } from '../store/useStore';
import type { TemplateId } from '@spectrum/shared';

const TEMPLATES: { id: TemplateId; label: string }[] = [
  { id: 'monstercat', label: 'Monstercat' },
  { id: 'ncs', label: 'NCS' },
  { id: 'podcast', label: 'Podcast' },
  { id: 'minimal', label: 'Minimal' },
];

export function TemplatePanel() {
  const currentTemplate = useStore((s) => s.currentTemplate);
  const applyTemplate = useStore((s) => s.applyTemplate);
  const resetProject = useStore((s) => s.resetProject);

  return (
    <div className="space-y-3">
      <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
        Templates
      </h2>

      <div className="grid grid-cols-2 gap-1">
        {TEMPLATES.map((t) => (
          <button
            key={t.id}
            onClick={() => applyTemplate(t.id)}
            className={`rounded px-2 py-2 text-xs transition-colors ${
              currentTemplate === t.id
                ? 'bg-accent text-white'
                : 'bg-zinc-800 text-zinc-400 hover:bg-zinc-700'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <button
        onClick={resetProject}
        className="w-full rounded bg-zinc-800 px-2 py-1 text-xs text-zinc-500 transition-colors hover:bg-zinc-700"
      >
        Reset to Default
      </button>
    </div>
  );
}
