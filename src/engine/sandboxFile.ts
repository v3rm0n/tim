import { BOARD_HEIGHT, BOARD_WIDTH } from '../types/game';
import type { LinkType, PartInstance, PartLink, PartProps, PartType } from '../types/game';
import { compatibleLinks } from './linkTargets';
import { PART_CATALOG } from './partCatalog';

const VERSION = 1;

export function writeSandboxFile(parts: PartInstance[], links: PartLink[]): string {
  return JSON.stringify(buildFileData(parts, links), null, 2);
}

export function buildFileData(parts: PartInstance[], links: PartLink[]) {
  return { version: VERSION, parts, links };
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isId(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

export function isPartType(value: unknown): value is PartType {
  return typeof value === 'string' && Object.hasOwn(PART_CATALOG, value);
}

export function isPartProps(value: unknown): value is PartProps {
  if (!isRecord(value)) return false;
  const { width, power, ropeDrop, acceptBall } = value;
  const flags = [value.powered, value.requiresPower, value.selfPowered, value.initiallyPowered,
    value.isGoal, value.requiresPull, value.paired];
  return flags.every(flag => flag === undefined || typeof flag === 'boolean') &&
    (width === undefined || (isFiniteNumber(width) && width > 0 && width <= BOARD_WIDTH)) &&
    (power === undefined || (isFiniteNumber(power) && Number.isFinite(Math.fround(power)))) &&
    (ropeDrop === undefined || (isFiniteNumber(ropeDrop) && ropeDrop >= 0)) &&
    (acceptBall === undefined || acceptBall === 'any' || acceptBall === 'rubber_ball' ||
      acceptBall === 'steel_ball' || acceptBall === 'balloon');
}

function isPart(value: unknown): value is PartInstance {
  return isRecord(value) && isId(value.id) && isPartType(value.type) &&
    isFiniteNumber(value.x) && isFiniteNumber(value.y) && isFiniteNumber(value.angle) &&
    typeof value.flipped === 'boolean' && typeof value.locked === 'boolean' &&
    (value.props === undefined || isPartProps(value.props));
}

function isLinkType(value: unknown): value is LinkType {
  return value === 'rope' || value === 'wire' || value === 'belt' || value === 'power';
}

function isOptionalSide(value: unknown): value is PartLink['fromSide'] {
  return value === undefined || value === -1 || value === 1;
}

function isLink(value: unknown): value is PartLink {
  return isRecord(value) && isId(value.id) && isLinkType(value.type) &&
    isId(value.fromId) && isId(value.toId) && value.fromId !== value.toId &&
    isOptionalSide(value.fromSide) && isOptionalSide(value.toSide) &&
    (value.viaId === undefined || (value.type === 'rope' && isId(value.viaId))) &&
    (value.viaIds === undefined || (value.type === 'rope' && Array.isArray(value.viaIds) && value.viaIds.every(isId)));
}

export function readSandboxFile(text: string) {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error('Could not read the contraption JSON.');
  }
  return readBuildData(data);
}

export function readBuildData(data: unknown, fixedParts: PartInstance[] = [], fixedLinks: PartLink[] = []) {
  if (!isRecord(data) || !Array.isArray(data.parts) || (data.links !== undefined && !Array.isArray(data.links))) {
    throw new Error('The contraption file needs a parts list and an optional links list.');
  }
  if (data.version !== undefined && data.version !== VERSION) {
    throw new Error('This contraption file uses an unsupported version.');
  }

  const partIds = new Set(fixedParts.map(part => part.id));
  const parts = data.parts.map((value: unknown, index) => {
    if (!isPart(value) || partIds.has(value.id)) {
      throw new Error(`Part ${index + 1} has invalid data or a duplicate ID.`);
    }
    partIds.add(value.id);
    return {
      ...value,
      x: Math.max(0, Math.min(BOARD_WIDTH, value.x)),
      y: Math.max(0, Math.min(BOARD_HEIGHT, value.y)),
      angle: value.angle % (2 * Math.PI),
    };
  });

  const linkIds = new Set(fixedLinks.map(link => link.id));
  const saved = (data.links ?? []).map((value: unknown, index) => {
    if (!isLink(value) || linkIds.has(value.id) || !partIds.has(value.fromId) || !partIds.has(value.toId)) {
      throw new Error(`Connection ${index + 1} has invalid data, a duplicate ID or a missing endpoint.`);
    }
    linkIds.add(value.id);
    const { viaId, ...link } = value;
    return viaId && !link.viaIds ? { ...link, viaIds: [viaId] } : link;
  });
  const links = compatibleLinks([...fixedParts, ...parts], saved);
  return { parts, links, removedLinks: saved.length - links.length };
}
