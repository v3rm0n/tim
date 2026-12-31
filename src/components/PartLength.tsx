import { Minus, Plus } from 'lucide-react';
import { burnSeconds } from '../engine/fire';
import { maxPartLength, minPartLength } from '../engine/geometry';
import { getPartDimensions, PART_CATALOG } from '../engine/partCatalog';
import { PartInstance, PLACEMENT_STEP } from '../types/game';

interface PartLengthProps {
  part: PartInstance;
  parts: PartInstance[];
  onChange: (width: number) => void;
  onBeginDrag: (pointerId: number) => void;
}

export function PartLength({ part, parts, onChange, onBeginDrag }: PartLengthProps) {
  const { width } = getPartDimensions(part.type, part.props);
  const max = maxPartLength(part, parts);
  const min = minPartLength(part.type);
  const name = PART_CATALOG[part.type].name;
  const longer = `Lengthen ${part.type}`;
  const step = PLACEMENT_STEP;
  return (
    <div className="part-length">
      <label htmlFor="part-width">Length</label>
      <button title={`Shorten ${part.type}`} disabled={width <= min}
        onClick={() => onChange((Math.ceil(width / step) - 1) * step)}>
        <Minus size={14} />
      </button>
      <input id="part-width" aria-label={`${name} length`} type="range"
        aria-valuetext={part.type === 'fuse' ? burnSeconds(width) + ' seconds' : undefined}
        min={min} max={max} step={step} value={width} disabled={max === min}
        onPointerDown={event => onBeginDrag(event.pointerId)}
        onChange={event => onChange(event.currentTarget.valueAsNumber)} />
      <button title={width >= max ? `Move the ${part.type} to make room` : longer}
        aria-label={longer} disabled={width >= max}
        onClick={() => onChange((Math.floor(width / step) + 1) * step)}>
        <Plus size={14} />
      </button>
    </div>
  );
}
