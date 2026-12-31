import { useState } from 'react';
import { Bell, CircleDot, Link, LockKeyhole, Settings, Sun, Wind, Wrench } from 'lucide-react';
import { InventoryItem, PartCategory, PartInstance, PartProps, PartType } from '../types/game';
import { PART_CATALOG, PART_CATEGORIES } from '../engine/partCatalog';
import { PartThumbnail } from './PartThumbnail';

interface PartsTrayProps {
  isSandbox: boolean;
  disabled: boolean;
  inventory: InventoryItem[];
  selected: PartInstance | null;
  onToggleLock: () => void;
  onStartSpawn: (type: PartType, props?: PartProps, pointer?: React.PointerEvent<HTMLButtonElement>) => void;
}

const CATEGORY_ICONS = {
  movers: CircleDot,
  structure: Wrench,
  drive: Settings,
  ropes: Link,
  light: Sun,
  forces: Wind,
  goals: Bell,
};

function shortName(type: PartType) {
  if (type === 'jack_box') return 'Jack';
  if (type === 'mouse_hole') return 'Hole';
  if (type === 'bulb') return 'Bulb';
  if (type === 'solar_panel') return 'Solar';
  if (type === 'eye_hook') return 'Eye Hook';
  if (type === 'boxing_glove') return 'Glove';
  if (type === 'magnifier') return 'Lens';
  return PART_CATALOG[type].name.replace(/^(Brass|Electric|Desk|Birch|Pressure|Curved|Light|Catcher) /, '').split(' ')[0];
}

export function PartsTray({ isSandbox, disabled, inventory, selected, onToggleLock, onStartSpawn }: PartsTrayProps) {
  const [activeCategory, setActiveCategory] = useState<PartCategory>('structure');

  function item(type: PartType, count?: number, props?: PartProps) {
    const spec = PART_CATALOG[type];
    const empty = count !== undefined && count <= 0;
    return (
      <button
        key={type}
        className="tray-item"
        data-selected={selected?.type === type}
        aria-label={count === undefined ? spec.name : `${spec.name}, ${count} remaining`}
        aria-disabled={disabled || empty}
        title={`${spec.name}: ${spec.description}`}
        onPointerDown={event => {
          if (disabled || empty || !event.isPrimary || event.button !== 0) return;
          event.preventDefault();
          onStartSpawn(type, props, event);
        }}
        onKeyDown={event => { if (event.code === 'Space') event.stopPropagation(); }}
        onClick={event => {
          // Keyboard activation has no corresponding pointer release.
          if (!disabled && !empty && event.detail === 0) onStartSpawn(type, props);
        }}
      >
        <PartThumbnail type={type} size={80} />
        <span className="tray-label">{shortName(type)}</span>
        {count !== undefined && <span className="tray-count">×{count}</span>}
      </button>
    );
  }

  if (!isSandbox) {
    return (
      <div className="frosted-pill parts-tray level-tray">
        {inventory.map(entry => item(entry.type, entry.count, entry.props))}
      </div>
    );
  }

  const category = PART_CATEGORIES.find(c => c.id === activeCategory)!;
  return (
    <div className="frosted-pill parts-tray sandbox-tray">
      <div className="tray-categories" role="group" aria-label="Part categories">
        {PART_CATEGORIES.map(cat => {
          const Icon = CATEGORY_ICONS[cat.id];
          return (
            <button
              key={cat.id}
              onClick={() => setActiveCategory(cat.id)}
              title={cat.label}
              aria-label={cat.label}
              aria-pressed={cat.id === activeCategory}
            >
              <Icon aria-hidden="true" />
              <span className="category-label">{cat.label}</span>
            </button>
          );
        })}
      </div>
      <div className="tray-grid" aria-label={category.label}>
        {category.parts.map(type => item(type))}
      </div>
      <button
        className="tray-lock"
        role="switch"
        aria-checked={selected?.locked ?? false}
        disabled={!selected || disabled}
        title={!selected ? 'Select a piece to lock it' : selected.locked ? 'Unlock to edit this piece' : 'Keep this piece in place while building'}
        onClick={onToggleLock}
        onKeyDown={event => { if (event.code === 'Space') event.stopPropagation(); }}
      >
        <LockKeyhole size={17} /> Lock Piece <span />
      </button>
    </div>
  );
}
