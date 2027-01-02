import { useState } from 'react';
import { Bell, CircleDot, Link, LockKeyhole, Settings, Sun, Wind, Wrench } from 'lucide-react';
import { InventoryItem, PartCategory, PartInstance, PartProps, PartType } from '../types/game';
import { PART_CATALOG, PART_CATEGORIES, partDescription } from '../engine/partCatalog';
import { trayKey, trayName } from '../engine/inventory';
import type { PortsFor } from '../engine/connectors';
import { PartThumbnail } from './PartThumbnail';

interface PartsTrayProps {
  isSandbox: boolean;
  disabled: boolean;
  inventory: InventoryItem[];
  portsFor: PortsFor;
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

export function PartsTray({ isSandbox, disabled, inventory, portsFor, selected, onToggleLock, onStartSpawn }: PartsTrayProps) {
  const [activeCategory, setActiveCategory] = useState<PartCategory>('structure');

  function item(type: PartType, count?: number, props?: PartProps) {
    const spec = PART_CATALOG[type];
    const ports = portsFor({ type, props });
    const name = trayName({ type, props });
    const empty = count !== undefined && count <= 0;
    return (
      <button
        key={trayKey({ type, props })}
        className="tray-item"
        data-selected={selected && trayKey(selected) === trayKey({ type, props })}
        aria-label={count === undefined ? name : `${name}, ${count} remaining`}
        aria-disabled={disabled || empty}
        title={`${name}: ${partDescription(spec, ports.wire)}`}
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
        <PartThumbnail type={type} ports={ports} size={80} initiallyPowered={props?.initiallyPowered} />
        <span className="tray-label">{name}</span>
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
