import React, { useEffect, useRef } from 'react';
import { PartType } from '../types/game';
import { drawPartThumbnail } from '../renderer/partRenderer';
import { subscribeSpriteLoad } from '../renderer/spriteAtlas';

interface PartThumbnailProps {
  type: PartType;
  size?: number;
  levelIcon?: boolean;
  load?: PartType;
}

export const PartThumbnail: React.FC<PartThumbnailProps> = ({ type, size = 50, levelIcon, load }) => {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const paint = () => {
      if (ref.current) {
        drawPartThumbnail(ref.current, type, size, levelIcon, load);
      }
    };
    paint();
    return subscribeSpriteLoad(paint);
  }, [type, size, levelIcon, load]);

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
