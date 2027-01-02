import { FlipHorizontal2, Lightbulb, Link2Off, Lock, RotateCcw, RotateCw, Trash2, Unlock } from 'lucide-react';
import { BOARD_HEIGHT, BOARD_WIDTH, type PartInstance, type PartLink } from '../types/game';
import { editFrame, type Ports } from '../engine/connectors';
import type { LinkOption } from '../engine/linkTargets';
import { PART_CATALOG } from '../engine/partCatalog';
import { PartLength } from './PartLength';
import { linkTools } from './linkTools';

interface SelectedPartActionsProps {
  part: PartInstance;
  links: PartLink[];
  ports: Ports;
  isSandbox: boolean;
  options: LinkOption[];
  singleLink: PartLink | null;
  length?: { parts: PartInstance[]; begin: (pointerId: number) => void; change: (width: number) => void };
  onRotate: (degrees: number) => void;
  onFlip: () => void;
  onLink: (option: LinkOption) => void;
  onDisconnect: (link: PartLink) => void;
  onToggleCandle?: () => void;
  onLock: () => void;
  onDelete: () => void;
}

function actionPosition(part: PartInstance, links: PartLink[], ports: Ports, withLength: boolean) {
  const { top, bottom, left, right, side } = editFrame(part, links, ports);
  const margin = withLength ? 54 : 34;
  let x = part.x;
  let y = part.y + top - margin;
  if (y < (withLength ? 164 : 144)) {
    if (part.y + bottom + margin < 640) y = part.y + bottom + margin;
    else {
      // A long upright plank has no room above or below the selection.
      const direction = part.x < BOARD_WIDTH / 2 ? 1 : -1;
      x += (direction > 0 ? right : left) + direction * (120 + (side === direction ? 46 : 0));
      y = part.y;
    }
  }
  return toolbarPosition(x, y);
}

export function toolbarPosition(x: number, y: number) {
  return {
    '--action-x': `${x / BOARD_WIDTH * 100}cqw`,
    top: `${y / BOARD_HEIGHT * 100}%`,
  };
}

export function PieceLockButton({ locked, onToggle }: { locked: boolean; onToggle: () => void }) {
  const Icon = locked ? Lock : Unlock;
  return (
    <button className="part-action" data-locked={locked}
      aria-label={locked ? 'Unlock piece' : 'Lock piece'}
      title={locked ? 'Unlock to edit and put this piece in the player’s tray' : 'Lock to prevent edits and keep this piece on the puzzle board'}
      onKeyDown={event => { if (event.code === 'Space') event.stopPropagation(); }}
      onClick={onToggle}>
      <Icon aria-hidden="true" size={19} />
    </button>
  );
}

export function SelectedPartActions({ part, links, ports, isSandbox, options, singleLink, length, onRotate, onFlip,
  onLink, onDisconnect, onToggleCandle, onLock, onDelete }: SelectedPartActionsProps) {
  return (
    <div
      className={`part-actions frosted-pill${length ? ' with-length' : ''}`}
      style={actionPosition(part, links, ports, !!length)}
    >
      {!part.locked && PART_CATALOG[part.type].rotatable && (
        <>
          <button
            onClick={() => onRotate(-15)}
            title="Rotate Left (Q)"
            className="part-action"
          >
            <RotateCcw size={15} />
          </button>
          <button
            onClick={() => onRotate(15)}
            title="Rotate Right (E)"
            className="part-action"
          >
            <RotateCw size={15} />
          </button>
        </>
      )}
      {!part.locked && PART_CATALOG[part.type].flippable && (
        <button
          onClick={onFlip}
          title="Flip Direction (F)"
          className="part-action"
        >
          <FlipHorizontal2 size={15} />
        </button>
      )}
      {options.map(option => {
        const { name, icon: Icon } = linkTools[option.type];
        return <button
          key={option.fromSide ?? option.type}
          onClick={() => onLink(option)}
          title={option.fromSide ? `Tie the ${option.fromSide < 0 ? 'left' : 'right'} end` : `Connect ${name}`}
          className="link-tool"
          data-link-type={option.type}
        >
          <Icon size={14} />
          {option.fromSide === -1 ? 'Left rope' : option.fromSide === 1 ? 'Right rope' : name}
        </button>;
      })}
      {singleLink && (
        <button className="disconnect" onClick={() => onDisconnect(singleLink)}
          title={`Disconnect ${linkTools[singleLink.type].name}`} aria-label={`Disconnect ${linkTools[singleLink.type].name}`}>
          <Link2Off size={16} />
        </button>
      )}
      {onToggleCandle && (
        <button className="candle-tool" onClick={onToggleCandle}>
          <Lightbulb size={14} /> {part.props?.initiallyPowered === false ? 'Start lit' : 'Start unlit'}
        </button>
      )}
      {isSandbox && <PieceLockButton locked={part.locked} onToggle={onLock} />}
      {!part.locked && (
        <button
          onClick={onDelete}
          title="Remove part (Delete)"
          className="part-action remove"
        >
          <Trash2 size={15} />
        </button>
      )}
      {length && (
        <PartLength part={part} parts={length.parts} onBeginDrag={length.begin} onChange={length.change} />
      )}
    </div>
  );
}
