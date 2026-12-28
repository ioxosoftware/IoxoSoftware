import { commuteSystem } from '../sim/commute';
import { demandSystem } from '../sim/demand';
import { economySystem } from '../sim/economy';
import { growthSystem } from '../sim/growth';
import { happinessSystem } from '../sim/happiness';
import { utilitiesSystem } from '../sim/utilities';
import type { BuildingDef, ContentPack, ModelShape } from './types';

/** A building that grows by itself on zoned land, so it has no price or upkeep. */
function zoned(
  id: string, name: string, zone: string, residents: number, jobs: number,
  color: number, height: number, shape: ModelShape,
): BuildingDef {
  return {
    id, name, category: 'zoned', zone, size: [1, 1], cost: 0, upkeep: 0,
    produces: {}, consumes: { power: 2, water: 2 }, residents, jobs,
    model: { color, height, shape },
  };
}

export const basePack: ContentPack = {
  id: 'base',
  version: 1,
  // The order they run in each day; a later pack's systems run after these.
  systems: [utilitiesSystem, growthSystem, commuteSystem, happinessSystem, demandSystem, economySystem],
  resources: [
    { id: 'power', name: 'Power' },
    { id: 'water', name: 'Water' },
  ],
  zones: [
    { id: 'res', name: 'Residential', color: 0x5cb85c, demand: 'residential' },
    { id: 'com', name: 'Commercial', color: 0x3b8fd9, demand: 'commercial' },
    { id: 'ind', name: 'Industrial', color: 0xe0b030, demand: 'industrial' },
  ],
  roads: [
    { id: 'street', name: 'Street', cost: 10, upkeep: 0.1, capacity: 40 },
    { id: 'avenue', name: 'Avenue', cost: 25, upkeep: 0.25, capacity: 100 },
  ],
  buildings: [
    zoned('house', 'House', 'res', 6, 0, 0xe8d8b8, 1, 'pitched'),
    zoned('shop', 'Shop', 'com', 0, 4, 0x8fc4e8, 1.2, 'storefront'),
    zoned('workshop', 'Workshop', 'ind', 0, 6, 0xc9a060, 1.1, 'works'),
    {
      id: 'wind-turbine', name: 'Wind Turbine', category: 'utility', size: [1, 1],
      cost: 800, upkeep: 8, produces: { power: 40 }, consumes: {}, residents: 0, jobs: 1,
      model: { color: 0xf2f2f2, height: 3, shape: 'turbine' },
    },
    {
      id: 'coal-plant', name: 'Coal Plant', category: 'utility', size: [3, 3],
      cost: 4000, upkeep: 40, produces: { power: 300 }, consumes: { water: 10 }, residents: 0, jobs: 12,
      model: { color: 0x6b6b6b, height: 2, shape: 'plant' },
    },
    {
      id: 'water-pump', name: 'Water Pump', category: 'utility', size: [1, 1],
      cost: 600, upkeep: 6, produces: { water: 80 }, consumes: { power: 4 }, residents: 0, jobs: 1,
      model: { color: 0x3fa7b8, height: 0.8, shape: 'plant' },
    },
    {
      id: 'park', name: 'Park', category: 'service', size: [1, 1],
      cost: 200, upkeep: 2, produces: {}, consumes: { water: 1 }, residents: 0, jobs: 0,
      coverage: { radius: 5, bonus: 8 }, model: { color: 0x3f9a48, height: 0.2, shape: 'garden' },
    },
    {
      id: 'clinic', name: 'Clinic', category: 'service', size: [2, 2],
      cost: 1500, upkeep: 25, produces: {}, consumes: { power: 6, water: 6 }, residents: 0, jobs: 8,
      coverage: { radius: 10, bonus: 10 }, model: { color: 0xf4f4f4, height: 1.4, shape: 'civic' },
    },
    {
      id: 'school', name: 'School', category: 'service', size: [2, 2],
      cost: 1800, upkeep: 30, produces: {}, consumes: { power: 6, water: 6 }, residents: 0, jobs: 10,
      coverage: { radius: 10, bonus: 10 }, model: { color: 0xc8624a, height: 1.3, shape: 'civic' },
    },
    {
      id: 'police', name: 'Police Station', category: 'service', size: [2, 2],
      cost: 1400, upkeep: 22, produces: {}, consumes: { power: 5, water: 3 }, residents: 0, jobs: 8,
      coverage: { radius: 12, bonus: 8 }, model: { color: 0x33508c, height: 1.3, shape: 'civic' },
    },
    {
      id: 'fire', name: 'Fire Station', category: 'service', size: [2, 2],
      cost: 1400, upkeep: 22, produces: {}, consumes: { power: 5, water: 6 }, residents: 0, jobs: 8,
      coverage: { radius: 12, bonus: 8 }, model: { color: 0xb8332c, height: 1.3, shape: 'civic' },
    },
  ],
};
