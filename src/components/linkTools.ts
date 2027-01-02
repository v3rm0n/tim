import { Activity, Cable, Zap } from 'lucide-react';
import type { LinkDraft } from '../engine/boardInteraction';
import { isSupply, PART_CATALOG } from '../engine/partCatalog';
import type { PartInstance } from '../types/game';

export const linkTools = {
  power: { name: 'power', icon: Zap },
  wire: { name: 'signal', icon: Activity },
  belt: { name: 'belt', icon: Cable },
  rope: { name: 'rope', icon: Cable },
};

export function connectionHint(draft: LinkDraft, start: PartInstance, editable: number, phone: boolean, sandbox: boolean, showHints: boolean) {
  if (!showHints) {
    if (editable) return 'Tap a minus to disconnect.';
    return phone ? '' : 'Tap empty space to cancel.';
  }
  const { type, validTargetIds } = draft;
  const cancel = phone ? '' : ' Tap empty space to cancel.';
  if (type === 'wire' || type === 'power') {
    if (editable === validTargetIds.size) return 'Tap a minus to disconnect.';
    const match = type === 'power'
      ? isSupply(start.type) ? 'gold plug' : 'gold outlet'
      : PART_CATALOG[start.type].wireSource ? 'teal input jack' : 'teal sender pin';
    return `Tap a ${match} to connect.` + (editable ? ' Tap a minus to disconnect.' : cancel);
  }
  if (editable) return 'Tap a ring to connect or a minus to disconnect.';
  if (type === 'belt') return 'Tap a highlighted part to connect.' + cancel;
  if (phone) return 'Tap pulleys in order, then choose an end.';
  return (sandbox ? 'Tap gold pulleys in order if needed, then a teal ring.'
    : 'Choose a path for the rope and finish at a teal ring.') + cancel;
}
