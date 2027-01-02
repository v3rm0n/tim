import { expect, it } from 'vitest';
import { TRAY_CATALOG, PART_CATEGORIES } from '../engine/partCatalog';
import { registeredParts } from './registry';

it('registers each part in its declared sandbox category once', () => {
  expect(PART_CATEGORIES.flatMap(category => category.parts).sort()).toEqual(Object.keys(TRAY_CATALOG).sort());
  for (const [type, module] of Object.entries(registeredParts)) {
    expect(module.spec.type).toBe(type);
    const category = PART_CATEGORIES.find(entry => entry.id === module.category);
    expect(category?.parts).toContain(module.spec.type);
  }
});
