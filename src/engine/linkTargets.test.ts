import { describe, expect, it } from 'vitest';
import { part } from '../levels/builders';
import { PartLink } from '../types/game';
import { availablePorts } from './connectors';
import { connectionToRemove, disconnect, linkOptions, linkTargets, toggleLink, trayLinkStart } from './linkTargets';

const link = (type: PartLink['type'], fromId: string, toId: string): PartLink =>
  ({ id: [type, fromId, toId].join('-'), type, fromId, toId });

describe('Connecting from either end', () => {
  it('offers fresh tray leads without disturbing existing leads or hiding shared fittings', () => {
    const board = [part('motor', 'motor', 460, 300), part('fan', 'fan', 710, 300),
      part('gen', 'generator', 820, 180), part('s1', 'switch', 220, 100), part('s2', 'switch', 620, 100)];
    const links = [link('power', 'gen', 'motor'), link('wire', 's1', 'motor')];
    const power = trayLinkStart('power', board, links, [], availablePorts).starts;
    expect(power.map(s => s.part.id)).toEqual(['fan', 'gen']);
    expect(power.find(s => s.part.id === 'gen')?.option.targets).toEqual(new Set(['fan']));
    const wire = trayLinkStart('wire', board, links, [], availablePorts).starts;
    expect(wire.find(s => s.part.id === 'motor')?.option.targets).toEqual(new Set(['s2']));
    expect(wire.find(s => s.part.id === 's1')?.option.targets).toEqual(new Set(['fan']));
  });

  const bucket = part('bucket', 'bucket', 320, 420);
  const bulb = part('bulb', 'bulb', 860, 240);
  const parts = [bucket, bulb, part('left', 'pulley', 320, 120), part('right', 'pulley', 780, 120)];

  it('offers the two seesaw sockets separately and omits the preinstalled end', () => {
    const seesaw = part('beam', 'seesaw', 650, 400);
    const left = { ...link('rope', 'bucket', 'beam'), toSide: -1 as const };
    const draft = { type: 'rope' as const, fromId: bucket.id, validTargetIds: new Set([seesaw.id]),
      cursorX: 0, cursorY: 0, viaIds: [], fixed: [] };
    const targets = linkTargets(draft, bucket, [bucket, seesaw], [left]);
    expect(targets).toMatchObject([{ side: -1, remove: true }, { side: 1, remove: false }]);
    expect(targets[0].port.x).toBeLessThan(targets[1].port.x);
    const fixed = [{ ...link('rope', 'hook', 'beam'), toSide: 1 as const }];
    expect(linkTargets({ ...draft, fixed }, bucket, [seesaw], [left, ...fixed])).toEqual([targets[0]]);
  });

  it('changes the disconnect marker to a new route when starting at the bulb', () => {
    const direct = toggleLink(parts, [], [], link('rope', 'bulb', 'bucket'));
    expect(direct).toMatchObject([{ fromId: 'bucket', toId: 'bulb', viaIds: [] }]);
    const draft = { ...link('rope', 'bulb', 'bucket'), viaIds: ['right', 'left'] };
    expect(connectionToRemove(direct, draft, bucket.id)).toBeUndefined();
    const routed = toggleLink(parts, direct, [], draft);
    expect(routed).toMatchObject([{ fromId: 'bucket', toId: 'bulb', viaIds: ['left', 'right'] }]);
    expect(draft.viaIds).toEqual(['right', 'left']);
    expect(connectionToRemove(routed, draft, bucket.id)).toBe(routed[0]);
    expect(toggleLink(parts, routed, [], draft)).toEqual([]);
  });

  it('protects installed ropes from both directions and from direct removal', () => {
    const fixed = [link('rope', 'bucket', 'bulb')];
    for (const p of parts) expect(linkOptions(p, parts, fixed)).toEqual([]);
    expect(disconnect(fixed, fixed, fixed[0].id)).toBe(fixed);
    expect(toggleLink(parts, fixed, fixed, link('rope', 'bulb', 'bucket'))).toBe(fixed);
  });

  it('removes just one wire from a shared motor and retains its belt and power lead', () => {
    const motor = part('motor', 'motor', 460, 300);
    const gen = part('gen', 'generator', 820, 180);
    const board = [motor, gen, part('s1', 'switch', 220, 100), part('s2', 'switch', 620, 100)];
    expect(linkOptions(motor, board).map(o => o.type).sort()).toEqual(['belt', 'power', 'wire']);
    const belt = link('belt', 'motor', 'gen'), power = link('power', 'gen', 'motor');
    const one = link('wire', 's1', 'motor'), two = link('wire', 's2', 'motor');
    const links = [belt, power, one, two];
    expect(disconnect(links, [], two.id)).toEqual([belt, power, one]);
    expect(toggleLink(board, links, [], link('wire', 'motor', 's1'))).toEqual([belt, power, two]);
    expect(toggleLink(board, links, [], link('power', 'motor', 'gen'))).toEqual([belt, one, two]);
    expect(toggleLink(board, links, [], link('belt', 'gen', 'motor'))).toEqual([power, one, two]);
  });

  it('replaces only the chosen input and respects preinstalled drives', () => {
    const motor = part('motor', 'motor', 240, 240);
    const wind = part('wind', 'windmill', 480, 240);
    const belt = part('belt', 'conveyor', 500, 500);
    const board = [motor, wind, belt, part('box', 'jack_box', 720, 340)];
    const original = link('belt', motor.id, belt.id);
    const other = link('belt', motor.id, 'box');
    const reverse = link('belt', belt.id, wind.id);
    expect(toggleLink(board, [original, other], [], reverse)).toEqual([other,
      { ...reverse, fromId: wind.id, toId: belt.id }]);
    expect(toggleLink(board, [original, other], [original], reverse)).toEqual([original, other]);
    expect(linkOptions(belt, board, [original])).toEqual([]);
    expect(linkOptions(motor, board, [original]).some(o => o.type === 'belt')).toBe(false);
    expect(toggleLink(board, [original], [original], other)).toEqual([original]);
  });
});
