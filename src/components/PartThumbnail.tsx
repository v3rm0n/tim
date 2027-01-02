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
      if (isLinkType(type)) {
        canvas.width = px;
        canvas.height = px;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.clearRect(0, 0, px, px);
        ctx.save();
        ctx.scale(px / 60, px / 60);
        if (type === 'rope') drawRopeCoil(ctx);
        else if (type === 'belt') {
          ctx.scale(1.7, 1.7);
          drawBelt(ctx, { x: 10, y: 21, radius: 7 }, { x: 25, y: 10, radius: 6 }, 0, true);
        } else drawLeadIcon(ctx, type);
        ctx.restore();
        return;
      }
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

    const unsubscribe = isLinkType(type) ? undefined : subscribeSpriteLoad(() => paint(true));
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', onResize);
      dprQuery?.removeEventListener('change', onDprChange);
      unsubscribe?.();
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
