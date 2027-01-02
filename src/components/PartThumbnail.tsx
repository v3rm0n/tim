import React, { useEffect, useRef } from 'react';
import { isLinkType, PartType, TrayType } from '../types/game';
import { availablePorts, type Ports } from '../engine/connectors';
import { drawPartThumbnail } from '../renderer/partRenderer';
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
    const canvas = ref.current;
    if (!canvas) return;
    let paintedPx = 0;
    const measure = () => {
      const dpr = Math.min(3, window.devicePixelRatio || 1);
      const style = getComputedStyle(canvas);
      const w = parseFloat(style.width) || canvas.clientWidth;
      const h = parseFloat(style.height) || canvas.clientHeight;
      const cssSize = Math.max(w, h) || size;
      return Math.max(1, Math.round(cssSize * dpr));
    };
    const paint = (force = false) => {
      const px = measure();
      if (!force && px === paintedPx) return;
      paintedPx = px;
      drawPartThumbnail(canvas, type, { power, wire }, size, levelIcon, load, initiallyPowered, px);
    };

    paint(true);
    const observer = typeof ResizeObserver === 'undefined'
      ? null
      : new ResizeObserver(() => paint(false));
    observer?.observe(canvas);
    const onResize = () => paint(false);
    window.addEventListener('resize', onResize);

    let dprQuery: MediaQueryList | undefined;
    const onDprChange = () => {
      paint(false);
      watchDpr();
    };
    const watchDpr = () => {
      dprQuery?.removeEventListener('change', onDprChange);
      if (typeof window.matchMedia !== 'function') return;
      dprQuery = window.matchMedia(`(resolution: ${window.devicePixelRatio || 1}dppx)`);
      dprQuery.addEventListener('change', onDprChange);
    };
    watchDpr();

    const unsubscribe = subscribeSpriteLoad(() => paint(true));
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', onResize);
      dprQuery?.removeEventListener('change', onDprChange);
      unsubscribe();
    };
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
