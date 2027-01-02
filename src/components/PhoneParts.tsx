import { useRef, useState, type PointerEvent } from 'react';
import { ChevronDown, LayoutGrid } from 'lucide-react';
import { trayKey, trayName } from '../engine/inventory';
import { PART_CATEGORIES } from '../engine/partCatalog';
import type { PortsFor } from '../engine/connectors';
import { isLinkType, type TrayItem, PartCategory, PartProps, TrayType } from '../types/game';
import { PartThumbnail } from './PartThumbnail';
import { PhoneDialog } from './PhoneDialog';

interface PhonePartsProps {
  active: boolean;
  inventory: TrayItem[];
  portsFor: PortsFor;
  sandbox: boolean;
  height: number;
  selected?: TrayItem;
  caption?: string;
  onChoose: (type: TrayType, props?: PartProps) => void;
  onDrag: (type: TrayType, props: PartProps | undefined, event: PointerEvent<HTMLButtonElement>) => void;
}

// Wait for real motion before starting an inventory drag. A tap just arms the
// part, so the board and the saved inventory don't flicker during a choice.
function QuickPart({ item, selected, portsFor, onChoose, onDrag }: Pick<PhonePartsProps,
  'selected' | 'portsFor' | 'onChoose' | 'onDrag'> & { item: TrayItem }) {
  const press = useRef<{ id: number; x: number; y: number } | null>(null);
  const { type, count, props } = item;
  const name = trayName(item);
  return (
    <button className="phone-tile" data-connection={isLinkType(type) || undefined} disabled={count === 0} title={name} aria-pressed={!!selected && trayKey(selected) === trayKey(item)}
      aria-label={count === undefined ? name : `${name}, ${count} remaining`}
      onPointerDown={event => {
        if (!event.isPrimary || event.button !== 0) return;
        event.preventDefault();
        event.currentTarget.setPointerCapture(event.pointerId);
        press.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
      }}
      onPointerMove={event => {
        const start = press.current;
        if (!start || start.id !== event.pointerId || Math.hypot(event.clientX - start.x, event.clientY - start.y) <= 8) return;
        press.current = null;
        onDrag(type, props, event);
      }}
      onPointerUp={event => {
        if (press.current?.id !== event.pointerId) return;
        press.current = null;
        // A connection replaces the tray with attachment buttons. Wait for the tap's
        // click so it can't land on a newly mounted button under the finger.
        if (!isLinkType(type)) onChoose(type, props);
      }}
      onLostPointerCapture={() => { press.current = null; }}
      onClick={event => { if (isLinkType(type) || event.detail === 0) onChoose(type, props); }}>
      <PartThumbnail type={type} ports={isLinkType(type) ? undefined : portsFor({ type, props })} size={64} initiallyPowered={props?.initiallyPowered} />
      {isLinkType(type) && (type === 'power' ? 'Power' : name)}
      {count !== undefined && count !== 1 && <span className="phone-count">{count}</span>}
    </button>
  );
}

export function PhoneParts({ active, inventory, portsFor, sandbox, height, selected, caption, onChoose, onDrag }: PhonePartsProps) {
  const [open, setOpen] = useState(false);
  const [category, setCategory] = useState<PartCategory>('structure');
  const [recent, setRecent] = useState<TrayType[]>(['plank', 'seesaw', 'spring', 'trampoline', 'brick_wall']);
  if (!active) return null;
  const group = PART_CATEGORIES.find(c => c.id === category)!;
  const slots = Math.max(2, Math.min(6, Math.floor((height - 4) / 48)));
  const hasPicker = sandbox || inventory.length > Math.min(5, slots);
  const visible = hasPicker ? Math.min(5, slots - 1) : inventory.length;
  const puzzleItems = !sandbox && hasPicker
    ? [...inventory].sort((a, b) => (b.count ?? 0) - (a.count ?? 0))
    : inventory;
  const items: TrayItem[] = sandbox ? group.parts.map(type => ({ type })) : puzzleItems;
  const quick: TrayItem[] = sandbox ? recent.map(type => ({ type })) : puzzleItems;
  const shown = quick.slice(0, visible);
  // A choice from further down the catalog must remain visible and cancelable.
  const armed = selected && quick.find(item => trayKey(item) === trayKey(selected));
  if (armed && !shown.includes(armed)) shown[shown.length - 1] = armed;

  function choose(type: TrayType, props?: PartProps) {
    setOpen(false);
    if (sandbox) setRecent(prev => [type, ...prev.filter(t => t !== type)].slice(0, 5));
    onChoose(type, props);
  }

  return (
    <>
      <div className="phone-bank" role="group" aria-label={sandbox ? 'Recent parts' : 'Parts'}>
        {shown.map(item => <QuickPart key={trayKey(item)} item={item} selected={selected} portsFor={portsFor}
          onChoose={choose} onDrag={onDrag} />)}
        {hasPicker && <button className="phone-all" aria-label="All parts" onClick={() => setOpen(true)}>
          <LayoutGrid />{sandbox ? 'All parts' : `All ${inventory.length}`}
        </button>}
      </div>
      {open && <PhoneDialog title={sandbox ? 'All parts' : 'Choose a part'} caption={caption} onClose={() => setOpen(false)}
        accessory={sandbox && <label className="phone-category">
          <select aria-label="Part category" value={category} onChange={event => setCategory(event.target.value as PartCategory)}>
            {PART_CATEGORIES.map(c => <option key={c.id} value={c.id}>{c.label}</option>)}
          </select>
          <ChevronDown size={18} />
        </label>}>
        <div className="phone-grid">
          {items.map(({ type, props, count }) => (
            <button key={trayKey({ type, props })} disabled={count === 0} onClick={() => choose(type, props)}>
              <PartThumbnail type={type} ports={isLinkType(type) ? undefined : portsFor({ type, props })} size={64} initiallyPowered={props?.initiallyPowered} />
              <span>{trayName({ type, props })}</span>
              {count !== undefined && count !== 1 && <span className="phone-count">{count}</span>}
            </button>
          ))}
        </div>
      </PhoneDialog>}
    </>
  );
}
