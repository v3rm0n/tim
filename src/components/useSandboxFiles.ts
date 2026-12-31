import { useCallback, useEffect, useRef, type RefObject } from 'react';
import { isPointerEditing, type BoardInteraction } from '../engine/boardInteraction';
import { readSandboxFile, writeSandboxFile } from '../engine/sandboxFile';
import type { WorkshopBuild } from './useWorkshopPointer';

export function useSandboxFiles(buildRef: RefObject<WorkshopBuild>, interactionRef: RefObject<BoardInteraction>,
  applyImport: (build: WorkshopBuild) => void, notify: (message: string) => void) {
  const importRequest = useRef(0);
  const cancelImport = useCallback(() => { importRequest.current++; }, []);
  useEffect(() => cancelImport, [cancelImport]);

  const save = useCallback(() => {
    const { parts, links } = buildRef.current;
    const blob = new Blob([writeSandboxFile(parts, links)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'the-indirect-method.json';
    link.click();
    URL.revokeObjectURL(url);
    notify('Saved contraption JSON!');
  }, [buildRef, notify]);

  const load = useCallback(() => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json,application/json';
    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) return;
      const request = ++importRequest.current;
      const text = await file.text().catch(() => null);
      if (request !== importRequest.current) return;
      if (text === null) {
        notify('Could not open the contraption file.');
        return;
      }
      if (isPointerEditing(interactionRef.current)) {
        notify('Finish editing the part before importing a contraption.');
        return;
      }
      try {
        const { parts, links, removedLinks } = readSandboxFile(text);
        applyImport({ parts, links });
        const label = removedLinks === 1 ? 'connection' : 'connections';
        notify(removedLinks ? `Loaded contraption. Removed ${removedLinks} unsupported ${label}.` : 'Loaded contraption!');
      } catch (error) {
        notify(error instanceof Error ? error.message : 'Could not load the contraption.');
      }
    };
    input.click();
  }, [interactionRef, applyImport, notify]);

  return { save, load, cancelImport };
}
