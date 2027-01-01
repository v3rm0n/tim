import { X } from 'lucide-react';
import type { LinkDraft } from '../engine/boardInteraction';
import type { LinkTarget, Side } from '../engine/linkTargets';
import { PART_CATALOG } from '../engine/partCatalog';
import { BOARD_HEIGHT, BOARD_WIDTH, type PartInstance, type Point } from '../types/game';
import { PartThumbnail } from './PartThumbnail';

export function TargetRings({ targets, offset }: { targets: LinkTarget[]; offset: Point | null }) {
  const scale = offset ? 2 : 1;
  return targets.map(({ part, port, side, remove }, i) => (
    <span key={part.id + side} aria-hidden="true" className="phone-ring" data-remove={remove}
      style={{ left: (port.x - (offset?.x ?? 0)) * scale / BOARD_WIDTH * 100 + '%',
        top: (port.y - (offset?.y ?? 0)) * scale / BOARD_HEIGHT * 100 + '%' }}>
      {targets.length > 1 && <b>{i + 1}</b>}
    </span>
  ));
}

interface ConnectionProps {
  draft: LinkDraft;
  targets: LinkTarget[];
  onConnect: (part: PartInstance, side?: Side) => void;
  onCancel: () => void;
}

export function PhoneConnections({ draft, targets, onConnect, onCancel }: ConnectionProps) {
  return (
    <>
      <strong className="phone-link-kind">{draft.type} to</strong>
      <div className="phone-targets">
        {targets.map(({ part, side, remove }, i) => {
          const label = side ? (side === -1 ? 'Left end' : 'Right end') : PART_CATALOG[part.type].name;
          const number = targets.length > 1 ? i + 1 : null;
          return (
            <button key={part.id + side} data-remove={remove} onClick={() => onConnect(part, side)}
              aria-label={`${remove ? 'Disconnect' : 'Connect to'} ${label}${number ? ' ' + number : ''}`}>
              <PartThumbnail type={part.type} size={48} />
              {number && <span className="phone-count">{number}</span>}
              {remove ? 'Unlink' : label}
            </button>
          );
        })}
      </div>
      <button className="phone-key" onClick={onCancel}><X />Cancel</button>
    </>
  );
}
