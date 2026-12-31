import { expect, it } from 'vitest';
import { SANDBOX_EXAMPLES } from '../levels/sandboxExamples';
import { BOARD_HEIGHT, BOARD_WIDTH } from '../types/game';
import type { PartInstance } from '../types/game';
import { readSandboxFile, writeSandboxFile } from './sandboxFile';

const ball: PartInstance = {
  id: 'ball', type: 'steel_ball', x: 100, y: 120, angle: 0, flipped: false, locked: true,
};

it.each(SANDBOX_EXAMPLES)('round-trips the $name machine', ({ parts, links }) => {
  const file = writeSandboxFile(parts, links);
  expect(JSON.parse(file).version).toBe(1);
  expect(readSandboxFile(file)).toEqual({ parts, links, removedLinks: 0 });
});

it('clamps out-of-board coordinates and migrates a legacy pulley path', () => {
  const file = JSON.stringify({
    parts: [ball, { ...ball, id: 'hook', type: 'eye_hook', x: -40, y: BOARD_HEIGHT + 45 },
      { ...ball, id: 'pulley', type: 'pulley' }, { ...ball, id: 'bucket', type: 'bucket' }],
    links: [
      { id: 'working', type: 'rope', fromId: 'hook', toId: 'bucket', viaId: 'pulley' },
      { id: 'obsolete', type: 'rope', fromId: 'hook', toId: 'ball' },
    ],
  });
  const { parts, links, removedLinks } = readSandboxFile(file);
  expect(parts[1]).toMatchObject({ x: 0, y: BOARD_HEIGHT });
  expect(links).toEqual([{ id: 'working', type: 'rope', fromId: 'hook', toId: 'bucket', viaIds: ['pulley'] }]);
  expect(removedLinks).toBe(1);
});

it.each([
  { parts: [{ ...ball, type: 'unknown' }] },
  { parts: [{ ...ball, type: 'constructor' }] },
  { parts: [{ ...ball, x: undefined }] },
  { parts: [{ ...ball, y: '120' }] },
  { parts: [{ ...ball, angle: null }] },
  { parts: [{ ...ball, flipped: 1 }] },
  { parts: [{ ...ball, props: { width: BOARD_WIDTH + 1 } }] },
  { parts: [{ ...ball, props: { requiresPower: 'false' } }] },
  { parts: [ball, ball] },
])('rejects invalid parts in %j', data => {
  expect(() => readSandboxFile(JSON.stringify(data))).toThrow('Part');
});

it.each(['wire', 'power', 'belt', 'rope', 'unknown'])('rejects a %s connection with a missing endpoint', type => {
  expect(() => readSandboxFile(JSON.stringify({
    parts: [ball], links: [{ id: 'link', type, fromId: 'ball', toId: 'missing' }],
  }))).toThrow('Connection');
});

it('rejects unsupported versions and unknown connections with existing endpoints', () => {
  expect(() => readSandboxFile('{"version":2,"parts":[]}')).toThrow('unsupported version');
  expect(() => readSandboxFile(JSON.stringify({
    parts: [ball, { ...ball, id: 'other' }], links: [{ id: 'link', type: 'unknown', fromId: 'ball', toId: 'other' }],
  }))).toThrow('Connection');
});
