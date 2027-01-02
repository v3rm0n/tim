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
    left: `clamp(var(--action-inset, 115px), ${x / BOARD_WIDTH * 100}%, 100% - var(--action-inset, 115px))`,
    top: `${y / BOARD_HEIGHT * 100}%`,
  };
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
          className="piece-lock link-tool"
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
        <button className="piece-lock" onClick={onToggleCandle}>
          <Lightbulb size={14} /> {part.props?.initiallyPowered === false ? 'Start lit' : 'Start unlit'}
        </button>
      )}
      {isSandbox && (
        <button
          className="piece-lock mobile-lock"
          title={part.locked ? 'Unlock to edit this piece' : 'Protect this piece from moving or being deleted while building'}
          onClick={onLock}
        >
          {part.locked ? <><Unlock size={14} /> Unlock</> : <><Lock size={14} /> Lock</>}
        </button>
      )}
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
