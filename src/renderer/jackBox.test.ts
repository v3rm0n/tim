import { expect, it } from 'vitest';
import { windJack } from '../engine/workshopToys';
import { part } from '../levels/builders';
import { RuntimePartState } from '../types/game';
import { jackPose } from './jackBox';

it('swings past vertical on the launch side and mirrors the hinge when the drive reverses', () => {
  const right = jackPose(.6, false);
  const left = jackPose(.6, true);
  expect(right.hingeX).toBeGreaterThan(0);
  expect(right.angle).toBeGreaterThan(Math.PI / 2);
  expect(left.hingeX).toBe(-right.hingeX);
  expect(left.angle).toBe(-right.angle);
});

it('opens the lid before the jack rises and closes it after the jack retracts, even if the belt stops', () => {
  const box: RuntimePartState = { ...part('box', 'jack_box', 0, 0), powered: true, animProgress: .99 };
  function advance(seconds: number) {
    windJack(box, seconds, new Map(), new Map());
    return jackPose(box.puffProgress);
  }

  expect(jackPose()).toMatchObject({ angle: 0, lift: 0 });
  const release = advance(.05);
  expect(release.angle).toBeGreaterThan(0);
  expect(release.lift).toBe(0);

  box.powered = false;
  const open = advance(.2);
  expect(open.angle).toBeGreaterThan(Math.PI / 2);
  expect(open.lift).toBeGreaterThan(56);

  const closing = advance(.2);
  expect(closing.lift).toBe(0);
  expect(closing.angle).toBeGreaterThan(0);
  expect(advance(.05)).toMatchObject({ angle: 0, lift: 0 });
});
