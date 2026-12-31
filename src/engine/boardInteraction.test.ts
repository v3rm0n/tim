import { expect, it } from 'vitest';
import { idleInteraction, interactionReducer, isPointerEditing, type PartDrag } from './boardInteraction';

it('keeps a pointer edit active until it finishes and ignores other pointers', () => {
  const drag: PartDrag = { kind: 'move', partId: 'plank', pointerId: 7, offsetX: 0, offsetY: 0,
    startClientX: 40, startClientY: 50, moved: false, overlapPoint: null };
  const started = interactionReducer(idleInteraction, { type: 'begin', interaction: drag });
  expect(isPointerEditing(started)).toBe(true);
  expect(interactionReducer(started, { type: 'begin', interaction: { kind: 'resize', pointerId: 3 } })).toBe(started);
  expect(interactionReducer(started, { type: 'drag', pointerId: 3, moved: true })).toBe(started);
  const overlapPoint = { x: 42, y: 58 };
  expect(interactionReducer(started, { type: 'drag', pointerId: 7, moved: true, overlapPoint })).toEqual({
    ...drag, moved: true, overlapPoint,
  });
  expect(drag.overlapPoint).toBeNull();
  expect(interactionReducer(started, { type: 'finish' })).toBe(idleInteraction);
});

it('aims a rope and rewinds its route when a chosen pulley is tapped again', () => {
  const started = interactionReducer(idleInteraction, { type: 'begin', interaction: { kind: 'connect', draft: {
    type: 'rope', fromId: 'bucket', viaIds: [], cursorX: 0, cursorY: 0, validTargetIds: new Set(['bell']), fixed: [],
  } } });
  const first = interactionReducer(started, { type: 'route', pulleyId: 'one' });
  const second = interactionReducer(first, { type: 'route', pulleyId: 'two' });
  const aimed = interactionReducer(second, { type: 'aim', point: { x: 42, y: 50 } });
  const rewound = interactionReducer(aimed, { type: 'route', pulleyId: 'one' });
  expect(started).toMatchObject({ draft: { viaIds: [] } });
  expect(second).toMatchObject({ draft: { viaIds: ['one', 'two'], cursorX: 0, cursorY: 0 } });
  expect(rewound).toMatchObject({ draft: { viaIds: [], cursorX: 42, cursorY: 50 } });
  expect(isPointerEditing(rewound)).toBe(false);
});
