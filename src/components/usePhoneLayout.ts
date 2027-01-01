import { useCallback, useLayoutEffect, useRef, useState, type PointerEvent } from 'react';
import { BOARD_HEIGHT, BOARD_WIDTH, type Point } from '../types/game';

const phoneQuery = '(max-width: 1100px) and (max-height: 500px) and (aspect-ratio > 5/4)';

export function usePhoneLayout() {
  const frame = useRef<HTMLDivElement>(null);
  const [phone, setPhone] = useState(() => matchMedia(phoneQuery).matches);
  const [size, setSize] = useState({ width: 0, height: 0 });

  useLayoutEffect(() => {
    const media = matchMedia(phoneQuery);
    const change = () => setPhone(media.matches);
    media.addEventListener('change', change);
    return () => media.removeEventListener('change', change);
  }, []);

  useLayoutEffect(() => {
    if (!phone) return;
    const element = frame.current!;
    const measure = () => setSize({ width: element.clientWidth, height: element.clientHeight });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [phone]);

  // Both rails and their gaps occupy 116px. A caption is optional and
  // must never cost even one row of the fitted board.
  const spare = size.height - (size.width - 116) * BOARD_HEIGHT / BOARD_WIDTH;
  // Each control column has 4px of padding inside the oak at either end.
  return { frame, phone, caption: spare >= 52, height: Math.max(0, size.height - 8) };
}

type CanvasPointer = PointerEvent<HTMLCanvasElement>;

function clampOffset(x: number, y: number) {
  return { x: Math.max(0, Math.min(BOARD_WIDTH / 2, x)), y: Math.max(0, Math.min(BOARD_HEIGHT / 2, y)) };
}

// Enlarge the actual canvas inside a clipped, fixed frame. Rendering, picking,
// snapping and drawing connections all continue to use the same canvas bounds.
export function useBoardZoom(enabled: boolean) {
  const [offset, setOffset] = useState<Point | null>(null);
  const pan = useRef<{ id: number; x: number; y: number; start: Point; moved: boolean } | null>(null);

  const fit = useCallback(() => {
    pan.current = null;
    setOffset(null);
  }, []);

  useLayoutEffect(() => {
    if (!enabled) fit();
  }, [enabled, fit]);

  function toggle(focus?: Point) {
    if (offset) return fit();
    setOffset(clampOffset(
      (focus?.x ?? BOARD_WIDTH / 2) - BOARD_WIDTH / 4,
      (focus?.y ?? BOARD_HEIGHT / 2) - BOARD_HEIGHT / 4,
    ));
  }

  function beginPan(e: CanvasPointer) {
    if (!offset) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    pan.current = { id: e.pointerId, x: e.clientX, y: e.clientY, start: offset, moved: false };
  }

  function panBoard(e: CanvasPointer) {
    const drag = pan.current;
    if (!drag || drag.id !== e.pointerId) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) < 5) return;
    drag.moved = true;
    const rect = e.currentTarget.getBoundingClientRect();
    setOffset(clampOffset(drag.start.x - dx * BOARD_WIDTH / rect.width,
      drag.start.y - dy * BOARD_HEIGHT / rect.height));
  }

  function finishPan(e: CanvasPointer) {
    if (pan.current?.id !== e.pointerId) return false;
    const tapped = !pan.current.moved && e.type === 'pointerup';
    pan.current = null;
    return tapped;
  }

  return { offset, toggle, beginPan, panBoard, finishPan, fit };
}
