import { describe, expect, it } from 'vitest';
import { part } from '../levels/builders';
import { ALL_LEVELS } from '../levels/campaignLevels';
import { BOARD_HEIGHT, BOARD_WIDTH, FRAME_THICKNESS, type PartLink, type PartType } from '../types/game';
import { connectorPoint, editFrame, loosePlug, pickConnector, pickLeadTarget, senderPin, workshopPorts } from './connectors';
import { clampToBoard, getLinkPortPos } from './geometry';
import { getValidLinkInfo, linkOptions, linkTargets } from './linkTargets';
import { PART_CATALOG } from './partCatalog';

const outlets = ['generator', 'solar_panel'] as const;
const plugs = ['motor', 'fan', 'magnet', 'laser'] as const;
const senders = ['switch', 'sensor', 'mouse_hole', 'fuse', 'pin', 'balloon'] as const;
const jacks = [...plugs, 'flashlight', 'trapdoor', 'conveyor', 'candle', 'bell'] as const;
const motor = part('m', 'motor', 600, 400);
const panel = part('p', 'solar_panel', 180, 400);
const source = part('s', 'switch', 360, 140);
const board = [motor, panel, source];

describe('Electrical fittings', () => {
  it('keeps an always-on laser out of picking and power targets even beside a solar panel', () => {
    const level = ALL_LEVELS.find(l => l.slug === 'sun-mill')!;
    const { parts, links } = level;
    const laser = parts.find(p => p.type === 'laser')!;
    const panel = parts.find(p => p.type === 'solar_panel')!;
    const portsFor = workshopPorts(level);
    for (const type of ['power', 'wire'] as const) {
      expect(pickConnector(parts, links, connectorPoint(laser, type, links), 44, portsFor)).toBeUndefined();
    }
    expect(linkOptions(laser, parts, links, undefined, portsFor)).toEqual([]);
    expect(getValidLinkInfo(panel, parts, links, undefined, 'power', portsFor)?.targets).toEqual(new Set(['fan']));
    expect(editFrame(laser, links, portsFor(laser)).bottom).toBeLessThan(editFrame(laser, links).bottom);
  });

  it('keeps saved leads removable and hides optional fittings again after disconnection', () => {
    const level = ALL_LEVELS.find(l => l.slug === 'laser-gate')!;
    const { parts, links } = level;
    const laser = parts.find(p => p.type === 'laser')!;
    const sensor = parts.find(p => p.type === 'sensor')!;
    const saved: PartLink = { id: 'legacy', fromId: sensor.id, toId: laser.id, type: 'wire' };
    const restored = workshopPorts(level, [...links, saved]);
    expect(restored(laser)).toEqual({ power: false, wire: true });
    expect(getValidLinkInfo(sensor, parts, links, undefined, 'wire', restored)?.targets).toContain(laser.id);
    expect(workshopPorts(level, links)(laser)).toEqual({ power: false, wire: false });
    expect(workshopPorts()(laser)).toEqual({ power: true, wire: true });
  });

  it('matches the four hardware families from either end and keeps the hub and body selectable', () => {
    const parts = (Object.keys(PART_CATALOG) as PartType[]).map(type => part(type, type, 400, 300));
    for (const [type, outputs, inputs] of [['power', outlets, plugs], ['wire', senders, jacks]] as const) {
      for (const piece of parts) {
        const expected = outputs.some(t => t === piece.type) ? inputs : inputs.some(t => t === piece.type) ? outputs : [];
        const option = getValidLinkInfo(piece, parts, [], undefined, type);
        expect(option?.targets ?? new Set()).toEqual(new Set(expected));
        if (!option) continue;
        const port = connectorPoint(piece, type, []);
        expect(pickConnector([piece], [], port)).toMatchObject({ part: piece, type });
        expect(pickConnector([piece], [], piece, 30)).toBeUndefined();
      }
    }
  });

  it('uses the free plug for matching and the seated lead for disconnection', () => {
    const draft = { fromId: panel.id, type: 'power' as const, validTargetIds: new Set([motor.id]),
      fixed: [], cursorX: 0, cursorY: 0, viaIds: [] };
    const plugged: PartLink[] = [{ id: 'lead', type: 'power', fromId: panel.id, toId: motor.id }];
    const free = loosePlug(motor).port;
    const seated = getLinkPortPos(motor, 'power');
    expect(linkTargets(draft, panel, board, [])).toMatchObject([{ port: free, remove: false }]);
    expect(linkTargets(draft, panel, board, plugged)).toMatchObject([{ port: seated, remove: true }]);
    expect(pickConnector(board, plugged, free)).toBeUndefined();
    expect(pickConnector(board, plugged, seated)?.type).toBe('power');
    expect(getValidLinkInfo(motor, board, plugged, undefined, 'power')).toBeNull();
    expect(getValidLinkInfo(motor, board, plugged, undefined, 'wire')?.targets).toEqual(new Set(['s']));
  });

  it('rejects the wrong fitting on a compatible body even inside the touch margin', () => {
    const valid = new Set([motor.id]);
    const jack = connectorPoint(motor, 'wire', []);
    expect(pickLeadTarget('power', valid, board, [], jack, 170)).toBeUndefined();
    expect(pickLeadTarget('wire', valid, board, [], jack, 22)).toBe(motor);
    expect(pickLeadTarget('power', valid, board, [], motor, 22)).toBe(motor);
    expect(pickLeadTarget('wire', valid, board, [], loosePlug(motor).port, 22)).toBeUndefined();
    for (const props of [{ requiresPull: true }, { acceptBall: 'steel_ball' as const }]) {
      const bell = part('b', 'bell', 900, 200, props);
      expect(pickConnector([bell], [], getLinkPortPos(bell, 'wire'))).toBeUndefined();
    }
  });

  it('moves the pin with the brass end of a resized, rotated fuse and the jack with a swinging door', () => {
    const fuse = part('f', 'fuse', 400, 320, { width: 200 }, 90);
    expect(senderPin(fuse).port.y).toBeCloseTo(437);
    expect(senderPin({ ...fuse, flipped: true }).port.y).toBeCloseTo(203);
    const door = part('d', 'trapdoor', 700, 300);
    const open = connectorPoint({ ...door, animProgress: 1 }, 'wire', []);
    const reversed = connectorPoint({ ...door, animProgress: 1, flipped: true }, 'wire', []);
    expect(open.y).toBeGreaterThan(door.y);
    expect(reversed.y).toBeCloseTo(open.y);
    expect(reversed.x - door.x).toBeCloseTo(door.x - open.x);
  });

  it('keeps the plug in reach near the frame and leaves the pins clear of the rotation dial', () => {
    for (const type of [...plugs, 'fuse', 'flashlight'] as const) {
      for (const flipped of [true, false]) {
        for (const angle of [0, 45, 90, 150, 225, 270]) {
          for (const [x, y] of [[0, 0], [BOARD_WIDTH, BOARD_HEIGHT], [640, 360]]) {
            const piece = { ...part(type, type, x, y, undefined, angle), flipped };
            const mounted = { ...piece, ...clampToBoard(piece, true) };
            const { handle } = editFrame(mounted, []);
            const signal = connectorPoint(mounted, 'wire', []);
            expect(Math.hypot(signal.x - handle.x, signal.y - handle.y)).toBeGreaterThan(30);
            if (!plugs.some(t => t === type)) continue;
            const plug = loosePlug(mounted).port;
            expect(Math.min(plug.x, plug.y, BOARD_WIDTH - plug.x, BOARD_HEIGHT - plug.y)).toBeGreaterThan(FRAME_THICKNESS);
            expect(Math.hypot(plug.x - handle.x, plug.y - handle.y)).toBeGreaterThan(36);
          }
        }
      }
    }
  });
});
