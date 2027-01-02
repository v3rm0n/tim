import { useState } from 'react';
import { Bell, CircleDot, Link, LockKeyhole, Settings, Sun, Wind, Wrench } from 'lucide-react';
import { isLinkType, PartCategory, PartProps, TrayItem, TrayType } from '../types/game';
import { trayKey, trayName } from '../engine/inventory';
import { TRAY_CATALOG, PART_CATEGORIES, partDescription } from '../engine/partCatalog';
import type { PortsFor } from '../engine/connectors';
import { PartThumbnail } from './PartThumbnail';

interface PartsTrayProps {
  isSandbox: boolean;
  disabled: boolean;
  inventory: TrayItem[];
  portsFor: PortsFor;
  selected?: TrayItem;
  locked?: boolean;
  onToggleLock: () => void;
  onStartSpawn: (type: TrayType, props?: PartProps, pointer?: React.PointerEvent<HTMLButtonElement>) => void;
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

export function PartsTray({ isSandbox, disabled, inventory, portsFor, selected, locked, onToggleLock, onStartSpawn }: PartsTrayProps) {
  const [activeCategory, setActiveCategory] = useState<PartCategory>('structure');

  function item(type: TrayType, count?: number, props?: PartProps) {
    const spec = TRAY_CATALOG[type];
    const name = trayName({ type, props });
    const ports = isLinkType(type) ? undefined : portsFor({ type, props });
    const description = partDescription(spec, !!ports?.wire);
    const empty = count !== undefined && count <= 0;
    return (
      <button
        key={trayKey({ type, props })}
        className="tray-item"
        data-connection={isLinkType(type) || undefined}
        data-selected={!!selected && trayKey(selected) === trayKey({ type, props })}
        aria-label={count === undefined ? name : `${name}, ${count} remaining`}
        aria-disabled={disabled || empty}
        title={`${name}: ${description}`}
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
        <span className="tray-label">{type === 'power' ? 'Power' : name}</span>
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
        aria-checked={locked ?? false}
        disabled={locked === undefined || disabled}
        title={locked === undefined ? 'Select a piece to lock it' : locked ? 'Unlock to edit this piece' : 'Keep this piece in place while building'}
        onClick={onToggleLock}
        onKeyDown={event => { if (event.code === 'Space') event.stopPropagation(); }}
      >
        <LockKeyhole size={17} /> Lock Piece <span />
      </button>
    </div>
  );
}
