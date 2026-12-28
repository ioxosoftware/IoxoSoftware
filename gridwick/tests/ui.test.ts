import { describe, expect, it } from 'vitest';
import { basePack } from '../src/content/base';
import { createRegistry } from '../src/content/registry';
import type { ContentPack } from '../src/content/types';
import { advance } from '../src/loop';
import { createCity } from '../src/sim/city';
import { applyTool, toolTiles, trialTool } from '../src/ui/input';
import { buildToolbar } from '../src/ui/toolbar';

const lighthouse: ContentPack = {
  id: 'coast', version: 1,
  buildings: [{
    id: 'lighthouse', name: 'Lighthouse', category: 'service', size: [2, 2], cost: 900, upkeep: 5,
    produces: {}, consumes: {}, residents: 0, jobs: 1, model: { color: 0, height: 3 },
  }],
};
const reg = createRegistry([basePack, lighthouse]);

function dryCity() {
  const city = createCity(16, 1);
  city.water.fill(0);
  return city;
}

describe('toolbar', () => {
  const groups = buildToolbar(reg);
  const tools = (name: string) => groups.find((g) => g.group === name)!.tools;

  it('has the five groups in order', () => {
    expect(groups.map((g) => g.group)).toEqual(['Roads', 'Zones', 'Utilities', 'Services', 'Bulldoze']);
  });

  it("lists an added pack's building with no code change", () => {
    expect(tools('Services')).toContainEqual({ id: 'building:lighthouse', label: 'Lighthouse', cost: 900 });
  });

  it('leaves out buildings that grow by themselves', () => {
    const ids = groups.flatMap((g) => g.tools.map((t) => t.id));
    expect(ids).not.toContain('building:house');
  });
});

describe('advance', () => {
  it('runs one day per second, keeping the remainder', () => {
    expect(advance(0, 1500, 1)).toEqual({ days: 1, acc: 500 });
    expect(advance(500, 500, 1)).toEqual({ days: 1, acc: 0 });
    expect(advance(0, 1000, 3)).toEqual({ days: 3, acc: 0 });
  });

  it('never jumps more than five days after a long absence', () => {
    expect(advance(0, 600000, 1)).toEqual({ days: 5, acc: 0 });
  });

  it('stands still when paused', () => {
    expect(advance(400, 600000, 0)).toEqual({ days: 0, acc: 400 });
  });
});

describe('tools', () => {
  const a = { x: 2, y: 2 };
  const b = { x: 4, y: 3 };

  it('drags roads as an L and zones as a rectangle', () => {
    expect(toolTiles(reg, 'road:street', a, b)).toHaveLength(4);
    expect(toolTiles(reg, 'zone:res', a, b)).toHaveLength(6);
    expect(toolTiles(reg, 'zone:res', b, a)).toHaveLength(6);
    expect(toolTiles(reg, 'building:lighthouse', a, b)).toHaveLength(4);
  });

  it('tries a tool without changing the city', () => {
    const city = dryCity();
    expect(trialTool(city, reg, 'road:street', a, b)).toEqual({ ok: true, cost: 40 });
    expect(trialTool(city, reg, 'building:lighthouse', a, a)).toEqual({ ok: true, cost: 900 });
    expect(city.money).toBe(20000);
    expect(city.roads.every((r) => r === null)).toBe(true);
    expect(city.buildings.size).toBe(0);
    expect(city.nextId).toBe(1);
  });

  it('applies a tool, and reports why when refused', () => {
    const city = dryCity();
    applyTool(city, reg, 'building:lighthouse', a, a);
    expect(city.buildings.size).toBe(1);
    expect(applyTool(city, reg, 'road:street', a, b)).toEqual({ ok: false, reason: 'occupied' });
    expect(trialTool(city, reg, 'bulldoze', a, b)).toEqual({ ok: true, cost: 0 });
    expect(city.buildings.size).toBe(1);
    applyTool(city, reg, 'bulldoze', a, b);
    expect(city.buildings.size).toBe(0);
    expect(city.buildingAt.every((id) => id === -1)).toBe(true);
  });
});
