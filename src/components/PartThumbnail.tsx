import React, { useEffect, useRef } from 'react';
import { PartType } from '../types/game';
import { availablePorts, type Ports } from '../engine/connectors';
import { drawPartThumbnail } from '../renderer/partRenderer';
import { subscribeSpriteLoad } from '../renderer/spriteAtlas';

interface PartThumbnailProps {
  type: PartType;
  ports?: Ports;
  size?: number;
  levelIcon?: boolean;
  load?: PartType;
  initiallyPowered?: boolean;
}

export const PartThumbnail: React.FC<PartThumbnailProps> = ({ type, ports, size = 50, levelIcon, load, initiallyPowered }) => {
  const ref = useRef<HTMLCanvasElement | null>(null);
  const { power, wire } = ports ?? availablePorts({ type });

  useEffect(() => {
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
