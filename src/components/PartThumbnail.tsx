import React, { useEffect, useRef } from 'react';
import { isLinkType, PartType, TrayType } from '../types/game';
import { availablePorts, type Ports } from '../engine/connectors';
import { drawPartThumbnail } from '../renderer/partRenderer';
import { drawRopeCoil } from '../renderer/rope';
import { drawLeadIcon } from '../renderer/connectors';
import { drawBelt } from '../renderer/belt';
import { subscribeSpriteLoad } from '../renderer/spriteAtlas';

interface PartThumbnailProps {
  type: TrayType;
  ports?: Ports;
  size?: number;
  levelIcon?: boolean;
  load?: PartType;
  initiallyPowered?: boolean;
}

export const PartThumbnail: React.FC<PartThumbnailProps> = ({ type, ports, size = 50, levelIcon, load, initiallyPowered }) => {
  const ref = useRef<HTMLCanvasElement | null>(null);
  const { power, wire } = ports ?? (isLinkType(type) ? { power: false, wire: false } : availablePorts({ type }));

  useEffect(() => {
    if (isLinkType(type)) {
      const canvas = ref.current;
      if (!canvas) return;
      canvas.width = canvas.height = size * 2;
      const ctx = canvas.getContext('2d')!;
      ctx.scale(canvas.width / 60, canvas.height / 60);
      if (type === 'rope') drawRopeCoil(ctx);
      else if (type === 'belt') {
        ctx.scale(1.7, 1.7);
        drawBelt(ctx, { x: 10, y: 21, radius: 7 }, { x: 25, y: 10, radius: 6 }, 0, true);
      } else drawLeadIcon(ctx, type);
      return;
    }
    const paint = () => {
      if (ref.current) {
        drawPartThumbnail(ref.current, type, { power, wire }, size, levelIcon, load, initiallyPowered);
      }
    };
    paint();
    return subscribeSpriteLoad(paint);
  }, [type, power, wire, size, levelIcon, load, initiallyPowered]);

  return (
    <canvas
      ref={ref}
      style={{
        width: `var(--thumbnail-size, ${size}px)`,
        height: `var(--thumbnail-size, ${size}px)`,
        display: 'block',
        pointerEvents: 'none',
      }}
    />
  );
};
