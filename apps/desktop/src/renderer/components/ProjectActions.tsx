import { useStore } from '../store/useStore';
import { projectSchema } from '@spectrum/shared';
import type { Project } from '@spectrum/shared';

export function ProjectActions() {
  const getProject = useStore((s) => s.getProject);
  const loadProject = useStore((s) => s.loadProject);
  const resetProject = useStore((s) => s.resetProject);

  const handleSave = () => {
    const project = getProject();
    const json = JSON.stringify(project, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'project.spectrum';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleLoad = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.spectrum';
    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) return;
      const text = await file.text();
      try {
        const data = JSON.parse(text) as Project;
        const result = projectSchema.safeParse(data);
        if (result.success) {
          loadProject(result.data);
        } else {
          alert('Invalid project file');
        }
      } catch {
        alert('Failed to parse project file');
      }
    };
    input.click();
  };

  return (
    <div className="flex gap-1">
      <button
        onClick={handleSave}
        className="flex-1 rounded bg-zinc-800 px-2 py-1 text-xs text-zinc-400 transition-colors hover:bg-zinc-700"
      >
        Save
      </button>
      <button
        onClick={handleLoad}
        className="flex-1 rounded bg-zinc-800 px-2 py-1 text-xs text-zinc-400 transition-colors hover:bg-zinc-700"
      >
        Load
      </button>
      <button
        onClick={resetProject}
        className="flex-1 rounded bg-zinc-800 px-2 py-1 text-xs text-zinc-500 transition-colors hover:bg-zinc-700"
      >
        New
      </button>
    </div>
  );
}
