import { Activity, Cable, Zap } from 'lucide-react';
import type { LinkDraft } from '../engine/boardInteraction';
import { isSupply, PART_CATALOG } from '../engine/partCatalog';
import type { PartInstance } from '../types/game';

export const linkTools = {
  power: { name: 'power', icon: Zap, first: 'Tap a gold plug or outlet to start the power lead.',
    unavailable: 'Place a power supply and a device with a free gold plug first.' },
  wire: { name: 'signal', icon: Activity, first: 'Tap a teal signal pin or input jack to start the wire.',
    unavailable: 'Place a signal sender and a device with a teal input first.' },
  belt: { name: 'belt', icon: Cable, first: 'Tap the first hub to attach the belt.',
    unavailable: 'Place a driver and a part with a free belt hub first.' },
  rope: { name: 'rope', icon: Cable, first: 'Tap a part to attach the first end of the rope.',
    unavailable: 'Place two parts with free rope attachments first.' },
};

export function connectionHint(draft: LinkDraft, start: PartInstance, editable: number, phone: boolean, sandbox: boolean, showHints: boolean) {
  const { type, validTargetIds } = draft;
  if (!showHints) {
    if (!draft.fromTray) {
      if (editable) return 'Tap a minus to disconnect.';
      return phone ? '' : 'Tap empty space to cancel.';
    }
    if (type === 'rope') return 'Tap any pulleys along the way, then the other end.';
    if (type === 'belt') return 'Tap the other hub to fit the belt.';
  }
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
