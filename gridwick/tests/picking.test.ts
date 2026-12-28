import { describe, expect, it } from 'vitest';
import { worldToTile } from '../src/render/picking';

describe('worldToTile', () => {
  it('puts the world origin on the tile just past the centre of the map', () => {
    expect(worldToTile(0, 0, 8)).toEqual({ x: 4, y: 4 });
    expect(worldToTile(-0.01, -0.01, 8)).toEqual({ x: 3, y: 3 });
  });

  it('finds the middle tile of a map with an odd size at the origin', () => {
    expect(worldToTile(0, 0, 5)).toEqual({ x: 2, y: 2 });
  });

  it('maps x to tile x and z to tile y', () => {
    expect(worldToTile(2.5, -3.5, 8)).toEqual({ x: 6, y: 0 });
  });

  it('reaches all four corners', () => {
    expect(worldToTile(-4, -4, 8)).toEqual({ x: 0, y: 0 });
    expect(worldToTile(3.99, -4, 8)).toEqual({ x: 7, y: 0 });
    expect(worldToTile(-4, 3.99, 8)).toEqual({ x: 0, y: 7 });
    expect(worldToTile(3.99, 3.99, 8)).toEqual({ x: 7, y: 7 });
  });

  it('gives null outside the map', () => {
    expect(worldToTile(-4.01, 0, 8)).toBeNull();
    expect(worldToTile(4, 0, 8)).toBeNull();
    expect(worldToTile(0, -4.01, 8)).toBeNull();
    expect(worldToTile(0, 4, 8)).toBeNull();
  });

  it('gives null for a point that is not a number', () => {
    expect(worldToTile(NaN, 0, 8)).toBeNull();
  });
});
